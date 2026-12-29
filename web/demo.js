// Small first-party demos share the gallery's clock and Core reader. The
// standalone Maker supplies embedded archive bytes instead of fetching URLs.
export function demoPlayback(player,load,inspect,reduced){
 const cache=new Map(),nearby=new Set(),turns=new WeakMap()
 function get(key){
  if(!cache.has(key))cache.set(key,(async()=>{
   const item=inspect(await load(key))
   if(item.name!==key.split('/').pop())throw Error('Unexpected demo name')
   const poster=new Image()
   const url=URL.createObjectURL(new Blob([item.still],{type:'image/png'}))
   try{poster.src=url;await poster.decode()}finally{URL.revokeObjectURL(url)}
   return {...item,poster,webp:item.animation&&new Blob([item.animation],{type:'image/webp'})}
  })().catch(err=>{cache.delete(key);throw err}))
  return cache.get(key)
 }
 async function refresh(canvas){
  const turn=(turns.get(canvas)||0)+1
  turns.set(canvas,turn)
  player.detach(canvas)
  if(!nearby.has(canvas)||document.hidden)return
  const key=canvas.dataset.noodle
  try{
   const item=await get(key)
   if(turns.get(canvas)!==turn)return
   if(canvas.getAttribute('role')==='img'&&!canvas.dataset.format)canvas.setAttribute('aria-label',item.alt)
   if(canvas.dataset.still==='true'||(canvas.dataset.still===undefined&&reduced.matches)||!item.webp){
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(item.poster,0,0,canvas.width,canvas.height)
    canvas.dataset.media='png'
    return
   }
   // Only the explicit GIF comparison uses a verified built-in fallback.
   const gif=canvas.dataset.format==='gif'
   const blob=gif?new Blob([item.entries.get('fallback.gif')],{type:'image/gif'}):item.webp
   const type=gif?'gif':'webp'
   await player.attach(canvas,key+'.'+type,type,null,blob)
  }catch(err){
   if(turns.get(canvas)===turn)console.warn('Cannot display '+key,err)
  }
 }
 function setVisible(canvas,on){
  if(on)nearby.add(canvas)
  else nearby.delete(canvas)
  refresh(canvas)
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)setVisible(entry.target,entry.isIntersecting)
 },{rootMargin:'320px'})
 document.querySelectorAll('canvas[data-noodle]').forEach(c=>observer.observe(c))
 const update=()=>nearby.forEach(refresh)
 document.addEventListener('visibilitychange',update)
 reduced.addEventListener('change',update)
 return {get,refresh,setVisible}
}
