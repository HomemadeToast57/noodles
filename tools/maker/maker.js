const sound=name=>window.noodleCue?.(name)
let current,job,player=createPlayer(),paused=false
const canvases=[...document.querySelectorAll('.preview canvas')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function showScreen(id){
 for(const view of ['start','ready','busy'])$('#'+view).hidden=view!==id
 $('#error').textContent=''
}
function reset(){
 job?.abort();job=null
 for(const c of canvases)player.detach(c)
 current=null
 $('#pose').hidden=true
 showScreen('start')
}
function progress(message,value){
 $('#status').textContent=message
 $('progress').value=value
}
function failure(e){
 const reason=e.message||''
 $('#error').textContent=e instanceof TypeError||e instanceof SyntaxError||e instanceof DOMException||e instanceof RangeError?'This file could not be decoded. Try a PNG, JPEG, GIF, WebP or self-contained SVG.':reason||'Could not process this file.'
}
function encodeLocal(frames,total,side,signal,gifOnly=false){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([$('#worker').textContent],{type:'text/javascript'}))
  const worker=new Worker(url)
  const close=()=>{worker.terminate();URL.revokeObjectURL(url)}
  signal.addEventListener('abort',()=>{close();reject(Error('Cancelled'))},{once:true})
  worker.onerror=e=>{close();reject(Error(e.message||'The offline encoder could not start. Open the HTML in a modern browser.'))}
  worker.onmessage=({data})=>{
   if(typeof data==='string'){progress(data,data.includes('WebP')?55:83);return}
   close()
   if(data.error)reject(Error(data.error))
   else resolve(data)
  }
  worker.postMessage({frames,total,side,gifOnly},[...new Set(frames.map(f=>f.rgba.buffer))])
 })
}
async function convert(file,signal){
 ensure(file.size>0,'Choose a nonempty image.')
 const header=await bytesOf(file.slice(0,4096))
 const type=await stillType(file,header)
 signal.throwIfAborted()
 if(header[0]===80&&header[1]===75){
  ensure(file.size<=2000000,'This archive exceeds the 2 MB Core limit. Try importing its original artwork.')
  progress('Verifying your .noodle',64)
  return unpack(await bytesOf(file))
 }
 const id=suggestedName(file.name)
 const alt=id.replace(/[-_]/g,' ')
 const isGIF=header[0]===71&&header[1]===73&&header[2]===70
 const isWebp=header[0]===82&&header[1]===73&&header[2]===70&&header[3]===70
 const read=isGIF?gifInput:isWebp?webpInput:svgInput
 const label=isGIF?'Reading GIF frames':isWebp?'Reading WebP frames':'Rendering SVG motion'
 const update=(i,n)=>{signal.throwIfAborted();progress(label,Math.round(5+42*i/n))}
 if(!type)ensure(file.size<=(isGIF||isWebp?64000000:1048576),
  isGIF||isWebp?'Choose an animation up to 64 MB.':'Choose a supported image or a self-contained SVG up to 1 MiB.')
 const {side,frames,svg,duration,existing,preserve,sourceCount}=await (type?stillInput(file,type):read(await bytesOf(file),update))
 signal.throwIfAborted()
 const coverage=f=>{let sum=0;for(let i=3;i<f.rgba.length;i+=4)sum+=f.rgba[i];return sum}
 const choice=frames.map(coverage),best=Math.max(...choice)
 ensure(best>0,'This image is entirely transparent.')
 const poster=canvas(side)
 const selected=choice[0]>=best*.3?0:choice.indexOf(best)
 poster.getContext('2d').putImageData(new ImageData(frames[selected].rgba,side,side),0,0)
 const pngAt=async size=>{
  const out=canvas(size)
  out.getContext('2d').drawImage(poster,0,0,size,size)
  return bytesOf(await canvasBlob(out))
 }
 if(frames.length===1)return {id,alt,files:{png:await pngAt(side)}}
 const total=Math.max(80,Math.min(5000,Math.round(duration)))
 const webp=preserve||(await encodeLocal(frames,total,side,signal)).webp
 signal.throwIfAborted()
 const {width,parts}=parseWebp(webp)
 const files={webp,gif:existing,png:await pngAt(width)}
 if(svg&&duration===total)files.svg=svg
 const changes=[]
 if(duration!==total)changes.push('Loop adjusted from '+duration/1000+' s to '+total/1000+' s.'+(svg?' The original SVG has different timing and was left out.':''))
 const count=parts.length
 const requested=sourceCount??Math.max(2,Math.round(duration*.06))
 if(count<requested)changes.push('Kept '+count+' of '+requested+(svg?' motion samples':' frames')+' to fit the format limits.')
 const note=changes.join(' ')
 return {id,alt,total,files,note}
}
async function playback(){
 const item=current
 if(!item)return
 $('#play').textContent=paused?'Play':'Pause'
 $('#play').setAttribute('aria-label',paused?'Play preview':'Pause preview')
 if(!item.files.webp||paused||document.hidden){
  for(const c of canvases)player.detach(c)
  const img=await imageFrom(new Blob([item.files.png],{type:'image/png'}))
  if(item===current&&(!item.files.webp||paused||document.hidden))for(const c of canvases){
   const ctx=c.getContext('2d');ctx.clearRect(0,0,item.side,item.side);ctx.drawImage(img,0,0)
  }
 }else{
  const blob=new Blob([item.files.webp],{type:'image/webp'})
  await Promise.all(canvases.map(c=>player.attach(c,item.files.webp,'smooth',item.total,blob)))
 }
}
const liveName=()=>slug($('#shortcode').value.trim())
const liveAlt=()=>$('#description').value.trim()||liveName().replace(/[-_]/g,' ')
function details(){
 if(!current)return
 const name=liveName()
 $('#save').disabled=!$('#shortcode').value.trim()
 $('#shortcode').setAttribute('aria-invalid',String($('#save').disabled))
 $('#big').setAttribute('aria-label',liveAlt())
 const bytes=pack(current,name,liveAlt()).size
 const motion=current.files.webp?[current.total/1000+' s loop',current.frameCount+' frames']:['Still image']
 $('#summary').textContent=[current.side+' × '+current.side,...motion,bytesLabel(bytes)].join('  ·  ')
}
function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove();sound('success')
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function oneFile(key){
 const type={gif:'image/gif',webp:'image/webp',png:'image/png',svg:'image/svg+xml'}[key]
 download(new Blob([current.files[key]],{type}),liveName()+'.'+key)
}
function listParts(){
 $('#parts').replaceChildren()
 for(const k of ['svg','webp','png'])if(current.files[k]){
  const b=document.createElement('button')
  const label=k==='webp'?'WebP':k.toUpperCase()
  b.textContent=label+' · '+bytesLabel(current.files[k].length);b.title='Download '+label
  b.onclick=()=>oneFile(k);$('#parts').append(b)
 }
}
// The still is a choice. Offer every frame, starting from the one already in the file.
let poses=[],turn=0
async function loadPoses(item,signal){
 const {parts,width:side}=parseWebp(item.files.webp)
 const {frames}=await sampleRaster({parts,width:side,height:side,duration:item.total},()=>signal.throwIfAborted())
 const still=canvas(side).getContext('2d')
 still.drawImage(await imageFrom(new Blob([item.files.png],{type:'image/png'})),0,0)
 const {data}=still.getImageData(0,0,side,side)
 signal.throwIfAborted()
 if(item!==current)return
 let best=0,least=Infinity
 frames.forEach(({rgba},n)=>{
  let gap=0
  for(let i=0;i<data.length;i+=16)gap+=Math.abs(rgba[i]-data[i])+Math.abs(rgba[i+3]-data[i+3])
  if(gap<least){least=gap;best=n}
 })
 poses=frames
 $('#frame').max=frames.length-1;$('#frame').value=best
 namePose();$('#pose').hidden=false
}
const namePose=()=>$('#frame').setAttribute('aria-valuetext','Frame '+(Number($('#frame').value)+1)+' of '+poses.length)
$('#frame').oninput=async()=>{
 const item=current,mine=++turn,surface=canvas(item.side)
 namePose()
 surface.getContext('2d').putImageData(new ImageData(poses[$('#frame').value].rgba,item.side,item.side),0,0)
 try{
  const png=await bytesOf(await canvasBlob(surface))
  if(mine!==turn||item!==current)return
  item.files.png=png;paused=true
  listParts();details();await playback()
 }catch(e){failure(e)}
}
async function openFile(file){
 if(!file)return
 reset()
 const controller=job=new AbortController(),signal=controller.signal
 showScreen('busy');progress('Reading your file',3)
 try{
  const item=await convert(file,signal)
  signal.throwIfAborted()
  progress('Verifying files',93)
  const bytes=await bytesOf(pack(item,item.id,item.alt))
  const verified=await unpack(bytes)
  signal.throwIfAborted()
  current=verified;paused=reduced.matches
  // GIF is a separate export. Keep it available for this editing session.
  current.files.gif=item.files.gif
  for(const c of canvases)c.width=c.height=current.side
  $('#play').hidden=!current.files.webp
  $('#slack').disabled=false
  $('#slackFormat').textContent=current.files.webp?'GIF':'PNG'
  $('#shortcode').value=current.id;$('#description').value=current.alt
  $('#timing').textContent=item.note||''
  listParts()
  details()
  await playback()
  signal.throwIfAborted()
  showScreen('ready');sound('ready')
  if(current.files.webp)loadPoses(current,signal).catch(()=>{})
 }catch(e){
  if(signal.aborted)return
  reset();sound('error');failure(e)
 }
}
$('#play').onclick=()=>{paused=!paused;sound('toggle');playback().catch(failure)}
reduced.onchange=()=>{paused=reduced.matches;playback().catch(failure)}
document.addEventListener('visibilitychange',()=>playback().catch(failure))
function previewTheme(dark){
 $('.preview').classList.toggle('dark',dark)
 $('#dark').textContent=dark?'Light':'Dark'
 $('#dark').title=dark?'Preview on a light background':'Preview on a dark background'
}
const matchPreview=()=>previewTheme(document.documentElement.dataset.theme==='dark')
matchPreview()
window.addEventListener('noodlesthemechange',matchPreview)
$('#dark').onclick=()=>{sound('toggle');previewTheme(!$('.preview').classList.contains('dark'))}
$('#shortcode').oninput=$('#description').oninput=details
$('#shortcode').onchange=()=>{$('#shortcode').value=liveName();details()}
$('#save').onclick=()=>download(pack(current,liveName(),liveAlt()),liveName()+'.noodle')
async function slackExport(item,signal){
 const {gif,png,webp}=item.files
 if(gif)return {data:gif,ext:'gif',side:readGIF(gif).width}
 if(!webp){
  if(png.length<slackBytes)return {data:png,ext:'png',side:item.side}
  const img=await imageFrom(new Blob([png],{type:'image/png'}))
  for(const side of candidateSizes(item.side).slice(1)){
   signal.throwIfAborted()
   const out=canvas(side)
   out.getContext('2d').drawImage(img,0,0,side,side)
   const data=await bytesOf(await canvasBlob(out))
   if(data.length<slackBytes)return {data,ext:'png',side}
  }
  throw Error('Could not fit the Slack PNG.')
 }
 // Export only on request. Decode from the portable animation at its own resolution.
 const {parts,width:side}=parseWebp(webp)
 const {frames}=await sampleRaster({parts,width:side,height:side,duration:item.total},()=>signal.throwIfAborted())
 signal.throwIfAborted()
 const result=await encodeLocal(frames,item.total,side,signal,true)
 return {data:result.gif,ext:'gif',side:readGIF(result.gif).width}
}
$('#slack').onclick=async()=>{
 const item=current,signal=job.signal
 $('#slack').disabled=true
 $('#slackFormat').textContent='Preparing…'
 try{
  item.slack??=await slackExport(item,signal)
  signal.throwIfAborted()
  const {data,ext,side}=item.slack
  $('#slackFormat').textContent=ext.toUpperCase()+' · '+side+' × '+side
  download(new Blob([data],{type:'image/'+ext}),liveName()+'.'+ext)
 }catch(e){
  if(!signal.aborted){sound('error');$('#slackFormat').textContent='Try again';failure(e)}
 }finally{if(current===item)$('#slack').disabled=false}
}
$('#zone').onclick=()=>$('#input').click()
$('#input').onchange=e=>{openFile(e.target.files[0]);e.target.value=''}
$('#again').onclick=()=>{reset();sound('navigate');$('#zone').focus()}
$('#cancel').onclick=()=>{reset();sound('close')}
$('#help').onclick=()=>{$('dialog').showModal();sound('open')}
$('dialog').onclose=()=>sound('close')
$('#close').onclick=()=>$('dialog').close()
const samples=JSON.parse($('#samples').textContent)
const demos=demoPlayback(player,key=>Uint8Array.from(atob(samples[key]),ch=>ch.charCodeAt(0)),inspect,reduced)
for(const [id,member] of [['#demoPng','static.png'],['#demoGif','fallback.gif'],['#demoSvg','animated.svg']]){
 $(id).onclick=async()=>{
  try{
   const sample=await demos.get($(id+' canvas').dataset.noodle)
   const file=new File([sample.entries.get(member)],sample.name+'.'+member.split('.')[1])
   await openFile(file)
  }catch(e){failure(e)}
 }
}
let dragDepth=0
document.addEventListener('dragenter',e=>{e.preventDefault();dragDepth++;document.body.classList.add('drag')})
document.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'})
document.addEventListener('dragleave',()=>{if(--dragDepth<=0)document.body.classList.remove('drag')})
document.addEventListener('drop',e=>{
 e.preventDefault();dragDepth=0;document.body.classList.remove('drag')
 const files=e.dataTransfer.files
 if(files.length!==1){failure(Error('Please drop one image at a time.'));return}
 if($('dialog').open)$('dialog').close()
 openFile(files[0])
})
document.addEventListener('paste',e=>{if(e.clipboardData.files.length){e.preventDefault();openFile(e.clipboardData.files[0])}})

if(window!==window.parent)window.openNoodleFile=openFile
else if(location.protocol==='file:')$('#brand').onclick=e=>{e.preventDefault();reset()}
