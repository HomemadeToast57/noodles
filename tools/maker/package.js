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
