// Runs in a dedicated local worker. libwebp and gifenc are bundled by build.py.
const textBytes=s=>new TextEncoder().encode(s)
const le=n=>new Uint8Array([n,n>>>8,n>>>16,n>>>24])
const join=(...pieces)=>{
 const bytes=new Uint8Array(pieces.reduce((n,p)=>n+p.length,0))
 let offset=0
 for(const p of pieces){bytes.set(p,offset);offset+=p.length}
 return bytes
}
const chunk=(tag,b)=>join(textBytes(tag),le(b.length),b,new Uint8Array(b.length%2))
const count=(a,n)=>Math.min(a.length,n)
function schedule(frames,total,limit,unit,min){
 const ticks=Math.round(total/unit), n=Math.min(limit,Math.floor(ticks/min),frames.length)
 let end=0
 const duration=frames.reduce((t,f)=>t+f.ms,0)
 const ends=frames.map(f=>(end+=f.ms))
 if(n===frames.length&&frames.every(f=>f.ms*ticks/duration>=min-1e-9)){
  let prev=0
  return frames.map((frame,i)=>{
   const next=Math.round(ends[i]*ticks/duration),ms=(next-prev)*unit
   prev=next
   return {frame,ms}
  })
 }
 const plan=[]
 for(let i=0,k=0;i<n;i++){
  while(k+1<ends.length&&ends[k]*n<=i*duration)k++
  const ms=unit*(Math.round((i+1)*ticks/n)-Math.round(i*ticks/n))
  if(plan.length&&plan.at(-1).frame===frames[k])plan.at(-1).ms+=ms
  else plan.push({frame:frames[k],ms})
 }
 if(plan.length===1&&frames.length>1){
  const ms=min*unit
  plan[0].ms-=ms
  plan.push({frame:frames.at(-1),ms})
 }
 return plan
}
function webpImage(enc,frame,quality,side){
 if(frame.webp&&frame.quality===quality)return frame.webp
 const encoded=enc.encode(frame.rgba,side,side,{...defaultOptions,method:4,quality})
 if(!encoded)throw Error('WebP encoding failed.')
 const data=new Uint8Array(encoded),view=new DataView(data.buffer)
 const pieces=[]
 for(let i=12;i<data.length;){
  const tag=String.fromCharCode(...data.subarray(i,i+4)),size=view.getUint32(i+4,true)
  const next=i+8+size+(size%2)
  if(['ALPH','VP8 ','VP8L'].includes(tag))pieces.push(data.slice(i,next))
  i=next
 }
 if(!pieces.length)throw Error('WebP frame is empty.')
 frame.quality=quality
 return frame.webp=join(...pieces)
}
// Resize each candidate directly from the source. Weight colors by coverage to
// avoid dark fringes at transparent edges. This also runs without OffscreenCanvas.
function smallerFrame(frame,from,to){
 const rgba=new Uint8ClampedArray(to*to*4),ratio=from/to,input=frame.rgba
 for(let y=0;y<to;y++)for(let x=0;x<to;x++){
  const left=x*ratio,top=y*ratio,right=Math.min(from,(x+1)*ratio),bottom=Math.min(from,(y+1)*ratio)
  let a=0,r=0,g=0,b=0
  for(let j=Math.floor(top);j<bottom;j++){
   const dy=Math.min(j+1,bottom)-Math.max(j,top)
   for(let i=Math.floor(left);i<right;i++){
    const k=(j*from+i)*4
    const weight=dy*(Math.min(i+1,right)-Math.max(i,left))*input[k+3]
    a+=weight;r+=input[k]*weight;g+=input[k+1]*weight;b+=input[k+2]*weight
   }
  }
  const k=(y*to+x)*4
  if(a){rgba[k]=r/a;rgba[k+1]=g/a;rgba[k+2]=b/a;rgba[k+3]=a/(ratio*ratio)}
 }
 return {ms:frame.ms,rgba}
}
function animatedWebp(enc,frames,total,sourceSide=128){
 // Prefer the largest size that preserves the complete schedule. Drop samples
 // only as a last resort at the smallest candidate.
 const sides=candidateSizes(sourceSide)
 for(const side of sides){
  const scaled=new Map()
  const last=side===sides.at(-1)
  let quality=82,limit=Math.min(120,frames.length)
  while(limit>=2){
   const plan=schedule(frames,total,limit,1,16)
   const chunks=[chunk('VP8X',new Uint8Array([18,0,0,0,side-1,0,0,side-1,0,0])),chunk('ANIM',new Uint8Array(6))]
   let length=44
   for(const {frame,ms} of plan){
    if(!scaled.has(frame))scaled.set(frame,side===sourceSide?frame:smallerFrame(frame,sourceSide,side))
    const header=new Uint8Array(16)
    header[6]=header[9]=side-1
    header[12]=ms&255;header[13]=ms>>8;header[15]=2
    const part=chunk('ANMF',join(header,webpImage(enc,scaled.get(frame),quality,side)))
    chunks.push(part)
    length+=part.length
    if(length>maxWebpBytes&&!last)break
   }
   if(length<=maxWebpBytes)return join(textBytes('RIFF'),le(length-8),textBytes('WEBP'),...chunks)
   if(quality===82&&(last||chunks.length-2>=plan.length*.85)){quality=68;continue}
   if(!last)break
   limit=Math.min(limit-1,Math.max(2,Math.floor(plan.length*maxWebpBytes*.98/length)))
  }
 }
 throw Error('This animation is too large for the WebP budget.')
}
function indexed(frame){
 if(frame.indexed)return frame.indexed
 const rgba=frame.rgba
 const palette=gifenc.quantize(rgba,127)
 const pixels=gifenc.applyPalette(rgba,palette)
 // Reserve a transparent entry even when a frame completely fills the canvas.
 const transparentIndex=palette.length
 palette.push([0,0,0])
 for(let i=0;i<pixels.length;i++)if(rgba[4*i+3]<128)pixels[i]=transparentIndex
 return frame.indexed={palette,pixels,transparentIndex}
}
function slackGif(frames,total,sourceSide){
 const sizes=candidateSizes(sourceSide)
 for(const side of sizes){
  const last=side===sizes.at(-1),scaled=new Map()
  for(let n=count(frames,50);n>=2;){
   const plan=schedule(frames,total,n,10,2),encoder=gifenc.GIFEncoder()
   for(const {frame,ms} of plan){
    if(!scaled.has(frame))scaled.set(frame,side===sourceSide?frame:smallerFrame(frame,sourceSide,side))
    const {palette,pixels,transparentIndex}=indexed(scaled.get(frame))
    encoder.writeFrame(pixels,side,side,{palette,transparent:true,transparentIndex,delay:ms,repeat:0,dispose:2})
    if(!last&&encoder.bytesView().length>=slackBytes)break
   }
   encoder.finish()
   const data=encoder.bytes()
   if(data.length<slackBytes)return data
   if(!last)break
   n=Math.min(n-1,Math.max(2,Math.floor(plan.length*slackBytes*.97/data.length)))
  }
 }
 throw Error('Could not make a Slack GIF within 128 KB.')
}
self.onmessage=async({data:{frames,total,side,gifOnly}})=>{
 try{
  if(gifOnly){
   const gif=slackGif(frames,total,side)
   self.postMessage({gif},[gif.buffer])
   return
  }
  self.postMessage('Encoding WebP')
  const enc=await Module({wasmBinary:Uint8Array.from(atob(wasm64),c=>c.charCodeAt(0)),locateFile:()=>''})
  const webp=animatedWebp(enc,frames,total,side)
  self.postMessage({webp},[webp.buffer])
 }catch(e){self.postMessage({error:e.message||'Encoding failed.'})}
}
