// Noodles playback. Only pass verified media from the library reader.
// One clock sample for the whole scene, independent of element lifetimes.
export function phaseAt(timeMs,loopMs){
 return ((timeMs%loopMs)+loopMs)%loopMs/loopMs
}
const requireFrame=condition=>{if(!condition)throw Error('Unsupported frame')}
const makeSurface=(w=128,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const le32=n=>[n&255,n>>8&255,n>>16&255,n>>>24]
const ascii=s=>Array.from(s,c=>c.charCodeAt(0))
// The Maker can resize bounded source animations. Library and Core playback stay strict.
export function parseWebp(a,source=false){
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),parts=[]
 const u24=i=>v.getUint16(i,true)+65536*v.getUint8(i+2)
 requireFrame(a.length>=44&&v.getUint32(0)===0x52494646&&v.getUint32(4,true)===a.length-8&&
  v.getUint32(8)===0x57454250&&v.getUint32(12)===0x56503858&&v.getUint32(16,true)===10&&(a[20]&2))
 const width=u24(24)+1,height=u24(27)+1
 requireFrame(source?width<=8192&&height<=8192&&width*height<=16777216:width===height&&width<=256)
 let repeats=null,duration=0,pixels=0,shortest=Infinity
 for(let i=30;i<a.length;){
  requireFrame(i+8<=a.length)
  const tag=v.getUint32(i),size=v.getUint32(i+4,true),start=i+8,end=start+size
  requireFrame(end+(size&1)<=a.length&&tag!==0x56503858)
  if(tag===0x414e494d){
   requireFrame(repeats===null&&size===6)
   repeats=v.getUint16(start+4,true)
   requireFrame(source||repeats===0)
  }else if(tag===0x414e4d46){
   requireFrame(repeats!==null&&size>=24&&parts.length<(source?600:120))
   const x=u24(start)*2,y=u24(start+3)*2,w=u24(start+6)+1,h=u24(start+9)+1,ms=u24(start+12),flags=a[start+15]
   pixels+=w*h
   requireFrame(x+w<=width&&y+h<=height&&pixels<=145000000&&(source||ms>=16))
   // Verify nested image bounds before handing the frame to the browser decoder.
   let image=false
   for(let pos=start+16;pos<end;){
    requireFrame(pos+8<=end)
    const kind=v.getUint32(pos),len=v.getUint32(pos+4,true),data=pos+8
    requireFrame(data+len+(len&1)<=end)
    if(kind===0x56503820){
     requireFrame(!image&&len>=10&&(v.getUint16(data+6,true)&16383)===w&&(v.getUint16(data+8,true)&16383)===h)
     image=true
    }else if(kind===0x5650384c){
     requireFrame(!image&&len>=5&&a[data]===47)
     const dims=v.getUint32(data+1,true)
     requireFrame((dims&16383)+1===w&&((dims>>>14)&16383)+1===h)
     image=true
    }
    pos=data+len+(len&1)
   }
   requireFrame(image)
   const payload=a.subarray(start+16,end)
   const ext=[...ascii('VP8X'),...le32(10),16,0,0,0,...le32(w-1).slice(0,3),...le32(h-1).slice(0,3)]
   const hdr=new Uint8Array([...ascii('RIFF'),...le32(4+ext.length+payload.length),...ascii('WEBP'),...ext])
   const blob=new Blob([hdr,payload],{type:'image/webp'})
   parts.push({blob,x,y,w,h,ms:ms||100,replace:flags&2,dispose:flags&1?2:0})
   shortest=Math.min(shortest,ms)
   duration+=ms||100
  }
  i=end+(size&1)
 }
 requireFrame(parts.length>=2&&(source||duration>=80&&duration<=5000))
 return {width,height,parts,duration,repeats,shortest}
}
function webpParts(a){return parseWebp(a).parts}
function gifParts(a){
 const frames=[],word=i=>a[i]+256*a[i+1],palette=b=>b&128?6<<(b&7):0
 const first=13+palette(a[10])
 let i=first,ms=0,dispose=0,gce=new Uint8Array()
 function blocks(){while(i<a.length&&a[i])i+=1+a[i];requireFrame(i<a.length);i++}
 while(i<a.length){
  const tag=a[i++]
  if(tag===59)break
  if(tag===33){
   if(a[i++]===249){
    requireFrame(a[i]===4&&a[i+5]===0)
    ms=word(i+2)*10;dispose=(a[i+1]>>2)&7
    gce=a.slice(i-2,i+6);gce[3]&=1
   }
   blocks();continue
  }
  requireFrame(tag===44&&frames.length<50&&ms>=40)
  const x=word(i),y=word(i+2),w=word(i+4),h=word(i+6),start=i-1
  requireFrame(w&&h&&x+w<=128&&y+h<=128&&dispose<=3)
  i+=10+palette(a[i+8]);blocks()
  const header=a.slice(0,first),part=a.slice(start,i)
  header.set([w,0,h,0],6);part.fill(0,1,5)
  frames.push({x,y,w,h,ms,dispose,blob:new Blob([header,gce,part,new Uint8Array([59])],{type:'image/gif'})})
  ms=0
 }
 return frames
}
async function bitmap(blob){
 if(globalThis.createImageBitmap)try{return await createImageBitmap(blob)}catch{}
 const image=new Image(),url=URL.createObjectURL(blob)
 try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
}
async function rasterPlayer(data,type,signal){
 const {parts,width:side}=type==='gif'?{parts:gifParts(data),width:128}:parseWebp(data)
 let ms=0
 for(const p of parts){ms+=p.ms;p.end=ms}
 requireFrame(parts.length>=2&&ms<=5000)
 const sheet=makeSurface(side*8,side*Math.ceil(parts.length/8)),ctx=sheet.getContext('2d')
 const c=makeSurface(side).getContext('2d')
 // Bound concurrent decodes. Compose each delta once, retaining one atlas per visible rendition.
 for(let i=0;i<parts.length;i+=6){
  signal.throwIfAborted()
  const images=await Promise.all(parts.slice(i,i+6).map(p=>bitmap(p.blob)))
  for(const [j,image] of images.entries()){
   const n=i+j,{x,y,w,h,dispose,replace}=parts[n]
   requireFrame(image.width===w&&image.height===h)
   const old=dispose===3?c.getImageData(x,y,w,h):null
   if(replace)c.clearRect(x,y,w,h)
   c.drawImage(image,x,y);image.close?.()
   ctx.drawImage(c.canvas,n%8*side,Math.floor(n/8)*side)
   if(dispose===2)c.clearRect(x,y,w,h)
   if(old)c.putImageData(old,x,y)
  }
 }
 return {side,duration:ms,frame:t=>parts.findIndex(p=>p.end/ms>t),draw:(g,n)=>g.drawImage(sheet,n%8*side,Math.floor(n/8)*side,side,side,0,0,g.canvas.width,g.canvas.height),close(){sheet.width=0}}
}
// Interpret the verified vector profile as drawing commands. No source markup is attached to the page.
function vectorPlayer(text){
 const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement
 requireFrame(root.localName==='svg')
 const numbers=s=>s.trim().split(/[, ]+/).map(Number)
 function track(node){
  const raw=node.getAttribute('values').split(';'),path=node.getAttribute('attributeName')==='d'
  const re=/[-+]?(?:\d+\.?\d*|\.\d+)/g
  const rows=raw.map(v=>path?v.match(re).map(Number):numbers(v))
  requireFrame(rows.every(r=>r.length===rows[0].length&&r.every(Number.isFinite)))
  const skeleton=raw[0].replace(re,'#')
  if(path)requireFrame(raw.every(s=>s.replace(re,'#')===skeleton))
  return t=>{
   const z=t*(rows.length-1),i=Math.floor(z),u=z-i
   const r=rows[i].map((v,k)=>v+(rows[i+1][k]-v)*u)
   let j=0
   return path?skeleton.replace(/#/g,()=>r[j++]):r
  }
 }
 function compile(node){
  const a=k=>node.getAttribute(k),tag=node.localName
  const children=[],tracks={}
  for(const n of node.children){
   if(n.localName.startsWith('animate'))tracks[n.getAttribute('attributeName')]=[n.getAttribute('type'),track(n)]
   else children.push(compile(n))
  }
  if(tag==='g'||tag==='svg'){
   const fixed=a('transform')?.match(/^(\w+)\((.*)\)$/)
   const [type,values]=tracks.transform||[fixed?.[1],()=>numbers(fixed[2])]
   return (c,t)=>{
    c.save()
    if(type){
     const [x,y,z]=values(t)
     if(type==='translate')c.translate(x,y??0)
     if(type==='scale')c.scale(x,y??x)
     if(type==='rotate'){c.translate(y||0,z||0);c.rotate(x*Math.PI/180);c.translate(-y||0,-z||0)}
    }
    for(const draw of children)draw(c,t)
    c.restore()
   }
  }
  const fill=a('fill')||'#000',stroke=a('stroke'),width=Number(a('stroke-width')||1)
  const fixed=tag==='path'&&!tracks.d?new Path2D(a('d')):null
  return (c,t)=>{
   const path=fixed||(tag==='path'?new Path2D(tracks.d[1](t)):new Path2D())
   if(tag==='ellipse'){
    const vals=['cx','cy','rx','ry'].map(k=>tracks[k]?tracks[k][1](t)[0]:Number(a(k)))
    path.ellipse(...vals,0,0,2*Math.PI)
   }
   if(fill!=='none'){c.fillStyle=fill;c.fill(path)}
   if(width&&stroke&&stroke!=='none'){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
  }
 }
 const draw=compile(root)
 return {frame:t=>t,draw(c,t){c.lineCap=root.getAttribute('stroke-linecap')||'butt';c.lineJoin=root.getAttribute('stroke-linejoin')||'miter';draw(c,t)}}
}
export function createPlayer(clock){
 const groups=new Map(),bindings=new WeakMap()
 let pending=0
 function paint(timestamp){
  pending=0
  if(document.hidden)return
  // Use the display timestamp so main-thread scheduling jitter cannot change the phase.
  const now=clock?clock():performance.timeOrigin+timestamp
  let active=false
  for(const g of groups.values()){
   if(!g.source)continue
   active=true
   const frame=g.source.frame(phaseAt(now,g.ms))
   if(frame!==g.last){
    g.ctx.clearRect(0,0,g.ctx.canvas.width,g.ctx.canvas.height);g.source.draw(g.ctx,frame);g.last=frame
   }
   for(const target of g.targets)if(target.last!==frame){
    const ctx=target.getContext('2d');ctx.clearRect(0,0,target.width,target.height);ctx.drawImage(g.ctx.canvas,0,0,target.width,target.height)
    target.last=frame;target.dataset.media=g.type
   }
  }
  if(active)pending=requestAnimationFrame(paint)
 }
 function detach(target){
  const g=bindings.get(target)
  if(!g)return
  bindings.delete(target);g.targets.delete(target);target.last=null
  if(!g.targets.size){g.controller.abort();g.source?.close?.();groups.delete(g.key)}
 }
 async function attach(target,key,type,ms,blob){
  if(bindings.get(target)?.key===key)return bindings.get(target).ready
  detach(target)
  let g=groups.get(key)
  if(!g){
   const controller=new AbortController()
   g={key,type,ms,controller,targets:new Set(),ctx:makeSurface().getContext('2d')}
   groups.set(key,g)
   g.ready=(async()=>{
    const source=type==='svg'?vectorPlayer(await blob.text()):await rasterPlayer(new Uint8Array(await blob.arrayBuffer()),type,controller.signal)
    if(controller.signal.aborted){source.close?.();return}
    if(source.side)g.ctx.canvas.width=g.ctx.canvas.height=source.side
    g.ms??=source.duration
    g.source=source
   })()
  }
  bindings.set(target,g);g.targets.add(target)
  try{await g.ready;if(!pending)pending=requestAnimationFrame(paint)}
  catch(err){if(bindings.get(target)===g)detach(target);throw err}
 }
 return {attach,detach}
}
