const fileNames={webp:'animated.webp',gif:'fallback.gif',png:'static.png',svg:'animated.svg'}
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').replace(/^([0-9_-])/,'n-$1').slice(0,40)||'noodle'
// Suggest dashes for new uploads. Explicit names and imported IDs keep their spelling.
const suggestedName=filename=>slug(filename.replace(/\.[^.]*$/,'').replace(/\s+\(\d+\)$/,'').replace(/[\s_-]+/g,'-'))
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
function pack(item,name,alt){
 const manifest={version:1,name,alt}
 const files=[['manifest.json',utf8.encode(JSON.stringify(manifest)+'\n')]]
 for(const k of ['webp','png','svg'])if(item.files[k])files.push([fileNames[k],item.files[k]])
 return zip(files).slice(0,undefined,'application/octet-stream')
}
function unzip(a){
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
 const check=c=>ensure(c,'This file is not a valid stored .noodle v1 archive.')
 const end=a.length-22
 check(a.length<=2000000&&end>0&&u32(end)===0x06054b50&&u16(end+20)===0&&u32(end+4)===0)
 const n=u16(end+10)
 check(n>=2&&n<=5&&n===u16(end+8))
 let dir=u32(end+16),pos=0
 check(dir+u32(end+12)===end)
 const entries=new Map()
 for(let j=0;j<n;j++){
  check(u32(dir)===0x02014b50&&u32(dir+42)===pos&&u32(pos)===0x04034b50)
  check(u16(dir+10)===0&&u16(pos+8)===0&&u16(dir+30)===0&&u16(dir+32)===0&&u16(dir+34)===0)
  const kind=(u32(dir+38)>>>28)
  check((kind===0||kind===8)&&!(u32(dir+38)&16))
  const size=u32(pos+18),nameLen=u16(pos+26),body=pos+30+nameLen
  check(!u16(pos+28)&&u32(pos+6)===0&&u32(dir+8)===0&&u32(dir+20)===size&&u32(dir+24)===size&&u32(pos+22)===size&&size>0&&body+size<=u32(end+16))
  const name=decodeText(a.subarray(pos+30,body))
  check(nameLen===u16(dir+28)&&decodeText(a.subarray(dir+46,dir+46+nameLen))===name)
  check(!entries.has(name)&&['manifest.json',...Object.values(fileNames)].includes(name))
  const data=a.subarray(body,body+size)
  let crc=-1;for(const octet of data){crc^=octet;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
  check((~crc>>>0)===u32(pos+14)&&u32(dir+16)===u32(pos+14))
  entries.set(name,data)
  dir+=46+nameLen+u16(dir+30)+u16(dir+32);pos=body+size
 }
 check(dir===end&&pos===u32(end+16))
 return entries
}
async function unpack(a){
 const entries=unzip(a),files={},error='Could not verify this .noodle. Try the original image.'
 const json=entries.get('manifest.json')
 ensure(json?.length<=16384,error)
 const m=JSON.parse(decodeText(json))
 const legacy=m?.name===undefined&&m?.format==='noodle'
 const id=legacy?m.id:m?.name
 ensure(m?.version===1&&typeof id==='string'&&/^[a-z][a-z0-9_-]{0,39}$/.test(id),error)
 ensure(typeof m.alt==='string'&&[...m.alt].length<=160&&m.alt.trim(),error)
 if(legacy)ensure(Number.isInteger(m.loopMs)&&m.loopMs>=80&&m.loopMs<=5000,error)
 const limits={webp:maxWebpBytes,png:maxPngBytes,gif:127999,svg:1048576}
 for(const [k,path] of Object.entries(fileNames)){
  const data=entries.get(path)
  if(!data&&k!=='png'&&(!legacy||k==='svg'))continue
  ensure(data&&data.length<=limits[k],error)
  if(legacy){
   const record=m.files?.[k]
   ensure(record?.path===path&&data.length===record.bytes&&await hash(data)===record.sha256,error)
  }
  files[k]=data
 }
 if(legacy)ensure(Object.keys(files).length===Object.keys(m.files).length,error)
 ensure(files.webp||(!files.svg&&!files.gif),error)
 if(files.svg)svgDocument(files.svg)
 if(files.gif){
  const gif=readGIF(files.gif)
  ensure(gif.pass&&(!legacy||gif.duration===m.loopMs),error)
 }
 const png=new DataView(files.png.buffer,files.png.byteOffset,files.png.length)
 ensure(png.getUint32(0)===0x89504e47&&png.getUint32(4)===0x0d0a1a0a&&png.getUint32(12)===0x49484452&&png.getUint32(8)===13,error)
 const side=png.getUint32(16)
 ensure(side>=1&&side<=maxSide&&png.getUint32(20)===side,error)
 for(let pos=8;pos<files.png.length;){
  const size=png.getUint32(pos)
  ensure(pos+size+12<=files.png.length&&png.getUint32(pos+4)!==0x6163544c,error)
  pos+=12+size
 }
 await imageFrom(new Blob([files.png],{type:'image/png'}))
 if(!files.webp)return {files,side,id,alt:m.alt}
 const {duration:total,parts,width}=parseWebp(files.webp)
 ensure(width===side,error)
 if(legacy)ensure(total===m.loopMs,error)
 return {files,side,total,frameCount:parts.length,id,alt:m.alt}
}
