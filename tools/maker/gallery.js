// Adapter for the gallery's pinned, size-checked images. Do not expose these
// relaxed source decoders to .noodle imports or the normal file picker.
function galleryPng(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 const word=n=>new Uint8Array([n>>>24,n>>>16,n>>>8,n])
 function chunk(tag,data){
  const text=utf8.encode(tag)
  let crc=-1
  for(const buf of [text,data])for(const b of buf){
   crc^=b
   for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1
  }
  return [word(data.length),text,data,word(~crc)]
 }
 const header=bytes.slice(16,29),width=view.getUint32(16),height=view.getUint32(20)
 ensure(width&&height&&width<=256&&height<=256)
 const palette=[],parts=[]
 let frame,pixels=0,duration=0
 function finish(){
  if(!frame)return
  const {w,h,images}=frame
  ensure(images.length)
  header.set(word(w));header.set(word(h),4)
  frame.blob=new Blob([bytes.slice(0,8),...chunk('IHDR',header),...palette,...images,...chunk('IEND',new Uint8Array())],{type:'image/png'})
  parts.push(frame)
  duration+=frame.ms
  frame=null
 }
 for(let i=8;i+12<=bytes.length;){
  const n=view.getUint32(i),end=i+12+n
  ensure(end<=bytes.length)
  const type=decodeText(bytes.subarray(i+4,i+8)),pos=i+8
  if(type==='fcTL'){
   finish()
   const [w,h,x,y]=[4,8,12,16].map(j=>view.getUint32(pos+j))
   pixels+=w*h
   ensure(n===26&&parts.length<600&&w&&h&&x+w<=width&&y+h<=height&&pixels<=40000000)
   const ms=Math.max(1,Math.round(1000*view.getUint16(pos+20)/(view.getUint16(pos+22)||100)))
   frame={x,y,w,h,ms,dispose:bytes[pos+24]+1,replace:!bytes[pos+25],images:[]}
  }else if(type==='PLTE'||type==='tRNS')palette.push(bytes.slice(i,end))
  else if(frame&&type==='IDAT')frame.images.push(bytes.slice(i,end))
  else if(frame&&type==='fdAT')frame.images.push(...chunk('IDAT',bytes.subarray(pos+4,pos+n)))
  i=end
 }
 finish()
 ensure(parts.length>=2)
 return {width,height,parts,duration}
}
if(window!==window.parent)window.encodeGalleryFile=async(blob,id,alt,animated,slack=false)=>{
 ensure(blob.size<=300000)
 const name=slug(id)
 let files
 if(animated){
  const bytes=await bytesOf(blob)
  const input=blob.type==='image/png'?galleryPng(bytes):readGIF(bytes,true)
  const {side,frames,duration}=await sampleRaster(input,()=>{})
  const total=Math.max(80,Math.min(5000,Math.round(duration)))
  if(slack){
   const {gif}=await encodeLocal(frames,total,side,new AbortController().signal,true)
   return new Blob([gif],{type:'image/gif'})
  }
  const {webp}=await encodeLocal(frames,total,side,new AbortController().signal)
  const {width}=parseWebp(webp)
  const poster=canvas(width)
  const img=await imageFrom(blob)
  fitted(poster.getContext('2d'),img,img.naturalWidth,img.naturalHeight)
  files={webp,png:await bytesOf(await canvasBlob(poster))}
 }else{
  const img=await imageFrom(blob)
  const c=canvas(Math.min(256,Math.max(img.naturalWidth,img.naturalHeight)))
  fitted(c.getContext('2d'),img,img.naturalWidth,img.naturalHeight)
  files={png:await bytesOf(await canvasBlob(c))}
  if(slack){
   const {data}=await slackExport({files,side:c.width},new AbortController().signal)
   return new Blob([data],{type:'image/png'})
  }
 }
 return {name,archive:pack({files},name,alt)}
}
