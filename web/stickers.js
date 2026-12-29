// The hero stickers and wordmark. The homepage and the gallery share this file.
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
}
// Wordmark start
for(const brand of document.querySelectorAll('#brand,.extension')){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const canMove=()=>!reduced.matches&&!document.body.classList.contains('still')
 const width=brand.querySelector('.noodle-mark').viewBox.baseVal.width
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
  target=Math.max(-130,Math.min(130,width*((e.clientX-rect.left)/rect.width-.5)))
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
 const $=s=>document.querySelector(s),cue=(...args)=>window.noodleCue?.(...args)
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
