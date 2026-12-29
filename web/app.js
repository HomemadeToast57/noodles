import {popularKeys} from './popular.js'
import {createPlayer} from './player.js'
import {read,checked,media as libraryMedia,archive,locationOf,openLibrary,resolveEntry,indexBudget,bundledLibraries,checkNoodle} from './reader.js'
import {maxBytes} from './core.js'
const $=s=>document.querySelector(s), el=(tag,cl='',text='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
const cue=(...args)=>window.noodleCue?.(...args)
const icon=id=>'<svg aria-hidden="true" class="icon"><use href="#'+id+'"/></svg>'
const button=(label,fn,cl='',i='')=>{let b=el('button',cl);b.title=label;b.setAttribute('aria-label',label);if(i)b.innerHTML=icon(i);if(!cl.includes('round'))b.append(label);b.onclick=fn;return b}
const dialog=$('#dialog'),grid=$('#grid'),q=$('#query'),body=$('#body'),pref=matchMedia('(prefers-reduced-motion: reduce)')
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('noodle1.'+k))??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem('noodle1.'+k,JSON.stringify(v))}catch{notify('Changes apply to this tab only')}}
let saved=new Set(get('saved',[])),still=pref.matches||get('still',false),tab='explore',filter='popular',current=null,timer
const load=read
const connected=new Map(),media=new Map(),visible=new Set(),targets=new WeakMap()
let builtin=[],community=[]
const libraries=()=>[...builtin,...connected.values(),...community]
// Commit the destination immediately. A second input interrupts the motion.
const canAnimate=()=>!pref.matches&&!still&&!document.hidden&&!!Element.prototype.animate
const easeOut='cubic-bezier(.2,.8,.25,1)'
const effects=new WeakMap()
function move(node,frames,duration=220,delay=0,easing=easeOut){
 effects.get(node)?.cancel()
 if(!canAnimate())return
 const effect=node.animate(frames,{duration,delay,easing,fill:'backwards'})
 effects.set(node,effect)
 return effect
}
function pop(node){
 move(node,[{transform:'scale(.78)'},{transform:'scale(1.15)',offset:.46},{transform:'scale(1)'}],300)
}
function notify(msg){
 clearTimeout(timer)
 const node=$('#toast'),host=dialog.open?dialog:document.body
 host.append(node)
 node.textContent=msg
 move(node,[{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],160)
 timer=setTimeout(()=>{
  const hide=move(node,[{opacity:1},{opacity:0}],135)
  if(hide)hide.onfinish=()=>{if(effects.get(node)===hide)node.textContent=''}
  else node.textContent=''
 },2200)
}
function show(html){
 const nested=dialog.open
 cue(nested?'navigate':'open')
 for(const im of body.querySelectorAll('canvas'))forget(im)
 body.innerHTML=html
 if(nested)move(body,[{opacity:.3,translate:'0 6px'},{opacity:1,translate:'0 0'}])
 else dialog.showModal()
 dialog.scrollTop=0
}
function dismiss(panel){
 if(!panel.open||panel.classList.contains('leaving'))return
 cue('close')
 if(!canAnimate()){panel.close();return}
 panel.classList.add('leaving')
 const out=move(panel,[{opacity:getComputedStyle(panel).opacity,transform:getComputedStyle(panel).transform},
  {opacity:0,transform:panel===dialog?'translateY(5px) scale(.98)':'translateY(12px)'}],135,0,'cubic-bezier(.4,0,.8,.6)')
 out.onfinish=()=>{panel.classList.remove('leaving');panel.close()}
}
$('#closeDialog').onclick=()=>dismiss(dialog)
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss(dialog)}})
dialog.onclose=()=>{
 if(dialog.open)return
 for(const im of body.querySelectorAll('canvas'))forget(im)
 body.replaceChildren();document.body.append($('#toast'));$('#toast').textContent='';sync()
}
async function cached(e,ext){
 if(media.size>=96)for(const [old,p] of media){
  if([...visible].some(img=>old.startsWith(targets.get(img)?.key+'.')))continue
  media.delete(old);p.then(({url})=>URL.revokeObjectURL(url),()=>{});break
 }
 const k=e.key+'.'+ext
 if(!media.has(k))media.set(k,libraryMedia(e,ext,load).then(blob=>({url:URL.createObjectURL(blob),blob,duration:e.duration})).catch(err=>{media.delete(k);throw err}))
 return media.get(k)
}
const makerDialog=$('#makerDialog')
for(const panel of [dialog,makerDialog]){
 panel.addEventListener('cancel',event=>{event.preventDefault();dismiss(panel)})
}
function makeNoodle(file){
 if(makerDialog.open)return
 const frame=el('iframe')
 frame.title='Noodle Maker'
 frame.onload=()=>{
  const maker=frame.contentWindow
  if(typeof maker.openNoodleFile!=='function'){makerDialog.close();notify('Maker unavailable. Open make.html directly.');return}
  // Share the gallery’s audio context across Maker sessions.
  maker.noodleCue=cue
  const back=maker.document.querySelector('#brand')
  back.title='Return to gallery';back.setAttribute('aria-label',back.title)
  back.onclick=e=>{e.preventDefault();dismiss(makerDialog)}
  maker.document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!maker.document.querySelector('dialog[open]')){e.preventDefault();dismiss(makerDialog)}})
  if(file)maker.openNoodleFile(file)
  move(frame,[{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],240)
 }
 if(globalThis.MAKER)frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(globalThis.MAKER),c=>c.charCodeAt(0)))
 else frame.src='make.html'
 makerDialog.replaceChildren(frame);makerDialog.showModal();cue('open');sync()
}
makerDialog.onclose=()=>{if(!makerDialog.open){makerDialog.replaceChildren();sync()}}
$('#make').onclick=()=>makeNoodle()
let dropDepth=0
document.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();dropDepth++;document.body.classList.add('dropHere')}})
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
document.addEventListener('dragleave',()=>{if(--dropDepth<=0){dropDepth=0;document.body.classList.remove('dropHere')}})
document.addEventListener('drop',e=>{
 e.preventDefault();dropDepth=0;document.body.classList.remove('dropHere')
 const files=e.dataTransfer.files
 if(files.length===1)makeNoodle(files[0])
 else notify('Drop one image at a time')
})
const player=createPlayer()
function forget(im){player.detach(im);im.stamp=(im.stamp||0)+1;observer.unobserve(im);visible.delete(im)}

// A new index has filenames only. Resolve identity from verified bytes,
// including when someone clicks a tile before its preview finishes.
const savedSources=new Map(get('savedSources',[]))
const savedKey=e=>e.remote&&!e.verified?savedSources.get(e.href):e.key
const revision=e=>e.archive?'library:'+e.archive.sha256+'#'+e.id:e.key
async function prepare(e,wanted){
 if(!e.remote||e.verified)return
 const before=e.key
 if(!await resolveEntry(e,wanted))return
 for(const button of grid.querySelectorAll('[data-key="'+before+'"]')){
  button.dataset.key=e.key
  button.classList.toggle('selected',saved.has(e.key))
  button.setAttribute('aria-pressed',saved.has(e.key))
 }
 // A bundled community tile may use a legacy key for favorites.
 const duplicate=!current&&[...grid.querySelectorAll('canvas[data-id="'+e.id+'"]')].some(canvas=>{
  const other=targets.get(canvas)
  return other&&other!==e&&revision(other)===e.key
 })
 if(duplicate)render()
 else if(tab==='saved'&&!saved.has(e.key))render()
}
async function action(e,button,run){
 if(!e.remote||e.verified)return run()
 button.disabled=true
 try{await prepare(e);if(button.isConnected)run()}
 catch{notify('Could not verify '+e.id+'.noodle')}
 finally{button.disabled=false}
}
function unavailable(img,e){
 player.detach(img);img.dataset.media='text'
 img.setAttribute('aria-label',e.id+' unavailable')
 const ctx=img.getContext('2d');ctx.clearRect(0,0,128,128);ctx.fillStyle=getComputedStyle(img).color;ctx.fillText(':'+e.id+':',2,65,124)
}
async function display(img){
 const e=targets.get(img);if(!e)return
 const stamp=img.stamp=(img.stamp||0)+1
 const stale=()=>img.stamp!==stamp||!img.isConnected
 if(document.hidden||makerDialog.open||!visible.has(img)){player.detach(img);return}
 if(e.remote){
  try{await prepare(e,()=>!stale()&&visible.has(img)&&!document.hidden)}
  catch{if(!stale())unavailable(img,e);return}
  if(stale()||!e.verified)return
  img.setAttribute('aria-label',e.alt)
 }
 const order=!still&&e.animated?['webp','png']:['png']
 if(order[0]==='png')player.detach(img)
 for(const ext of order){
  try{
   const {url,blob,duration}=await cached(e,ext)
   if(stale())return
   if(ext==='png'){
    const poster=new Image();poster.src=url;await poster.decode()
    if(stale())return
    player.detach(img)
    const ctx=img.getContext('2d');ctx.clearRect(0,0,128,128);ctx.drawImage(poster,0,0,img.width,img.height)
    img.dataset.media='png'
   }else{
    await player.attach(img,e.key+'.'+ext,ext,duration,blob)
   }
   return
  }catch{if(stale())return}
 }
 unavailable(img,e)
}
const observer=new IntersectionObserver(entries=>{for(const {target:t,isIntersecting:v} of entries){if(!t.isConnected){forget(t);continue}if(v)visible.add(t);else visible.delete(t);display(t)}})
function picture(e,variant){const im=el('canvas');im.width=im.height=128;im.variant=variant;im.setAttribute('role','img');im.setAttribute('aria-label',e.alt);im.dataset.id=e.id;if(e.original)im.dataset.original=e.ext;if(e.tags.includes('devicon'))im.classList.add('product-logo');targets.set(im,e);observer.observe(im);return im}
function sync(){for(const im of visible)if(!im.isConnected)forget(im);else display(im)}
document.addEventListener('visibilitychange',sync)
function motion(){document.body.classList.toggle('still',still);const m=$('#motion');m.innerHTML=icon(still?'play':'pause')+(still?'Play all':'Pause all');m.setAttribute('aria-label',m.textContent);sync()}
$('#motion').onclick=()=>{still=!still;cue('toggle');put('still',still);motion();pop($('#motion .icon'))};pref.onchange=()=>{still=pref.matches;motion()}
function saveButton(e){
 const b=button('Save '+e.id,()=>action(e,b,()=>{
  if(saved.has(e.key)){
   saved.delete(e.key)
   for(const [url,key] of savedSources)if(key===e.key)savedSources.delete(url)
  }else{
   saved.add(e.key)
   if(e.remote)savedSources.set(e.href,e.key)
  }
  put('savedSources',[...savedSources]);put('saved',[...saved])
  cue(saved.has(e.key)?'select':'tap',.32,'bubble');update();pop(b.querySelector('svg'))
  if(tab==='saved')render('remove');else counts()
 }),'round fav','save')
 b.dataset.key=e.key
 function update(){for(const x of document.querySelectorAll('[data-key="'+e.key+'"]')){x.classList.toggle('selected',saved.has(e.key));x.setAttribute('aria-pressed',saved.has(e.key))}}
 b.classList.toggle('selected',saved.has(e.key));b.setAttribute('aria-pressed',saved.has(e.key));return b
}
function counts(){
 const keys=new Set()
 if(saved.size)for(const group of libraries())for(const item of group.emoji)if(saved.has(savedKey(item)))keys.add(savedKey(item))
 const badge=$('#count'),value=keys.size?String(keys.size):''
 if(badge.textContent!==value){badge.textContent=value;if(value)pop(badge)}
}
function downloadURL(url,name){let a=el('a');a.download=name;a.href=url;a.click();cue('success')}
async function download(e,ext,name=e.id){try{const file=name+'.'+(ext==='smooth'?'smooth.webp':ext);downloadURL((await cached(e,ext)).url,file);notify(file+' downloaded')}catch{notify('Could not verify this file')}}
async function copy(text){try{await navigator.clipboard.writeText(text);cue('ready');notify('Copied')}catch{window.prompt('Copy this text',text)}}
function slackName(e){return e.original||e.source||e.remote?e.id:'noodle'+e.id.replace(/[-_]/g,'')}
let encoder
function galleryEncoder(){
 if(!encoder)encoder=new Promise((resolve,reject)=>{
  const frame=el('iframe')
  frame.hidden=true
  frame.title='Local Noodle encoder'
  frame.onload=()=>{
   const encode=frame.contentWindow.encodeGalleryFile
   if(encode)resolve(encode)
   else {frame.remove();encoder=null;reject(Error('Maker unavailable'))}
  }
  if(globalThis.MAKER)frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(globalThis.MAKER),c=>c.charCodeAt(0)))
  else frame.src='make.html'
  document.body.append(frame)
 })
 return encoder
}
const animated=e=>!!e.animated
async function galleryExport(e,slack){
 const data=await archive(e)
 const file=new Blob([data],{type:'application/octet-stream'})
 if(!slack)return file
 // Built-in libraries include a checked GIF. For other libraries the
 // offline Maker can derive a destination-specific export from Core.
 if(e.archive&&!e.original)return libraryMedia({...e,bytes:data},animated(e)?'gif':'png')
 const encode=await galleryEncoder()
 return encode(file)
}
async function downloadOriginal(e){
 try{
  const bytes=await checked(load,e.original,e.files[e.ext])
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
  downloadURL(url,e.id+'.'+e.ext)
  setTimeout(()=>URL.revokeObjectURL(url),20000)
 }catch{notify('Could not verify the original')}
}
async function downloadNoodle(e,b,slack=false){
 if(b.disabled)return
 b.disabled=true
 const label=b.lastChild,old=label?.textContent
 if(label?.nodeType===3)label.textContent='Preparing…'
 try{
  await prepare(e)
  const blob=await galleryExport(e,slack)
  const filename=slack?slackName(e)+(animated(e)?'.gif':'.png'):e.id+'.noodle'
  const link=URL.createObjectURL(blob)
  downloadURL(link,filename)
  setTimeout(()=>URL.revokeObjectURL(link),20000)
  notify(filename+' downloaded')
 }catch(err){cue('error');notify('Could not prepare the download. '+err.message)}
 finally{b.disabled=false;if(label?.nodeType===3)label.textContent=old}
}
function slackSample(e){
 const sample=$('.sample')
 const codes=el('div','samplehead')
 const previewDark=sample.classList.toggle('dark',document.documentElement.dataset.theme==='dark')
 const dark=button(previewDark?'Light mode':'Dark mode',()=>{
  cue('toggle')
  dark.textContent=sample.classList.toggle('dark')?'Light mode':'Dark mode'
  dark.title=dark.textContent
  dark.setAttribute('aria-label',dark.textContent)
 })
 codes.append(el('strong','','Slack preview'),dark)
 const mini=()=>picture(e,'gif')
 const message=el('div','chatline'),msg=el('div','bubble')
 msg.append('We shipped it!',mini())
 const chip=button('Add reaction',()=>{
  const on=chip.getAttribute('aria-pressed')!=='true'
  chip.setAttribute('aria-pressed',on)
  chip.setAttribute('aria-label',on?'Remove reaction':'Add reaction')
  cue(on?'select':'tap',.32,'bubble')
  counter.textContent=on?'2':'1';pop(counter)
 },'round chip')
 const counter=el('b','','1')
 chip.setAttribute('aria-pressed','false');chip.append(mini(),counter)
 const stack=el('div','stack');stack.append(msg,chip)
 const jumbo=el('div','jumbo');jumbo.append(mini(),el('small','','Emoji only'))
 message.append(stack,jumbo);sample.append(codes,message)
}
function detail(e,p){
 show(`<div class="preview"></div><div class="inner detail">
  <div class="row"><h2 id="title"></h2><div id="controls"></div></div>
  <p id="alt"></p>
  <div class="sample"></div>
  <div id="downloads"></div>
  <p id="formatHint"></p>
  <button id="moreDetail" aria-expanded="false" aria-controls="extras">Details<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
  <div id="extras" inert><div><div id="slackCode"></div>
  <div class="row" id="other"></div><div class="minor" id="info"></div><div class="minor" id="ref"></div></div></div>
 </div>`)
 $('.preview').append(picture(e))
 const code=':'+e.id+':',title=button('Copy shortcode '+code,()=>copy(code),'copy-code')
 title.replaceChildren(code)
 title.insertAdjacentHTML('beforeend',icon('copy'))
 $('#title').append(title)
 const words=text=>text.replace(/[-_]+/g,' ').trim().toLowerCase()
 $('#alt').textContent=e.alt
 $('#alt').hidden=words(e.alt)===words(e.id)
 slackSample(e)
 const fav=saveButton(e);fav.classList.remove('fav')
 $('#controls').append(fav)
 const primary=button('Download .noodle',ev=>downloadNoodle(e,ev.currentTarget),'solid','down')
 primary.id='noodle'
 const slack=button((animated(e)?'GIF':'PNG')+' for Slack',ev=>downloadNoodle(e,ev.currentTarget,true),'outline','down')
 slack.id='slackDownload'
 $('#downloads').append(primary,slack)
 $('#formatHint').textContent=animated(e)?'A .noodle bundles the animation, a still image and alt text.':'A .noodle keeps the image and its alt text together.'
 const toggle=$('#moreDetail'),extras=$('#extras')
 toggle.onclick=()=>{
  const open=toggle.getAttribute('aria-expanded')!=='true'
  toggle.setAttribute('aria-expanded',open)
  cue(open?'open':'close',.17)
  extras.inert=!open
 }
 if(slackName(e)!==e.id){
  const name=':'+slackName(e)+':'
  $('#slackCode').append(el('span','','Slack shortcode'),button(name,()=>copy(name),'code','copy'))
 }
 if(e.original){
  const kb=Math.ceil(e.files[e.ext].bytes/1000)
  $('#other').append(button('Original '+e.ext.toUpperCase()+' · '+kb+' KB',()=>downloadOriginal(e),'outline','down'))
  $('#info').append(button(p.name,()=>{dialog.close();go('explore',p)}),el('span','','Community · artist and license unknown'))
 }else{
  $('#info').append(button(p.name,()=>{dialog.close();go('explore',p)}),el('span','',p.author?p.author+' · '+p.license:'Connected library'))
 }
 if(p.notices){
  const credit=button('Credits',async()=>{
   try{
    const files=await notices(p)
    const text=[p.author,p.license,e.id,JSON.stringify(e.source||{})].join('\n')+'\n'+files.map(([_,data])=>new TextDecoder().decode(data)).join('\n')
    const link=URL.createObjectURL(new Blob([text],{type:'text/plain'}));downloadURL(link,e.id+'-credits.txt');setTimeout(()=>URL.revokeObjectURL(link),10000)
   }catch{notify('Could not verify credits')}
  })
  $('#info').append(credit)
 }
 // External links come only from the built-in credits.
 if(builtin.includes(p)){
  const upstream=(label,url)=>{
   const link=el('a','',label+' ↗')
   link.href=url;link.target='_blank';link.rel='noopener noreferrer'
   $('#info').append(link)
  }
  const url=e.source?.url
  if(/^https:\/\/(?:raw\.githubusercontent\.com|media\.githubusercontent\.com|cdn\.discordapp\.com|fonts\.gstatic\.com)\//.test(url))upstream('Source file',url)
  if(e.id==='partyparrot')upstream('Pixel rainbow GIF','https://raw.githubusercontent.com/jmhobbs/cultofthepartyparrot.com/9dd863d2a8862c125e2b982a83e6a6913a5fc649/parrots/parrot.gif')
 }
 for(const x of animated(e)?['webp','png']:['png']){
  $('#other').append(button(x==='png'?'PNG':'WebP',()=>download(e,x),'outline'))
 }
 $('#ref').append(button('Copy library URL',()=>copy(p.url||new URL('index.json',e.href).href),'','link'),button('Slack instructions',slackHelp))
 sync()
}
function tile(e,p){
 const card=el('article','tile'),face=el('button','face')
 
 face.append(picture(e),el('span','short',':'+e.id+':'));face.onclick=()=>action(e,face,()=>detail(e,p))
 face.setAttribute('aria-description',p.name)
 card.append(face,saveButton(e),button('Download '+e.id+'.noodle',ev=>downloadNoodle(e,ev.currentTarget),'round quick','down'))
 return card
}
const filters=$('#filters')
function showFilterEdges(){
 const {scrollLeft,scrollWidth,clientWidth}=filters
 filters.classList.toggle('more-left',scrollLeft>1)
 filters.classList.toggle('more-right',scrollWidth-clientWidth-scrollLeft>1)
}
filters.addEventListener('scroll',showFilterEdges,{passive:true})
window.addEventListener('resize',showFilterEdges)
document.fonts.ready.then(showFilterEdges)
function go(next,p=null,selection=''){
 const changed=tab!==next||current!==p||filter!==selection||q.value
 if(changed)cue('navigate')
 current=p;tab=next;filter=selection;q.value=''
 window.scrollTo(0,0)
 render(changed?'tab':'')
 filters.scrollLeft=0
}
for(const id of ['explore','saved','brand'])$('#'+id).onclick=()=>{
 const next=id==='brand'?'explore':id
 go(next,null,next==='explore'?'popular':'')
}
const synonyms={lol:'funny',lmao:'dead',haha:'laughing',ship:'ship',deploying:'deploy',celebrating:'party',celebration:'party',heartbroken:'sad',stare:'eyes',cry:'cry',sleepy:'tired',exhausted:'tired',awk:'awkward',approval:'approved',thank:'thank',win:'win',congrats:'congrat',omg:'wow',food:'food',dancing:'danc',wfh:'work',friday:'party'}
let loadingBase=true,baseFailure=false
const batchSize=60
let page
function fillRows(){
 if(!page)return
 const {cards,next,target}=page
 // CSS auto-fill exposes the actual number of tracks, even at fractional widths.
 const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
 const end=Math.min(cards.length,Math.ceil(target/columns)*columns)
 if(page.shown===end)return
 while(page.shown>end){
  const last=grid.children[--page.shown]
  forget(last.querySelector('canvas'))
  last.remove()
 }
 const added=document.createDocumentFragment()
 while(page.shown<end)added.append(tile(...cards[page.shown++]))
 grid.insertBefore(added,next.parentNode?next:null)
 if(end===cards.length){
  next.remove()
  page=null
 }else{
  const label='Show more · '+(cards.length-end)+' left'
  next.textContent=next.title=label
  next.setAttribute('aria-label',label)
  if(!next.parentNode)grid.append(next)
 }
}
window.addEventListener('resize',fillRows)
function startPage(cards){
 const next=button('Show more',()=>{
  cue('tap')
  const first=page.shown
  page.target=first+batchSize
  fillRows()
  reveal(first)
 },'outline')
 next.style.gridColumn='1 / -1'
 page={cards,next,shown:0,target:batchSize}
 fillRows()
}
let popular=[]
function popularCards(builtin,groups){
 const wanted=new Set(popularKeys),found=new Map()
 for(const p of [...builtin,...groups])for(const e of p.emoji){
  const key=p.external?e.key.slice('community:'.length):p.slug+'/'+e.id
  if(wanted.has(key))found.set(key,[e,p])
 }
 return popularKeys.map(key=>found.get(key)).filter(Boolean)
}
// Start with familiar shortcodes. Interleave the rest so paging never means
// scrolling through one entire library before seeing another collection.
const highlights=[
 'jammies-dog','meow-party','goat','postman','eyes','taco','party-blob','facepalm','openapi','rocket','clapping',
 'teams-eyes','100','claude','meow_attention','joystick','sushi','sloth','mind-blown','confetti','point-up',
 'blob_smiley','bug','clinking-beer-mugs','shark','typing','react','crystal-ball','fingerheart',
 't-rex','figma','raccoon','high-voltage','partyparrot','stonks','blob-yes','check-green',
 'victory-hand','alien-monster','octagonal-sign','duck','tada','otter','game-die',
 'python','laptop','burger','rock-on','tw-trophy','cool','beer-mug','pinching-hand','rust','doughnut'
]
function mixExplore(cards){
 const curated=new Set(builtin)
 const rank=new Map(highlights.map((id,i)=>[id,i]))
 const order=new Map(),next=new Map()
 for(const [e,p] of cards){
  if(e.featured)order.set(e,e.rank)
  else if(curated.has(p)&&rank.has(e.id)){
   order.set(e,rank.get(e.id))
   rank.delete(e.id)
  }else{
   const position=next.get(p)||0
   order.set(e,highlights.length+position)
   next.set(p,position+1)
  }
 }
 cards.sort(([a],[b])=>order.get(a)-order.get(b))
}
// The background glides independently of the labels. Read the current
// position mid-flight so a second click can change direction immediately.
const indicator=el('span','nav-indicator')
indicator.setAttribute('aria-hidden','true')
function selectTab(){
 const next=$('#'+tab)
 if(indicator.parentElement===next)return
 const from=indicator.isConnected?indicator.getBoundingClientRect():null
 for(const n of document.querySelectorAll('nav button')){
  n.classList.toggle('on',n===next)
  if(n===next)n.setAttribute('aria-current','page')
  else n.removeAttribute('aria-current')
 }
 effects.get(indicator)?.cancel()
 next.append(indicator)
 if(!from||!canAnimate())return
 const to=indicator.getBoundingClientRect()
 move(indicator,[
  {transform:'translateX('+(from.left-to.left)+'px)',width:from.width+'px'},
  {transform:'translateX(0)',width:to.width+'px'}
 ],290,0,'cubic-bezier(.22,.88,.25,1)')
}
function reveal(first=0){
 if(!canAnimate())return
 const children=Array.from(grid.children).slice(first,first+48)
 const visibleItems=children.map(node=>[node,node.getBoundingClientRect().top])
  .filter(([,y])=>y<innerHeight&&y>-180)
 for(const [node,y] of visibleItems){
  // A small delay by row, capped even on tall displays.
  const delay=Math.min(54,(y-visibleItems[0][1])*.11)
  move(node,[{opacity:.2,translate:'0 8px'},{opacity:1,translate:'0 0'}],235,Math.max(0,delay))
 }
}
function render(change){
 const removing=change==='remove'&&canAnimate()
 const old=removing?new Map([...grid.querySelectorAll('.fav')].map(b=>[b.dataset.key,b.parentElement.getBoundingClientRect()])):null
 drawGallery()
 if(change==='tab'||change==='filter'){
  if(change==='tab')move(filters,[{opacity:.4,translate:'0 4px'},{opacity:1,translate:'0 0'}],180)
  reveal()
 }else if(old){
  if(!grid.querySelector('.tile'))reveal()
  for(const heart of grid.querySelectorAll('.fav')){
   const before=old.get(heart.dataset.key),card=heart.parentElement
   if(!before||before.top>innerHeight+160)continue
   const after=card.getBoundingClientRect()
   if(before.left===after.left&&before.top===after.top)continue
   const x=before.top===after.top?before.left-after.left:0
   move(card,[{translate:x+'px '+(x?0:10)+'px',opacity:x?1:.3},{translate:'0 0',opacity:1}])
  }
 }
}
function drawGallery(){
 page=null
 for(const im of grid.querySelectorAll('canvas')){forget(im)}
 grid.replaceChildren();counts()
 selectTab()
 // Search from Popular spans all sources. Clearing it returns to the shelf.
 const showPopular=tab==='explore'&&!current&&(popular.length>0||loadingBase)
 const activeFilter=filter==='popular'&&(!showPopular||q.value.trim())?'':filter
 grid.classList.toggle('popular',activeFilter==='popular')
 const mode=current?'library':showPopular?'explore':'moods'
 const reuse=filters.dataset.mode===mode&&!current
 filters.dataset.mode=mode
 if(!reuse)filters.replaceChildren()
 if(current)filters.append(button('All emoji',()=>go('explore'),'pill'),el('strong','',current.name))
 else if(!reuse)for(const tag of [...(showPopular?['Popular']:[]),'All','Animated','Text','Work','Party','Animals','Tech','Food','Love','Awkward','Tired','Happy']){
  const f=tag==='All'?'':tag.toLowerCase(),b=button(tag,event=>{
   if(f===filter&&!q.value)return
   if(f==='popular')q.value=''
   if(f!==filter)cue('tap',.16)
   filter=f;render('filter')
   const active=filters.querySelector('.mood.on')
   if(event.detail===0)active.focus({preventScroll:true})
   active.scrollIntoView({block:'nearest',inline:'nearest'})
  },'pill mood',f==='popular'?'flame':'')
  if(f==='popular')b.title='Handpicked community favorites'
  b.value=f
  filters.append(b)
 }
 for(const b of filters.querySelectorAll('.mood')){
  const selected=b.value===activeFilter
  b.classList.toggle('on',selected)
  b.setAttribute('aria-pressed',selected)
 }
 requestAnimationFrame(showFilterEdges)
 if(!libraries().length&&(loadingBase||baseFailure)){
  const state=el('div','empty')
  state.setAttribute('role','status')
  if(loadingBase)state.append(el('p','','Loading emoji…'))
  else state.append(el('h2','','Couldn’t load the emoji library'),el('p','','Check that the library is online.'),button('Try again',loadBase,'outline'))
  grid.append(state)
  return
 }
 if(activeFilter==='popular'){
  for(const [entry,group] of popular)grid.append(tile(entry,group))
  const all=button('Explore all emoji',()=>go('explore'),'outline')
  all.style.gridColumn='1 / -1'
  grid.append(all)
  return
 }
 const shortcode=q.value.toLowerCase().trim().replace(/:/g,'')
 const exact=shortcode.replace(/[_ -]/g,'')
 const words=q.value.toLowerCase().replace(/[:_-]/g,' ').trim().split(/\s+/).map(w=>synonyms[w]||w)
 const cards=[],seen=new Set()
 for(const p of current?[current]:libraries()){
  let entries=p.emoji.filter(e=>{
   if(tab==='saved'&&!saved.has(savedKey(e)))return false
   if(activeFilter&&(activeFilter==='animated'?!e.animated:!e.tags.includes(activeFilter)))return false
   if(!shortcode)return true
   const terms=e.terms??=[e.id.replace(/[-_]/g,' '),e.alt,p.name,slackName(e),...e.tags].join(' ').toLowerCase()
   return (words.every(w=>terms.includes(w))||!!exact&&[e.id,...e.tags].some(k=>k.replace(/[-_ ]/g,'')===exact))
  })
  if(!entries.length)continue
  for(const e of entries){
   const identity=revision(e)
   if(seen.has(identity))continue
   seen.add(identity)
   cards.push([e,p])
  }
 }
 if(!current&&!q.value&&tab==='explore')mixExplore(cards)
 if(exact){
  // Keep distinct shortcodes like party-blob and party_blob addressable.
  const rank=e=>e.id===shortcode?(e.featured?3:2):Number(e.id.replace(/[-_]/g,'')===exact)
  cards.sort(([a],[b])=>rank(b)-rank(a))
 }
 if(cards.length)startPage(cards)
 if(!grid.children.length){
  const empty=el('div','empty'),none=tab==='saved'&&!saved.size
  empty.append(el('h2','',none?'No favorites yet':'No matching emoji'),el('p','',none?'Tap a heart to save a reaction on this device.':'Try another mood or browse the full collection.'),button('Explore all',()=>go('explore'),'outline'))
  grid.append(empty)
 }
}
q.oninput=()=>render();document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&document.activeElement!==q&&!e.metaKey&&!e.ctrlKey){e.preventDefault();q.focus()}})
function help(){
 show(`<div class="inner"><h2 id="title">An open emoji format</h2>
 <p>One <strong>.noodle</strong> file carries a PNG and a description. Animated emoji also include a looping WebP with its own timing. Apps can import it into their own pickers and store it wherever they choose.</p>
 <h3>Try it in your app</h3>
 <p>Open the JavaScript example in your browser or run the Python reader. Both work offline with the included still and animated samples.</p>
 <button class="solid full" id="starter">Download starter kit</button>
 <p><a href="docs.html">Get started</a> · <a href="docs.html#core">Read the standard</a> · <a href="https://github.com/HomemadeToast57/noodles/blob/main/NOODLE.md">GitHub ↗</a></p>
 <h3>Share a collection</h3>
 <p>Host a folder of .noodle files and share one URL with your team.</p>
 <div id="buttons" class="row"></div></div>`)
 $('#starter').onclick=()=>downloadURL('Noodles-Starter.zip' /* offline */,'Noodles-Starter.zip')
 $('#buttons').append(button('Create a library',hosting,'outline'),button('Add library',manage,'outline','plus'))
 sync()
}
function hosting(){
 show(`<div class="inner library-dialog"><h2 id="title">Create a library</h2>
  <p>Choose your .noodle files. We’ll make an index and put everything in one ZIP on this device.</p>
  <form><label>Library name<input name="title" required maxlength="80" placeholder="Team emoji"></label>
  <label>Noodles<input type="file" multiple required accept=".noodle" name="items"></label>
  <p class="error" role="alert"></p><button class="solid full">Download library ZIP</button></form>
  <p>Unzip it on an HTTPS host that allows cross-origin reads. Share the folder URL. Include any required artwork credits before publishing.</p>
  <a href="docs.html#libraries">Read the hosting guide ↗</a></div>`)
 const form=body.querySelector('form')
 form.onsubmit=async ev=>{
  ev.preventDefault()
  const submit=form.querySelector('button'),error=form.querySelector('.error')
  submit.disabled=true;error.textContent=''
  try{
   const name=form.elements.title.value.trim(),items=[...form.elements.items.files]
   if(!name)throw Error('Enter a library name.')
   if(items.reduce((total,f)=>total+f.size,0)>40*1024*1024)throw Error('This ZIP builder supports up to 40 MiB at once.')
   if(items.length+1>=65535)throw Error('Too many entries for a single ZIP32 archive. Host the folder directly.')
   const files=new Map()
   for(const file of items){
    if(file.size>maxBytes||!file.name.endsWith('.noodle'))throw Error('Choose .noodle files up to 2 MB.')
    const data=new Uint8Array(await file.arrayBuffer())
    const item=await checkNoodle(data)
    const filename=item.name+'.noodle'
    if(files.has(filename))throw Error('Two emoji use the name '+item.name+'. Rename one in Make.')
    files.set(filename,data)
   }
   if(!form.isConnected)return
   const index={version:1,name,noodles:[...files.keys()]}
   const data=new TextEncoder().encode(JSON.stringify(index))
   if(data.length>indexBudget)throw Error('This gallery supports index files up to 2 MiB.')
   const url=URL.createObjectURL(zip([['index.json',data],...files]))
   downloadURL(url,'noodles-library.zip');setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch(err){error.textContent=err.message}
  finally{submit.disabled=false}
 }
}
function slackHelp(){
 show('<div class="inner"><h2 id="title">Use one in Slack</h2><p>Download the GIF or PNG for Slack. On Slack desktop, open the emoji picker, select Add Emoji and upload the image. Enter the filename without the extension or colons, then save. If the name is taken, choose another. Workspace permissions apply.</p></div>')
 sync()
}
$('#host').onclick=hosting
$('#about').onclick=help
function persist(){
 put('libraries',[...connected.keys()])
 if(![...connected.values()].some(g=>g.unavailable))$('#message').textContent=''
}
function manage(){
 show(`<div class="inner library-dialog"><h2 id="title">Add library</h2>
  <p>Paste the URL of a folder containing index.json and .noodle files. The gallery reads the list first and loads emoji as you browse. Only connect hosts you trust.</p>
  <form><label for="address">Library URL</label><input type="url" required id="address" placeholder="https://example.org/emoji/" spellcheck="false">
  <p class="error" role="alert"></p><button class="solid full">Connect library</button></form>
  <div id="list"></div><button id="guide" class="outline full">Create a library</button></div>`)
 const form=body.querySelector('form'),error=form.querySelector('.error')
 async function connect(input,b){
  b.disabled=true;error.textContent=''
  const label=b.textContent;b.textContent='Checking…'
  try{
   const library=await openLibrary(input)
   if(!form.isConnected||!dialog.open)return
   connected.set(library.url,library);persist();cue('success')
   dialog.close();go('explore',library)
   notify(library.name+' · '+library.emoji.length+' emoji')
  }catch(err){
   cue('error')
   error.textContent=err instanceof TypeError?'Could not reach the library. Check the URL and cross-origin access.':err.message
  }finally{b.disabled=false;b.textContent=label}
 }
 for(const [url,r] of connected){
  const row=el('div','library-row'),info=el('div')
  const open=button(r.name,()=>{dialog.close();go('explore',r)})
  open.disabled=!!r.unavailable
  info.append(open,el('small','',url))
  row.append(info,button('Refresh',ev=>connect(url,ev.currentTarget),'outline'),button('Remove',()=>{
   connected.delete(url);persist();go('explore');manage()
  },'outline'))
  $('#list').append(row)
 }
 const previous=get('repos',[])
 if(previous.length){
  const old=el('div')
  old.append(el('p','','These older sources need new library URLs.'))
  for(const url of previous)old.append(el('p','',url))
  old.append(button('Dismiss',()=>{put('repos',[]);old.remove()},'outline'))
  $('#list').append(old)
 }
 $('#guide').onclick=hosting
 form.onsubmit=ev=>{ev.preventDefault();connect($('#address').value.trim(),form.querySelector('button'))}
 sync()
}
$('#add').onclick=manage
function zip(files){
 const head=[],dir=[];let offset=0,length=0
 const bytes=(...args)=>{const a=[];for(const [v,n] of args)for(let j=0;j<n;j++)a.push((v>>>(8*j))&255);return new Uint8Array(a)}
 for(const [path,data] of files){
  let crc=-1;for(const octet of data){crc^=octet;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
  const name=new TextEncoder().encode(path),common=bytes([20,2],[0,6],[33,2],[~crc,4],[data.length,4],[data.length,4],[name.length,2],[0,2])
  head.push(bytes([0x04034b50,4]),common,name,data)
  dir.push(bytes([0x02014b50,4],[20,2]),common,bytes([0,4],[0,6],[offset,4]),name)
  offset+=30+name.length+data.length;length+=46+name.length
 }
 return new Blob([...head,...dir,bytes([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[length,4],[offset,4],[0,2])],{type:'application/zip'})
}
async function notices(p){
 return Promise.all(Object.entries(p.notices||{}).map(async ([name,rec])=>[name,await checked(load,new URL(name,p.url).href,rec)]))
}
async function loadBase(){
 loadingBase=true
 render()
 try{
  const external=import('./community-emoji.js').then(m=>m.communityGroups(load)).catch(err=>{
   console.warn('Community emoji unavailable',err)
   return []
  })
  ;[builtin,community]=await Promise.all([bundledLibraries(),external])
  // Preserve favorites from the previous bundled release IDs on this device.
  if(saved.size){
   let changed=false
   for(const group of builtin)for(const item of group.emoji){
    if(saved.delete(group.legacy+'#'+item.id)){
     saved.add(item.key);changed=true
    }
   }
   if(changed)put('saved',[...saved])
  }
  popular=popularCards(builtin,community)
  baseFailure=false
 }catch(err){
  baseFailure=true
  console.warn('Noodles library unavailable',err)
 }finally{
  loadingBase=false
  render()
 }
}
motion()
await loadBase()
for(const input of get('libraries',[])){
 try{
  const url=locationOf(input)
  if(!connected.has(url)){
   connected.set(url,await openLibrary(url))
   render()
  }
 }catch{
  $('#message').textContent='Library unavailable. Open Add library to retry.'
  connected.set(input,{name:'Unavailable',emoji:[],unavailable:true})
 }
}
