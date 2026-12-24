import {createPlayer} from './player.js'
import {checked,catalog,openPack,asset,formats,reference,locationOf,read} from './reader.js'
const $=s=>document.querySelector(s), el=(tag,cl='',text='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
const cue=(...args)=>window.noodleCue?.(...args)
// Wordmark start
{
 const brand=document.querySelector('#brand')
 const bed=brand.closest('.sticker-bed')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const canMove=()=>!reduced.matches&&!document.body.classList.contains('still')
 const eyes=bed.querySelectorAll('.pupil')
 let gaze=0
 function lookAt(event){
  if(!canMove()||gaze||bed.querySelector('.bubble-eyes.grab,.bubble-eyes.reacting'))return
  gaze=requestAnimationFrame(()=>{
   gaze=0
   if(bed.querySelector('.bubble-eyes.reacting'))return
   const rect=bed.getBoundingClientRect()
   const dx=Math.tanh(((event.clientX-rect.left)/rect.width-.5)*4)
   const dy=Math.tanh(((event.clientY-rect.top)/rect.height-.5)*3)
   for(const eye of eyes){
    const range=6
    eye.setAttribute('transform','translate('+dx*range+' '+dy*range+')')
   }
  })
 }
 bed.addEventListener('pointermove',lookAt)
 bed.addEventListener('pointerleave',()=>{
  cancelAnimationFrame(gaze);gaze=0
  for(const eye of eyes)eye.removeAttribute('transform')
 })
 // Lift the letters and their outlines together near the pointer.
 const pops=[...brand.querySelectorAll('.pop')].map(node=>({node,x:Number(node.dataset.x)}))
 let target=0,position=0,amount=0,hover=false,focus=false,last=0,frame=0
 function animate(now){
  frame=0
  const active=canMove()&&!brand.classList.contains("grab")&&(hover||focus)
  const dt=Math.min(50,last?now-last:16)
  last=now
  position+=(target-position)*(1-Math.exp(-dt/48))
  amount+=(Number(active)-amount)*(1-Math.exp(-dt/(active?60:90)))
  if(!canMove()||(!active&&amount<.003))amount=0
  for(const {node,x} of pops){
   const lift=amount*Math.exp(-(((x-position)/47)**2))
   if(!lift)node.removeAttribute('transform')
   else node.setAttribute('transform','translate(0 '+(-13*lift)+') scale('+(1+.045*lift)+' '+(1+.13*lift)+')')
  }
  if((active&&(amount<.998||Math.abs(position-target)>.1))||(!active&&amount))frame=requestAnimationFrame(animate)
  else last=0
 }
 function wake(){if(!frame)frame=requestAnimationFrame(animate)}
 function follow(e){
  if(brand.classList.contains('grab'))return
  const rect=brand.getBoundingClientRect()
  target=Math.max(-130,Math.min(130,346*((e.clientX-rect.left)/rect.width-.5)))
  if(!amount)position=target
  hover=true;wake()
 }
 brand.addEventListener('pointerdown',()=>{
  hover=false;amount=0
  for(const {node} of pops)node.removeAttribute('transform')
 })
 brand.addEventListener('lostpointercapture',e=>{
  if(e.pointerType==='mouse'&&brand.matches(':hover'))follow(e)
 })
 brand.addEventListener('pointerenter',follow)
 brand.addEventListener('pointermove',follow)
 for(const event of ['pointerleave','pointercancel'])brand.addEventListener(event,()=>{hover=false;wake()})
 brand.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){hover=false;wake()}})
 brand.addEventListener('focus',()=>{focus=brand.matches(':focus-visible');if(focus){target=0;wake()}})
 brand.addEventListener('blur',()=>{focus=false;wake()})
 reduced.addEventListener('change',wake)
 new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']})
}
// Wordmark end
{
 const bed=$('.sticker-bed'),reset=$('#resetStickers'),brand=$('#brand')
 const pieces=[...bed.querySelectorAll('.sticker')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=(n,a,b)=>Math.min(Math.max(n,a),b)
 const numeric=(node,key)=>Number(node.style.getPropertyValue('--'+key))
 const still=()=>reduced.matches||document.body.classList.contains('still')
 let front=1,resetTimer
 // The three strands use native SVG paths. Keep their clocks in step with CSS playback.
 const waves=pieces.filter(piece=>piece.querySelector('animate'))
 function syncWaves(){
  const paused=still()||bed.classList.contains('offscreen')
  for(const node of waves){
   const svg=node.firstElementChild
   if(paused||node.classList.contains('grab'))svg.pauseAnimations?.()
   else svg.unpauseAnimations?.()
  }
 }
 // Keep the artwork interactive without moving the button under the pointer.
 function wireReaction(node){
  const svg=node.firstElementChild
  const pupils=svg.querySelectorAll('.pupil')
  let over=false,focused=false,frame=0,started=0,last=0,x=.5,y=.5,position=.5
  function paint(time){
   frame=0
   const dt=Math.min(60,time-last)
   last=time
   const target=over?x:.5-.42*Math.cos((time-started)/575)
   position+=(target-position)*(1-Math.exp(-dt/68))
   const lateral=position*2-1
   svg.style.setProperty('--lean',(lateral*8)+'deg')
   if(node.classList.contains('bloom'))svg.style.setProperty('--turn',(lateral*96)+'deg')
   for(const pupil of pupils)pupil.setAttribute('transform','translate('+lateral*7+' '+((y-.5)*12)+')')
   if(!over||Math.abs(target-position)>.0005)frame=requestAnimationFrame(paint)
  }
  function aim(e){
   const rect=node.getBoundingClientRect()
   x=clamp((e.clientX-rect.left)/rect.width,0,1)
   y=clamp((e.clientY-rect.top)/rect.height,0,1)
   if(node.classList.contains('reacting')&&!frame)frame=requestAnimationFrame(paint)
  }
  function update(){
   const active=(over||focused)&&!still()&&!bed.classList.contains('offscreen')&&!node.classList.contains('grab')
   if(active===node.classList.contains('reacting'))return
   node.classList.toggle('reacting',active)
   if(!active){
    cancelAnimationFrame(frame);frame=0
    if(!over)for(const pupil of pupils)pupil.removeAttribute('transform')
    return
   }
   started=last=performance.now()
   position=over?x:.08
   paint(started)
  }
  node.addEventListener('pointerenter',e=>{
   if(e.pointerType==='touch'||e.buttons)return
   over=true;aim(e);update()
  })
  node.addEventListener('pointermove',e=>{if(over&&!e.buttons)aim(e)})
  function leave(){over=false;update()}
  for(const type of ['pointerleave','pointercancel'])node.addEventListener(type,leave)
  node.addEventListener('focus',()=>{focused=node.matches(':focus-visible');update()})
  node.addEventListener('blur',()=>{focused=false;update()})
  node.addEventListener('pointerdown',()=>{focused=false;leave()})
  node.addEventListener('lostpointercapture',e=>{
   if(e.pointerType==='mouse'&&node.matches(':hover')){over=true;aim(e);update()}
  })
  return update
 }
 const reactions=pieces.filter(n=>n.querySelector('.encore')).map(wireReaction)
 function playbackChanged(){
  for(const update of reactions)update()
  syncWaves()
 }
 new IntersectionObserver(([entry])=>{
  bed.classList.toggle('offscreen',!entry.isIntersecting)
  playbackChanged()
 }).observe(bed)
 reduced.addEventListener('change',playbackChanged)
 new MutationObserver(playbackChanged).observe(document.body,{attributes:true,attributeFilter:['class']})
 syncWaves()
 // Clicks add a short flourish on top of the idle pose.
 const tricks={
  star:['translateY(-12%) rotate(12deg)','rotate(-6deg)','translateY(-4%)'],
  heart:['scale(1.2)','scale(.98)','scale(1.1)'],
  bloom:['rotate(-18deg)','rotate(22deg)','rotate(-6deg)'],
  'bubble-eyes':['translateX(-10%)','translateX(4%)','translateX(-2%)'],

 }
 const home=pieces.map(node=>[numeric(node,'x'),numeric(node,'y')])
 function place(node,x,y){
  const w=numeric(node,'w')/2,h=numeric(node,'h')/2
  node.style.setProperty('--x',clamp(x,w+23,802-w))
  node.style.setProperty('--y',clamp(y,h,232-h))
 }
 // Velocities are measured in the sticker bed's 825-unit coordinate system.
 const glides=new Map()
 function stopGlide(node){
  cancelAnimationFrame(glides.get(node))
  glides.delete(node)
 }
 function coast(node,hold,time){
  if(still())return
  const {vx,vy,last}=hold
  const speed=Math.hypot(vx,vy)
  // Let a precise drop settle in place, even after a fast drag.
  const fresh=clamp((95-(time-last))/65,0,1)
  const distance=Math.min(46,(speed-.065)*69)*fresh
  if(distance<1.5)return
  const x=numeric(node,'x'),y=numeric(node,'y')
  const start=performance.now(),duration=155+distance*2
  function step(now){
   const t=clamp((now-start)/duration,0,1)
   const travel=distance*(1-(1-t)**3)/speed
   if(!still()&&!bed.classList.contains('offscreen')){
    place(node,x+vx*travel,y+vy*travel)
    if(t<1){glides.set(node,requestAnimationFrame(step));return}
   }
   glides.delete(node)
  }
  glides.set(node,requestAnimationFrame(step))
 }
 function restore(){
  for(const node of glides.keys())stopGlide(node)
  if(!reset.hidden)cue('ready',.24,'bubble')
  if(!still())bed.classList.add('resetting')
  clearTimeout(resetTimer)
  pieces.forEach((node,i)=>{
   node.style.setProperty('--x',home[i][0])
   node.style.setProperty('--y',home[i][1])
   node.style.zIndex=''
   node.classList.remove('grab')
  })
  syncWaves()
  reset.hidden=true;front=1
  resetTimer=setTimeout(()=>bed.classList.remove('resetting'),480)
 }
 reset.onclick=restore
 for(const node of pieces){
  const trick=tricks[[...node.classList].find(key=>Object.hasOwn(tricks,key))]
  let hold=null,moved=false,bounce,landing
  if(node===brand)node.title='Noodles home · Drag to move'
  node.setAttribute('aria-description','Drag or use the arrow keys to move. Escape resets the stickers.')
  function raise(){
   bed.classList.remove('resetting')
   node.style.zIndex=++front
   reset.style.zIndex=front+1
  }
  function drag(e){
   if(hold?.id!==e.pointerId)return
   const dx=e.clientX-hold.px,dy=e.clientY-hold.py
   if(!moved&&Math.hypot(dx,dy)<4)return
   moved=true;reset.hidden=false
   const x=numeric(node,'x'),y=numeric(node,'y')
   place(node,hold.x+dx*hold.k,hold.y+dy*hold.k)
   const mx=numeric(node,'x')-x,my=numeric(node,'y')-y
   if(!mx&&!my)return
   const dt=Math.max(5,e.timeStamp-hold.last)
   const mix=1-Math.exp(-dt/26)
   hold.vx+=(mx/dt-hold.vx)*mix
   hold.vy+=(my/dt-hold.vy)*mix
   hold.last=e.timeStamp
  }
  node.addEventListener('pointerdown',e=>{
   if(e.button!==0||hold)return
   stopGlide(node)
   landing?.cancel()
   bounce?.cancel()
   // Tilting away from the grab point makes each side feel different.
   const box=node.getBoundingClientRect()
   const grip=clamp(2*(e.clientX-box.left)/box.width-1,-1,1)
   const tilt=numeric(node,'x')<412?-2.4:2.4
   node.style.setProperty('--lift-angle',(tilt-grip*3)*(node===brand ? .45 : 1)+'deg')
   bed.classList.remove('resetting')
   moved=false
   hold={id:e.pointerId,vx:0,vy:0,last:e.timeStamp,px:e.clientX,py:e.clientY,x:numeric(node,'x'),y:numeric(node,'y'),k:825/bed.getBoundingClientRect().width}
   node.setPointerCapture(e.pointerId)
   node.classList.add('grab');syncWaves()
  })
  node.addEventListener('pointermove',e=>{
   if(hold?.id!==e.pointerId)return
   drag(e)
   if(moved&&!hold.raised){hold.raised=true;raise()}
  })
  function release(e){
   if(hold?.id!==e.pointerId)return
   if(e.type==='pointerup'){
    drag(e)
    if(moved){coast(node,hold,e.timeStamp);cue('tap',.32,'bubble')}
   }
   // Capture the actual pose, even for taps released halfway through pickup.
   const style=getComputedStyle(node)
   const from={transform:style.transform,filter:style.filter}
   hold=null;node.classList.remove('grab');syncWaves()
   if(!still()&&node.animate){
    landing=node.animate([from,{}],{duration:185,easing:'cubic-bezier(.18,.89,.33,1.16)'})
   }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,release)
  node.addEventListener('keydown',e=>{
   if(e.key==='Escape'){restore();return}
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(!dir)return
   e.preventDefault();stopGlide(node);raise();reset.hidden=false
   const inc=e.shiftKey?32:10
   place(node,numeric(node,'x')+inc*dir[0],numeric(node,'y')+inc*dir[1])
  })
  node.addEventListener('click',e=>{
   if(moved&&e.detail){e.stopImmediatePropagation();e.preventDefault();return}
   if(trick&&!still()){
    cue('tap',.28,'bubble')
    bounce=node.firstElementChild.animate({transform:['none',...trick,'none']},{duration:620,easing:'ease-in-out'})
    return
   }
   if(node===brand&&!still())bounce=node.firstElementChild.animate([
    {transform:'scale(1)'},{transform:'scale(1.12,.82) rotate(-4deg)'},
    {transform:'scale(.95,1.14) rotate(5deg)'},{transform:'scale(1.04,.98)'},{transform:'scale(1)'}
   ],{duration:510,easing:'ease-in-out'})
  },true)
 }
}

const icon=id=>'<svg aria-hidden="true" class="icon"><use href="#'+id+'"/></svg>'
const button=(label,fn,cl='',i='')=>{let b=el('button',cl);b.title=label;b.setAttribute('aria-label',label);if(i)b.innerHTML=icon(i);if(!cl.includes('round'))b.append(label);b.onclick=fn;return b}
const dialog=$('#dialog'),grid=$('#grid'),q=$('#query'),body=$('#body'),pref=matchMedia('(prefers-reduced-motion: reduce)')
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('noodle1.'+k))??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem('noodle1.'+k,JSON.stringify(v))}catch{notify('Changes apply to this tab only')}}
let saved=new Set(get('saved',[])),still=pref.matches||get('still',false),tab='explore',filter='popular',current=null,timer
const offline=globalThis.BUNDLE,base=offline?'https://sample.invalid/repository/index.json':new URL(document.documentElement.dataset.catalog,location.href).href
const load=async(url,n)=>offline&&url.startsWith('https://sample.invalid/repository/')?Uint8Array.from(atob(offline[url.slice(34)]),c=>c.charCodeAt(0)):read(url,n)
const repos=new Map(),media=new Map(),visible=new Set(),targets=new WeakMap()
let community=[]
const packs=()=>[...new Map([...repos.values()].flatMap(repo=>repo.packs.map(p=>[p.ref.sha256,p]))).values(),...community]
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
async function mediaFile(e,ext){
 if(!e.original)return asset(e,ext,load)
 const types={jpg:'jpeg',svg:'svg+xml',ico:'x-icon'}
 const bytes=await checked(load,e.original,e.files[ext])
 return new Blob([bytes],{type:'image/'+(types[ext]||ext)})
}
async function cached(e,ext){
 if(media.size>=96)for(const [old,p] of media){
  if([...visible].some(img=>old.startsWith(targets.get(img)?.key+'.')))continue
  media.delete(old);p.then(url=>URL.revokeObjectURL(url),()=>{});break
 }
 const k=e.key+'.'+ext
 if(!media.has(k))media.set(k,mediaFile(e,ext).then(URL.createObjectURL.bind(URL)).catch(err=>{media.delete(k);throw err}))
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
// Pre-verified GIF periods for the three demo packs without optional loopMs.
const firstReleases=new Set(["0a44e3aa7f989cb8389f065e30596f0488268ebbe993f1c7d3e34e21052aea22", "ffe90139311fb5b323c52bce8de7b48cff733a224ac5cef5ce6c9b619360e928", "fc3af41604e13f8c02ca8f2fb470b6469cd6eaa473bce9bb668dd7e03561a319"])
// Keep the early Studio packs as development fixtures only. A different
// publisher can still use the same shortcodes or directory names.
const retiredStudio=new Set([...firstReleases,'9762015d72d10eff65341c488c6bfefd91c3ae0da8609daab21b9f92930809cb'])
const legacyLoops=new Map()
async function loopDuration(e){
 if(e.loopMs)return e.loopMs
 if(firstReleases.has(e.ref.sha256))return 1440
 if(!legacyLoops.has(e.key)){
  if(legacyLoops.size>=256)legacyLoops.delete(legacyLoops.keys().next().value)
  legacyLoops.set(e.key,asset(e,'gif',load).then(blob=>blob.arrayBuffer()).then(bytes=>gifInfo(new Uint8Array(bytes)).ms).catch(err=>{legacyLoops.delete(e.key);throw err}))
 }
 return legacyLoops.get(e.key)
}
// Reuse one verified blob URL across all instances, including animated PNG.
// Draw the default frame into the canvas when motion is disabled.
async function displayOriginal(img,e,stale){
 const url=await cached(e,e.ext)
 if(stale())return
 const poster=new Image()
 poster.src=url
 await poster.decode()
 if(stale())return
 const w=poster.naturalWidth,h=poster.naturalHeight,side=Math.min(256,Math.max(w,h))
 const scale=side/Math.max(w,h)
 img.width=img.height=side
 if(!still&&e.animated){
  img.style.background='url("'+url+'") center / contain no-repeat'
  img.dataset.media=e.ext
 }else{
  img.style.background=''
  img.getContext('2d').drawImage(poster,(side-w*scale)/2,(side-h*scale)/2,w*scale,h*scale)
  img.dataset.media='png'
 }
}
async function display(img){
 const e=targets.get(img);if(!e)return
 const stamp=img.stamp=(img.stamp||0)+1
 const stale=()=>img.stamp!==stamp||!img.isConnected
 if(document.hidden||makerDialog.open||!visible.has(img)){player.detach(img);return}
 if(e.original){
  try{await displayOriginal(img,e,stale);return}
  catch{if(stale())return}
 }
 const fullMotion=!navigator.connection?.saveData
 const order=e.original?[]:img.variant==='gif'&&!still&&e.files.gif?['gif','png']:formats(e,!still,true,fullMotion,fullMotion&&!!window.Path2D)
 if(order[0]==='png')player.detach(img)
 for(const ext of order){
  try{
   const url=await cached(e,ext)
   if(stale())return
   if(ext==='png'){
    const poster=new Image();poster.src=url;await poster.decode()
    if(stale())return
    player.detach(img)
    const ctx=img.getContext('2d');ctx.clearRect(0,0,128,128);ctx.drawImage(poster,0,0)
    img.dataset.media='png'
   }else{
    const [ms,blob]=await Promise.all([loopDuration(e),fetch(url).then(r=>r.blob())])
    if(stale())return
    await player.attach(img,e.key+'.'+ext,ext,ms,blob)
   }
   return
  }catch{if(stale())return}
 }
 player.detach(img);img.dataset.media='text'
 const ctx=img.getContext('2d');ctx.clearRect(0,0,128,128);ctx.fillStyle=getComputedStyle(img).color;ctx.fillText(':'+e.id+':',2,65,124)
}
const observer=new IntersectionObserver(entries=>{for(const {target:t,isIntersecting:v} of entries){if(!t.isConnected){forget(t);continue}if(v)visible.add(t);else visible.delete(t);display(t)}})
function picture(e,variant){const im=el('canvas');im.width=im.height=128;im.variant=variant;im.setAttribute('role','img');im.setAttribute('aria-label',e.alt);im.dataset.id=e.id;if(e.original)im.dataset.original=e.ext;if(e.tags.includes('devicon'))im.classList.add('product-logo');targets.set(im,e);observer.observe(im);return im}
function sync(){for(const im of visible)if(!im.isConnected)forget(im);else display(im)}
document.addEventListener('visibilitychange',sync)
function motion(){document.body.classList.toggle('still',still);const m=$('#motion');m.innerHTML=icon(still?'play':'pause')+(still?'Play all':'Pause all');m.setAttribute('aria-label',m.textContent);sync()}
$('#motion').onclick=()=>{still=!still;cue('toggle');put('still',still);motion();pop($('#motion .icon'))};pref.onchange=()=>{still=pref.matches;motion()}
function saveButton(e){
 const b=button('Save '+e.id,()=>{if(saved.has(e.key))saved.delete(e.key);else saved.add(e.key);put('saved',[...saved]);cue(saved.has(e.key)?'select':'tap',.32,'bubble');update();pop(b.querySelector('svg'));if(tab==='saved')render('remove');else counts()},'round fav','save')
 b.dataset.key=e.key
 function update(){for(const x of document.querySelectorAll('[data-key="'+e.key+'"]')){x.classList.toggle('selected',saved.has(e.key));x.setAttribute('aria-pressed',saved.has(e.key))}}
 b.classList.toggle('selected',saved.has(e.key));b.setAttribute('aria-pressed',saved.has(e.key));return b
}
function counts(){
 const badge=$('#count'),value=saved.size?String(saved.size):''
 if(badge.textContent!==value){badge.textContent=value;if(value)pop(badge)}
}
function downloadURL(url,name){let a=el('a');a.download=name;a.href=url;a.click();cue('success')}
async function download(e,ext,name=e.id){try{const file=name+'.'+(ext==='smooth'?'smooth.webp':ext);downloadURL(await cached(e,ext),file);notify(file+' downloaded')}catch{notify('Could not verify this file')}}
async function copy(text){try{await navigator.clipboard.writeText(text);cue('ready');notify('Copied')}catch{window.prompt('Copy this text',text)}}
// Inspect the verified export bytes. A GIF may have repeated control blocks,
// so count image descriptors and sum their actual delays.
function gifInfo(a){
 let i=0,frames=0,ms=0,transparent=true,delay=0,alpha=false
 const need=ok=>{if(!ok)throw Error('Invalid GIF structure')}
 function take(n){const start=i;i+=n;need(i<=a.length);return start}
 const u8=()=>a[take(1)], word=()=>u8()+(u8()<<8)
 const skip=()=>{for(let n=u8();n;n=u8())take(n)}
 const colors=v=>{if(v&128)take(3*(2<<(v&7)))}
 take(6);const w=word(),h=word(),packed=u8();take(2);colors(packed)
 for(;;){
  const kind=u8()
  if(kind===59)break
  if(kind===33){
   if(u8()===249){need(u8()===4);alpha=!!(u8()&1);delay=word()*10;take(1);need(u8()===0)}
   else skip()
  }else{
   need(kind===44);take(8);colors(u8());take(1);skip()
   frames++;ms+=delay;transparent=transparent&&alpha;delay=0;alpha=false
  }
 }
 need(frames>0)
 return {w,h,frames,transparent,ms,fps:ms?Math.round(frames*10000/ms)/10:0}
}
function slackName(e){return e.original||e.source?e.id:'noodle'+e.id.replace(/[-_]/g,'')}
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
const animated=e=>e.original?!!e.animated:!!e.files.gif
async function galleryExport(e,slack){
 const motion=animated(e),ext=motion?'gif':'png'
 if(slack&&!e.original)return mediaFile(e,ext)
 // The bundled artwork already has verified Core-sized posters and WebPs.
 if(!slack&&!e.original&&(!motion||e.files.smooth)&&repos.get(base)?.packs.some(p=>p.ref===e.ref)){
  const files=[['manifest.json',new TextEncoder().encode(JSON.stringify({version:1,name:e.id,alt:e.alt})+'\n')]]
  for(const [file,kind] of [['static.png','png'],['animated.webp','smooth']]){
   if(kind==='smooth'&&!motion)continue
   files.push([file,new Uint8Array(await (await mediaFile(e,kind)).arrayBuffer())])
  }
  return zip(files).slice(0,undefined,'application/octet-stream')
 }
 const blob=await (await fetch(await cached(e,e.ext||ext))).blob()
 // Preserve the source for Slack when it already fits the gallery export budget.
 if(slack&&e.ext===ext&&blob.size<128000){
  if(!motion)return blob
  const gif=gifInfo(new Uint8Array(await blob.arrayBuffer()))
  if(gif.frames<=50&&gif.ms<=5000)return blob
 }
 const encode=await galleryEncoder()
 const result=await encode(blob,e.id,e.alt,motion,slack)
 return slack?result:result.archive
}
async function downloadNoodle(e,b,slack=false){
 if(b.disabled)return
 b.disabled=true
 const label=b.lastChild,old=label?.textContent
 if(label?.nodeType===3)label.textContent='Preparing…'
 try{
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
  $('#other').append(button('Original '+e.ext.toUpperCase()+' · '+kb+' KB',()=>download(e,e.ext),'outline','down'))
  $('#info').append(button(p.name,()=>{dialog.close();go('explore',p)}),el('span','','Community · artist and license unknown'))
  $('#ref').append(button('Slack instructions',slackHelp))
  sync()
  return
 }
 $('#info').append(button(p.name,()=>{dialog.close();go('explore',p)}),el('span','',p.author+' · '+p.license))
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
 // Only expose outbound links for the curated repository, never arbitrary pack metadata.
 if(repos.get(base)?.packs.includes(p)){
  const upstream=(label,url)=>{
   const link=el('a','',label+' ↗')
   link.href=url;link.target='_blank';link.rel='noopener noreferrer'
   $('#info').append(link)
  }
  const url=e.source?.url
  if(/^https:\/\/(?:raw\.githubusercontent\.com|media\.githubusercontent\.com|cdn\.discordapp\.com|fonts\.gstatic\.com)\//.test(url))upstream('Source file',url)
  if(e.id==='partyparrot')upstream('Pixel rainbow GIF','https://raw.githubusercontent.com/jmhobbs/cultofthepartyparrot.com/9dd863d2a8862c125e2b982a83e6a6913a5fc649/parrots/parrot.gif')
 }
 const kb=x=>Math.ceil(e.files[x].bytes/1000)+' KB'
 const web=e.files.smooth?'smooth':'webp'
 for(let x of ['svg',web,e.files.gif?'png':''])if(e.files[x]){
  const label=x==='svg'?'SVG':x==='png'?'PNG':'WebP'
  $('#other').append(button(label+' · '+kb(x),()=>download(e,x),'outline'))
 }
 $('#ref').append(button('Copy emoji reference',()=>copy(JSON.stringify(reference(e))),'','link'),button('Slack instructions',slackHelp))
 sync()
}
function tile(e,p){
 const card=el('article','tile'),face=el('button','face')
 
 face.append(picture(e),el('span','short',':'+e.id+':'));face.onclick=()=>detail(e,p)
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
for(const id of ['explore','saved','packs','brand'])$('#'+id).onclick=()=>{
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
// A short editorial shelf. Pin the source as well as the name so connecting
// another repo cannot replace a pick with a different image of the same name.
const popularKeys=[
 'Random/typingcat.gif','Party Parrot/partyparrot.gif','Random/alert.gif','noto/1/eyes',
 'community/1/jammies-dog','Blob Cats/meow_party.gif','Random/mic-drop.gif','Random/dumpster-fire.gif',
 'Hangouts Blob/blob_smiley.png','Random/bananadance.gif','Random/loading.gif','Random/done.jpg',
 'Random/roadrunner_head.png','Random/mild-panic-intensifies.gif','Random/side-eye.gif','Random/keanu-thanks.gif',
 'Random/thankyou.gif','Meme/excuseme.gif','Random/shaking-fist-dark-mode.gif','Hangouts Blob/party_blob.gif',
 'Random/this-is-fine-fire.gif','Random/roll-safe.png','Random/100.gif','Blob Cats/meow_bongo.png',
 'Random/plus1.png','Meme/troll.png','Random/catjam.gif','Random/facepalm.gif',
 'Random/conceit.png','Random/spiderman.gif','Random/mindblown.gif','Hangouts Blob/blob-yes.png',
 'Random/candycane.png','Meme/stonks.png','Random/clapping.gif','Random/nyancat.gif',
 'Random/meow_attention.png','Random/99.png','Random/popcorn.gif','Meme/doge.png'
]
let popular=[]
function popularCards(builtin,groups){
 if(!groups.length)return []
 const wanted=new Set(popularKeys),found=new Map()
 for(const p of [...builtin,...groups])for(const e of p.emoji){
  const key=p.external?e.key.slice('community:'.length):p.ref.path.replace(/pack\.json$/,e.id)
  if(wanted.has(key))found.set(key,[e,p])
 }
 return popularKeys.map(key=>found.get(key)).filter(Boolean)
}
// Start with familiar shortcodes. Interleave the rest so paging never means
// scrolling through one entire pack before seeing another collection.
const highlights=[
 'jammies-dog','meow-party','goat','postman','eyes','taco','party-blob','facepalm','openapi','rocket','clapping',
 'teams-eyes','100','claude','meow_attention','joystick','sushi','sloth','mind-blown','confetti','point-up',
 'blob_smiley','bug','clinking-beer-mugs','shark','typing','react','crystal-ball','fingerheart',
 't-rex','figma','raccoon','high-voltage','partyparrot','stonks','blob-yes','check-green',
 'victory-hand','alien-monster','octagonal-sign','duck','tada','otter','game-die',
 'python','laptop','burger','rock-on','tw-trophy','cool','beer-mug','pinching-hand','rust','doughnut'
]
function mixExplore(cards){
 const builtin=new Set(repos.get(base)?.packs)
 const rank=new Map(highlights.map((id,i)=>[id,i]))
 const order=new Map(),next=new Map()
 for(const [e,p] of cards){
  if(e.featured)order.set(e,e.rank)
  else if(builtin.has(p)&&rank.has(e.id)){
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
 grid.replaceChildren();grid.classList.toggle('packs',tab==='packs');counts()
 selectTab()
 // Search from Popular spans all sources. Clearing it returns to the shelf.
 const showPopular=tab==='explore'&&!current&&(popular.length>0||loadingBase&&!offline)
 const activeFilter=filter==='popular'&&(!showPopular||q.value.trim())?'':filter
 grid.classList.toggle('popular',activeFilter==='popular')
 const mode=current?'pack':tab==='packs'?'folders':showPopular?'explore':'moods'
 const reuse=filters.dataset.mode===mode&&!current&&tab!=='packs'
 filters.dataset.mode=mode
 if(!reuse)filters.replaceChildren()
 if(current)filters.append(button('All emoji',()=>go('explore'),'pill'),el('strong','',current.name),...(current.external?[]:[button('Get pack',()=>bundle(current),'pill','down')]))
 else if(tab==='packs')filters.append(el('strong','',(packs().length-community.length)+' packs'+(community.length?' · '+community.length+' community folders':'')),button('Host a pack',hosting,'pill','plus'))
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
 if(!packs().length&&(loadingBase||baseFailure)){
  const state=el('div','empty')
  state.setAttribute('role','status')
  if(loadingBase)state.append(el('p','','Loading emoji…'))
  else state.append(el('h2','','Couldn’t load the emoji library'),el('p','','Check that the repository is online.'),button('Try again',loadBase,'outline'))
  grid.append(state)
  return
 }
 if(activeFilter==='popular'){
  for(const [entry,pack] of popular)grid.append(tile(entry,pack))
  const all=button('Explore all emoji',()=>go('explore'),'outline')
  all.style.gridColumn='1 / -1'
  grid.append(all)
  return
 }
 const shortcode=q.value.toLowerCase().trim().replace(/:/g,'')
 const exact=shortcode.replace(/[_ -]/g,'')
 const words=q.value.toLowerCase().replace(/[:_-]/g,' ').trim().split(/\s+/).map(w=>synonyms[w]||w)
 const cards=[]
 for(const p of current?[current]:packs()){
  let entries=p.emoji.filter(e=>{
   if(tab==='saved'&&!saved.has(e.key))return false
   if(activeFilter&&(activeFilter==='animated'?!(e.original?e.animated:e.files.gif):!e.tags.includes(activeFilter)))return false
   if(!shortcode)return true
   const terms=e.terms??=[e.id.replace(/[-_]/g,' '),e.alt,p.name,slackName(e),...e.tags].join(' ').toLowerCase()
   return (words.every(w=>terms.includes(w))||!!exact&&[e.id,...e.tags].some(k=>k.replace(/[-_ ]/g,'')===exact))
  })
  if(!entries.length)continue
  if(tab==='packs'){
   const card=el('button','pack'),thumbs=el('span');thumbs.append(...p.emoji.slice(0,4).map(picture))
   card.append(thumbs,el('strong','',p.name),el('small','',p.emoji.length+' emoji · '+p.author));card.onclick=()=>go('explore',p);grid.append(card)
  }else for(const e of entries)cards.push([e,p])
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
 <p>Teams can also publish packs on their own servers. This gallery shows how an app can browse them.</p>
 <div id="buttons" class="row"></div></div>`)
 $('#starter').onclick=()=>downloadURL('Noodles-Starter.zip' /* offline */,'Noodles-Starter.zip')
 $('#buttons').append(button('Host a pack',hosting,'outline'),button('Add repo',manage,'outline','plus'))
 sync()
}
function hosting(){
 show('<div class="inner"><h2 id="title">Host your own pack</h2><p>Choose a collection under Packs and select Get pack. Unzip the download. Keep the credits and license with the files and check redistribution rights.</p><p>Serve the folder on a static HTTPS host. Allow cross-origin reads for public files. Share the index.json URL so other apps can discover your pack.</p><div id="buttons" class="row"></div></div>')
 $('#buttons').append(button('Browse packs',()=>{dialog.close();go('packs')},'solid'),button('Add repo',manage,'outline','plus'));sync()
}
function slackHelp(){
 show('<div class="inner"><h2 id="title">Use one in Slack</h2><p>Download the GIF or PNG for Slack. On Slack desktop, open the emoji picker, select Add Emoji and upload the image. Enter the filename without the extension or colons, then save. If the name is taken, choose another. Workspace permissions apply.</p></div>')
 sync()
}
$('#host').onclick=hosting
$('#about').onclick=help
async function connect(input){
 const c=await catalog(input,load),loaded=[]
 if(c.url===base)c.packs=c.packs.filter(p=>!retiredStudio.has(p.sha256))
 for(let i=0;i<c.packs.length;i+=4)loaded.push(...await Promise.all(c.packs.slice(i,i+4).map(p=>openPack(p,load))))
 repos.set(c.url,{name:c.name,packs:loaded});return loaded
}
function persist(){put('repos',[...repos.keys()].filter(x=>x!==base))}
function manage(){
 show('<div class="inner"><h2 id="title">Your repositories</h2><p>Add a public Noodle Packs catalog. This browser will contact the host for metadata and images on each visit. Only add sources you trust.</p><form><label for="address">Repository URL</label><input type="url" required id="address" placeholder="https://example.org/emoji/index.json"><button class="solid full">Connect repository</button><p class="error" role="status"></p></form><div id="list"></div><button id="guide" class="outline full">How to host your own</button></div>')
 for(const [url,r] of repos){
  const item=el('div','repo row'),info=el('div');info.append(el('strong','',r.name),el('small','',url===base?'Built in · '+r.packs.length+' packs':url));item.append(info)
  if(url!==base)item.append(button('Remove',()=>{repos.delete(url);persist();go('explore');manage()},'outline'))
  $('#list').append(item)
 }
 $('#guide').onclick=hosting
 $('form').onsubmit=async ev=>{
  ev.preventDefault()
  const form=ev.currentTarget,b=form.querySelector('button');b.disabled=true;b.textContent='Checking…'
  try{const url=locationOf($('#address').value);if(url===base)throw Error('Already included');const added=await connect(url);persist();cue('success');go('explore',added.length===1?added[0]:null);if(form.isConnected)dialog.close();notify('Repository connected')}
  catch(err){cue('error');form.querySelector('p').textContent=err.message+'. Check the URL and cross-origin settings.'}
  finally{b.disabled=false;b.textContent='Connect repository'}
 }
 sync()
}
$('#add').onclick=manage
// ZIP store mode, no compression dependencies. Inputs are validated ASCII paths.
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
 return Promise.all(Object.entries(p.notices||{}).map(async ([name,rec])=>[name,await checked(load,new URL(name,p.ref.url).href,rec)]))
}
async function bundle(p){
 try{
  notify('Preparing verified files…')
  const {path,bytes,sha256}=p.ref,folder=path.slice(0,-9),index={version:1,name:p.name,packs:[{path,bytes,sha256}]}
  const files=[['index.json',new TextEncoder().encode(JSON.stringify(index))],[path,p.data]]
  if(repos.get(base)?.packs.includes(p) && p.author==='Noodles Studio' && p.license==='MIT')files.push(['LICENSE.txt',await load(new URL('LICENSE.txt',base).href,4096)])
  for(const [name,data] of await notices(p))files.push([folder+name,data])
  for(const e of p.emoji)for(const x of ['png','gif','webp','smooth','svg'])if(e.files[x]){
   const data=await asset(e,x,load);files.push([folder+e.id+'.'+(x==='smooth'?'smooth.webp':x),new Uint8Array(await data.arrayBuffer())])
  }
  const url=URL.createObjectURL(zip(files));downloadURL(url,path.split('/')[0]+'.zip');setTimeout(()=>URL.revokeObjectURL(url),20000);notify('Pack downloaded')
 }catch(err){notify('Pack unavailable. '+err.message)}
}
// These two releases were withdrawn. Migrate only this device's saved IDs,
// never a message reference or a favorite from a different publisher.
function migrateStudioFavorites(packs){
 const previous=new Map([
  ['0fd7afc45ff31691b656093803d7b3e9dfb0e6f3243b9408111c72206aab4bd8','reactions/2/pack.json'],
  ['42a826db8344f4ea554527251618f35ced526c348153825162049bbba08a32e2','quick-replies/2/pack.json'],
 ])
 for(const key of [...saved]){
  const [hash,id]=key.split('#')
  if(retiredStudio.has(hash)){saved.delete(key);continue}
  if(!previous.has(hash))continue
  const pack=packs.find(p=>p.ref.path===previous.get(hash))
  if(!pack)continue
  const entry=pack.emoji.find(e=>e.id===id)
  saved.delete(key)
  if(entry)saved.add(entry.key)
 }
 put('saved',[...saved])
}
async function loadBase(){
 loadingBase=true
 render()
 try{
  const external=offline?[]:import('./community-emoji.js').then(m=>m.communityGroups(checked,load)).catch(err=>{
   console.warn('Community emoji unavailable',err)
   return []
  })
  const [builtin,groups]=await Promise.all([connect(base),external])
  community=groups
  popular=popularCards(builtin,groups)
  migrateStudioFavorites(builtin)
  baseFailure=false
 }catch(err){
  baseFailure=true
  console.warn('Noodles catalog unavailable',err)
 }finally{
  loadingBase=false
  render()
 }
}
motion()
await loadBase()
for(const url of get('repos',[])){try{await connect(url);render()}catch{$('#message').textContent='Repository unavailable. '+url;repos.set(url,{name:'Unavailable',packs:[]})}}
