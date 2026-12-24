const $=selector=>document.querySelector(selector)
const ensure=(ok,message='The image data is incomplete or invalid.')=>{if(!ok)throw Error(message)}
const utf8=new TextEncoder(),decodeText=a=>new TextDecoder('utf-8',{fatal:true}).decode(a)
const bytesLabel=n=>n<1000?n+' B':(n/1000).toFixed(1)+' KB'
const canvas=(w=128,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const canvasBlob=surface=>new Promise((resolve,reject)=>surface.toBlob(b=>b?resolve(b):reject(Error('Could not make the poster.')),'image/png'))
const bytesOf=async blob=>new Uint8Array(await blob.arrayBuffer())
const imageFrom=async blob=>{
 const url=URL.createObjectURL(blob),image=new Image()
 try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
}
function fitted(ctx,img,w,h){
 const side=ctx.canvas.width,ratio=side/Math.max(w,h)
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 ctx.clearRect(0,0,side,side)
 ctx.drawImage(img,(side-w*ratio)/2,(side-h*ratio)/2,w*ratio,h*ratio)
 return ctx.getImageData(0,0,side,side).data
}
// Inspect the raster header without copying a large photo into JS memory.
async function stillType(file,header){
 const a=header,v=new DataView(a.buffer,a.byteOffset,a.byteLength)
 if(a.length>=24&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a){
  // The animation control chunk precedes the first image in an APNG.
  for(let i=8,count=0;i+12<=file.size;){
   ensure(++count<=4096,'Too many PNG metadata chunks.')
   const chunk=i+8<=a.length?v:new DataView(await file.slice(i,i+8).arrayBuffer())
   const pos=chunk===v?i:0,tag=chunk.getUint32(pos+4)
   i+=chunk.getUint32(pos)+12
   ensure(tag!==0x6163544c,'For motion, choose GIF, WebP or animated SVG. Animated PNG is unsupported.')
   if(tag===0x49444154)return 'image/png'
  }
  throw Error('Missing PNG image data.')
 }
 if(a[0]===255&&a[1]===216&&a[2]===255)return 'image/jpeg'
 if(a.length>=21&&v.getUint32(0)===0x52494646&&v.getUint32(8)===0x57454250){
  if(v.getUint32(12)!==0x56503858||!(a[20]&2))return 'image/webp'
 }
}
async function stillInput(bytes,type){
 const img=await imageFrom(new Blob([bytes],{type}))
 const w=img.naturalWidth,h=img.naturalHeight
 ensure(w&&h,'Could not read this image’s dimensions.')
 const side=Math.min(maxSide,Math.max(w,h))
 const rgba=fitted(canvas(side).getContext('2d'),img,w,h)
 return {side,frames:[{rgba}]}
}
function readGIF(a,gallery=false){
 const word=i=>a[i]+256*a[i+1],table=b=>b&128?6<<(b&7):0
 ensure(/^GIF8[79]a$/.test(decodeText(a.slice(0,6))))
 const width=word(6),height=word(8)
 ensure(width&&height&&width<=8192&&height<=8192&&width*height<=16777216,'Please choose a GIF up to 16 megapixels and 8192 px per side.')
 const first=13+table(a[10]),parts=[]
 let i=first,gce=null,loop=false,pixels=0
 function blocks(){
  while(i<a.length&&a[i])i+=1+a[i]
  ensure(i<a.length);i++
 }
 while(i<a.length){
  const marker=a[i++]
  if(marker===59)break
  if(marker===33){
   const tag=a[i++]
   if(tag===249){
    ensure(a[i]===4&&a[i+5]===0);gce=a.slice(i-2,i+6)
   }else if(tag===255&&a[i]===11&&String.fromCharCode(...a.subarray(i+1,i+12))==='NETSCAPE2.0'){
    loop=word(i+14)===0
   }
   blocks();continue
  }
  ensure(marker===44)
  const x=word(i),y=word(i+2),w=word(i+4),h=word(i+6),start=i-1
  ensure(w>0&&h>0&&(x+w<=width&&y+h<=height||gallery&&w<=512&&h<=512))
  pixels+=w*h
  ensure(parts.length<600&&pixels<145000000,'That GIF has too many frames or pixels. Try a shorter or smaller loop.')
  const delay=gce?(gce[4]+256*gce[5])*10:0,dispose=gce?(gce[3]>>2)&7:0
  ensure(dispose<4||gallery)
  i+=10+table(a[i+8]);blocks()
  const header=a.slice(0,first),body=a.slice(start,i)
  header.set([w&255,w>>8,h&255,h>>8],6);body.fill(0,1,5)
  if(gce)gce[3]&=1
  const blob=new Blob([header,gce||new Uint8Array(),body,new Uint8Array([59])],{type:'image/gif'})
  parts.push({x,y,w,h,ms:gallery&&delay<16?100:delay||100,delay,dispose:dispose<4?dispose:0,blob});gce=null
 }
 ensure(parts.length>0,'Could not read the GIF.')
 const duration=parts.reduce((n,f)=>n+f.ms,0)
 const pass=parts.length>=2&&loop&&width===128&&height===128&&a.length<128000&&parts.length<=50&&parts.every(f=>f.delay>=40)&&duration<=5000
 return {width,height,parts,duration,pass,loop}
}
async function gifInput(bytes,progress){
 const input=readGIF(bytes)
 const {width,height,parts,duration}=input
 const compatible=width===height&&width<=maxSide&&input.loop&&bytes.length<slackBytes&&
  parts.length>=2&&parts.length<=50&&parts.every(f=>f.delay>=20)&&duration>=80&&duration<=5000
 return {...await sampleRaster(input,progress),existing:compatible?bytes:null}
}
async function webpInput(bytes,progress){
 let input
 try{input=parseWebp(bytes,true)}
 catch{throw Error('Choose an animated WebP with 2–600 frames, up to 16 megapixels and 8192 px per side.')}
 const {width,height,parts,duration,repeats,shortest}=input
 const keep=width===height&&width<=maxSide&&repeats===0&&parts.length<=120&&
  shortest>=16&&duration>=80&&duration<=5000&&bytes.length<=maxWebpBytes
 return {...await sampleRaster(input,progress),preserve:keep?bytes:null}
}
async function sampleRaster({width,height,parts,duration},progress){
 const c=canvas(width,height).getContext('2d',{willReadFrequently:true})
 const side=Math.min(maxSide,Math.max(width,height))
 const out=canvas(side).getContext('2d',{willReadFrequently:true}),frames=[]
 let end=0
 for(let j=0;j<parts.length;j++){
  const {x,y,w,h,ms,dispose,blob}=parts[j]
  const old=dispose===3?c.getImageData(x,y,w,h):null
  const image=await imageFrom(blob)
  ensure(image.width===w&&image.height===h)
  if(parts[j].replace)c.clearRect(x,y,w,h)
  c.drawImage(image,x,y)
  end+=ms
  // Keep the original timing for short inputs. Bound memory for longer animations.
  if(parts.length<=120)frames.push({ms,rgba:fitted(out,c.canvas,width,height)})
  else if(frames.length*duration/120<end){
   const rgba=fitted(out,c.canvas,width,height)
   while(frames.length*duration/120<end)frames.push({ms:duration/120,rgba})
  }
  if(dispose===2)c.clearRect(x,y,w,h)
  if(old)c.putImageData(old,x,y)
  progress(j+1,parts.length)
 }
 return {frames,side,duration,sourceCount:parts.length}
}
const svgNS='http://www.w3.org/2000/svg'
function svgDocument(bytes){
 ensure(bytes.length<=1048576,'Please choose an SVG under 1 MB.')
 const raw=decodeText(bytes).trim().replace(/^<\?xml\s[^?]*\?>/i,'').trim()
 ensure(!/<!DOCTYPE|<!ENTITY|<\?/i.test(raw),'External definitions and XML instructions are unsupported.')
 const doc=new DOMParser().parseFromString(raw,'image/svg+xml'),root=doc.documentElement
 ensure(root.localName==='svg'&&root.namespaceURI===svgNS&&!doc.querySelector('parsererror'),'Choose a valid SVG with the SVG namespace.')
 const allowed=new Set('svg title desc style g defs path rect circle ellipse polygon polyline line use symbol linearGradient radialGradient stop clipPath mask animate animateTransform animateMotion mpath'.split(' '))
 const unsafe='Use a self-contained SVG with shapes and animation only. Scripts, embedded media, filters and external links are unsupported.'
 const safeValue=v=>{
  ensure(!/[@\\]|\/\*|(?:javascript|data|https?|file|blob):|expression\s*\(|image-set\s*\(/i.test(v),unsafe)
  ensure(!/url\s*\(/i.test(v.replace(/url\(\s*['"]?#[\w.:-]+['"]?\s*\)/gi,'')),unsafe)
 }
 const nodes=[...doc.querySelectorAll('*')]
 ensure(nodes.length<=1400,'Please simplify this SVG to fewer than 1,400 elements.')
 for(const node of nodes){
  ensure(node.namespaceURI===svgNS&&allowed.has(node.localName),unsafe)
  if(node.localName==='style')safeValue(node.textContent.replace(/@(?:-webkit-)?keyframes\b/gi,''))
  for(const attr of [...node.attributes]){
   if(attr.namespaceURI==='http://www.w3.org/2000/xmlns/')continue
   ensure(!/^on|^base$|^src$/i.test(attr.localName),unsafe)
   if(attr.localName==='href')ensure(/^#[\w.:-]+$/.test(attr.value),unsafe)
   if(attr.localName==='attributeName')ensure(/^(?:x[12]?|y[12]?|[cr][xy]|r|d|points|width|height|transform|opacity|fill|color|stroke|stroke-width|stroke-dasharray|stroke-dashoffset|stroke-opacity|fill-opacity|offset|stop-color|stop-opacity|gradientTransform|viewBox)$/i.test(attr.value),unsafe)
   safeValue(attr.value)
  }
 }
 return root
}
function timeValue(s){
 const m=String(s||'0').trim().match(/^(-?(?:\d*\.)?\d+)(ms|s)?$/)
 ensure(m,'Use animation timings in seconds or milliseconds.')
 return Math.round(Number(m[1])*(m[2]==='ms'?1:1000))
}
function prepareSvg(bytes){
 const root=svgDocument(bytes)
 const box=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number)
 const w=box.length===4?box[2]:parseFloat(root.getAttribute('width'))
 const h=box.length===4?box[3]:parseFloat(root.getAttribute('height'))
 ensure(w>0&&h>0&&w<=100000&&h<=100000,'The SVG needs a viewBox or width and height.')
 if(box.length!==4)root.setAttribute('viewBox','0 0 '+w+' '+h)
 root.setAttribute('width',maxSide);root.setAttribute('height',maxSide);root.setAttribute('preserveAspectRatio','xMidYMid meet')
 const xml=new XMLSerializer(),svg=utf8.encode(xml.serializeToString(root))
 const shifts=[],periods=[]
 for(const tag of root.querySelectorAll('animate,animateTransform,animateMotion')){
  const duration=timeValue(tag.getAttribute('dur')),begin=timeValue(tag.getAttribute('begin'))
  ensure(duration>0,'Every animation needs a duration.')
  periods.push(duration)
  shifts.push(t=>tag.setAttribute('begin',(begin-t)+'ms'))
 }
 // Freeze CSS animations at their sampled time with a negative delay.
 function inspect(style){
  if(!style.animationDuration)return
  const d=style.animationDuration.split(',').map(timeValue),delays=(style.animationDelay||'0s').split(',').map(timeValue)
  if(!d.some(ms=>ms>0))return
  periods.push(...d.filter(ms=>ms>0))
  style.setProperty('animation-play-state','paused','important')
  shifts.push(t=>style.setProperty('animation-delay',delays.map(ms=>(ms-t)+'ms').join(','),'important'))
 }
 for(const node of [root,...root.querySelectorAll('[style]')])inspect(node.style)
 for(const tag of root.querySelectorAll('style')){
  const sheet=new CSSStyleSheet();sheet.replaceSync(tag.textContent)
  for(const rule of sheet.cssRules)if(rule.style)inspect(rule.style)
  shifts.push(()=>tag.textContent=[...sheet.cssRules].map(r=>r.cssText).join('\n'))
 }
 if(!periods.length)return {svg}
 ensure(periods.length<=150,'Choose an animated SVG with timed SMIL tracks or CSS keyframes.')
 const gcd=(a,b)=>b?gcd(b,a%b):a
 const longest=Math.max(...periods)
 let duration=periods.reduce((a,b)=>a>30000?a:a/gcd(a,b)*b,1)
 if(duration>5000)duration=longest
 ensure(duration>0&&duration<=30000,'Use an SVG with an animation cycle up to 30 seconds.')
 return {svg,duration,at(t){
  for(const update of shifts)update(t)
  return new Blob([xml.serializeToString(root)],{type:'image/svg+xml'})
 }}
}
async function svgInput(bytes,progress){
 const {svg,duration,at}=prepareSvg(bytes),frames=[]
 if(!at)return stillInput(svg,'image/svg+xml')
 const n=Math.min(120,Math.max(2,Math.round(duration*.06)))
 const ctx=canvas(maxSide).getContext('2d',{willReadFrequently:true})
 for(let i=0;i<n;i++){
  const im=await imageFrom(at(Math.round(i*duration/n)))
  frames.push({rgba:fitted(ctx,im,maxSide,maxSide),ms:duration/n})
  progress(i+1,n)
 }
 ensure(frames.some(({rgba})=>rgba.some((v,i)=>v!==frames[0].rgba[i])),'No motion was rendered. Try a self-contained SMIL or CSS animation with a timed loop.')
 return {frames,duration,svg,side:maxSide}
}
