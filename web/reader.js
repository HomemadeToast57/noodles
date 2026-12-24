// Noodle Packs. Browser ES module. No network IO until explicitly called.
const ok = (condition, why='Invalid pack') => { if (!condition) throw Error(why) }
const str = (s,n) => typeof s==='string' && s.trim() && [...s].length<=n
const list = (a,n) => Array.isArray(a) && a.length>0 && a.length<=n
const record = (r,max) => r && Number.isSafeInteger(r.bytes) && r.bytes>0 && r.bytes<=max && typeof r.sha256==='string' && /^[0-9a-f]{64}$/.test(r.sha256)
export const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
export function locationOf(input) {
 const u=new URL(input)
 ok(!u.username&&!u.password&&!u.search&&!u.hash && (u.protocol==='https:' || (u.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))), 'Use HTTPS or a loopback HTTP address without credentials, query or fragment.')
 if(!u.pathname.endsWith('/index.json')) u.pathname=u.pathname.replace(/\/?$/,'/index.json')
 return u.href
}
export async function read(url, limit) {
 const r=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
 ok(r.ok && r.body,'Could not read '+url)
 const reader=r.body.getReader(), buf=new Uint8Array(limit)
 let offset=0
 while(true) {
  const {done,value}=await reader.read()
  if(done) break
  if(offset+value.length>limit){await reader.cancel();throw Error('Size limit exceeded')}
  buf.set(value,offset);offset+=value.length
 }
 return buf.slice(0,offset)
}
export async function checked(load,url,r){
 const data=await load(url,r.bytes)
 ok(data.length===r.bytes && await digest(data)===r.sha256,'File failed integrity check')
 return data
}
const parse=data=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data))
export async function catalog(input,load=read) {
 const url=locationOf(input), index=parse(await load(url,32768))
 ok(index.version===1 && str(index.name,100) && list(index.packs,64),'Invalid repository')
 const paths=new Set()
 for(const p of index.packs) {
  ok(record(p,131072) && typeof p.path==='string' && /^[a-z][a-z0-9-]{0,39}\/[1-9][0-9]{0,7}\/pack\.json$/.test(p.path) && !paths.has(p.path),'Invalid pack path or digest')
  paths.add(p.path)
 }
 return {url,name:index.name,packs:index.packs.map(p=>({...p,url:new URL(p.path,url).href}))}
}
export async function openPack(ref,load=read){
 const data=await checked(load,ref.url,ref), pack=parse(data), seen=new Set()
 ok(pack.version===1 && ['name','license','author'].every(k=>str(pack[k],100)) && list(pack.emoji,128))
 for(const e of pack.emoji){
  ok(typeof e.id==='string' && /^[a-z][a-z0-9_-]{0,39}$/.test(e.id) && !seen.has(e.id) && str(e.alt,160),'Bad or duplicate emoji')
  seen.add(e.id)
  ok(Array.isArray(e.tags) && e.tags.length<=24 && e.tags.every(tag=>str(tag,40)))
  if(e.still===true){ok(record(e.files.png,127999)&&!['gif','webp','smooth','svg'].some(k=>k in e.files));continue}
  ok(e.loopMs===undefined||Number.isInteger(e.loopMs)&&e.loopMs>=80&&e.loopMs<=5000)
  ok(record(e.files.png,127999)&&record(e.files.gif,127999)&&(!('webp' in e.files)||record(e.files.webp,127999))&&(!('smooth' in e.files)||record(e.files.smooth,393216))&&(!('svg' in e.files)||record(e.files.svg,65536)))
 }
 for(const [name,r] of Object.entries(pack.notices||{}))ok(['LICENSE.txt','NOTICE.txt'].includes(name)&&record(r,65536))
 return {ref,data,notices:pack.notices,name:pack.name,author:pack.author,license:pack.license,emoji:pack.emoji.map(({id,alt,tags,files,loopMs,source})=>({id,alt,tags,files,loopMs,source,ref,key:ref.sha256+'#'+id}))}
}
export function formats(e,animate=true,webp=true,smooth=true,vector=false){
 if(!animate||!e.files.gif)return ['png']
 const compact=webp && e.files.webp && e.files.webp.bytes<=e.files.gif.bytes ? ['webp','gif','png']:['gif','png']
 const raster=smooth && webp && e.files.smooth ? ['smooth',...compact] : compact
 return vector&&e.files.svg?['svg',...raster]:raster
}
export function reference(e){return {version:1,pack:e.ref.sha256,id:e.id,text:':'+e.id+':'}}
export function resolve(ref,installed){
 if(ref?.version!==1)return
 return installed.find(p=>p.ref.sha256===ref.pack)?.emoji.find(e=>e.id===ref.id)
}
export async function asset(e,type,load=read){
 ok(['gif','png','webp','smooth','svg'].includes(type)&&e.files[type])
 const data=await checked(load,new URL(e.id+'.'+(type==='smooth'?'smooth.webp':type),e.ref.url).href,e.files[type])
 if(type==='svg'){validateSVG(data);return new Blob([data],{type:'image/svg+xml'})}
 // Quick canvas check. Publishers must also decode and validate all frames.
 const ascii=(i,n)=>String.fromCharCode(...data.subarray(i,i+n)),v=new DataView(data.buffer,data.byteOffset,data.byteLength)
 const size=type==='png'?ascii(1,3)==='PNG'&&v.getUint32(16)===128&&v.getUint32(20)===128:
 type==='gif'?ascii(0,3)==='GIF'&&v.getUint16(6,true)===128&&v.getUint16(8,true)===128:
 ascii(0,4)==='RIFF'&&ascii(8,8)==='WEBPVP8X'&&v.getUint16(24,true)===127&&data[26]===0&&v.getUint16(27,true)===127&&data[29]===0
 ok(size,'Invalid image header')
 return new Blob([data],{type:'image/'+(type==='smooth'?'webp':type)})
}
// Accept only the tiny vector grammar documented in SPEC.md. Never insert it as HTML.
export function validateSVG(bytes){
 const xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim()
 const need=value=>ok(value,'Unsupported animated SVG')
 need(bytes.length<=65536 && !/[^\x09\x0a\x0d\x20-\x7e]|[!?&']/.test(xml))
 const fields={svg:'xmlns width height viewBox stroke-linecap stroke-linejoin',g:'transform',
   path:'d stroke-width fill stroke',ellipse:'cx cy rx ry stroke-width fill stroke',
   animate:'attributeName values dur repeatCount',animateTransform:'attributeName values dur repeatCount type'}
 const stack=[],num=/^-?[0-9]{1,4}(?:[.][0-9]{1,6})?$/,shape=/^[Mm][0-9 .,+MmLlHhVvCcSsQqTtAaZz-]*$/
 let current=0,count=0,animations=0
 const tagRE=/<(\/?)([A-Za-z]+)((?:\s+[a-zA-Z-]+="[^"<>]*")*)\s*(\/?)>/gy
 while(current<xml.length){
   tagRE.lastIndex=current
   const token=tagRE.exec(xml);need(token)
   current=tagRE.lastIndex
   while(current<xml.length&&/\s/.test(xml[current]))current++
   const [,close,t,attrs,single]=token
   if(close){need(!single&&!attrs&&stack.pop()===t);continue}
   const parent=stack.at(-1)
   need(Object.hasOwn(fields,t)&&++count<=256&&stack.length<24)
   const allowed=fields[t].split(' '),a=Object.create(null)
   for(const [,key,value] of attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)){
     need(allowed.includes(key)&&!(key in a));a[key]=value
   }
   if(t==='svg'){
     need(count===1&&a.xmlns==='http://www.w3.org/2000/svg'&&a.width==='128'&&a.height==='128'&&a.viewBox==='0 0 128 128')
     for(const k of ['stroke-linecap','stroke-linejoin'])need(!(k in a)||a[k]==='round')
   }else if(['g','path','ellipse'].includes(t)){
     need(parent==='svg'||parent==='g')
     if(t==='ellipse')need(['cx','cy','rx','ry'].every(k=>k in a))
     if(t==='path')need(shape.test(a.d||''))
     for(const [k,v] of Object.entries(a)){
       if(k==='stroke'||k==='fill')need(/^(none|#[A-Fa-f0-9]{6})$/.test(v))
       else if(k==='transform')need(/^(translate|rotate|scale)\([-+.0-9 ,]+\)$/.test(v))
       else if(k!=='d')need(num.test(v))
     }
   }else{
     need(++animations<=32&&allowed.every(k=>k in a)&&a.repeatCount==='indefinite'&&/^\d{3,4}ms$/.test(a.dur))
     const duration=parseInt(a.dur),vs=a.values.split(';')
     need(duration>=200&&duration<=5000&&vs.length>=2&&vs.length<=121)
     if(t==='animateTransform')need(parent==='g'&&a.attributeName==='transform'&&['translate','rotate','scale'].includes(a.type)&&vs.every(v=>/^[-+.0-9 ,]+$/.test(v)))
     else if(parent==='path')need(a.attributeName==='d'&&vs.every(v=>shape.test(v)))
     else need(parent==='ellipse'&&['cx','cy','rx','ry'].includes(a.attributeName)&&vs.every(v=>num.test(v)))
   }
   if(!single)stack.push(t)
 }
 need(animations&&stack.length===0)
}
