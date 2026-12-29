import {inspect,validateIndex,maxBytes} from './core.js'
const ok = (condition, why='Invalid library') => { if (!condition) throw Error(why) }
export const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
export function locationOf(input) {
 const u=new URL(input)
 ok(!u.username&&!u.password&&!u.search&&!u.hash && (u.protocol==='https:' || (u.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))), 'Use HTTPS or a loopback HTTP address without credentials, query or fragment.')
 if(!u.pathname.endsWith('/index.json')) u.pathname=u.pathname.replace(/\/?$/,'/index.json')
 return u.href
}
export async function read(url, limit, range) {
 const headers=range?{Range:'bytes='+range}:{}
 const r=await fetch(url,{headers,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
 ok(r.ok && r.body,'Could not read '+url)
 const reader=r.body.getReader(), chunks=[]
 let offset=0
 while(true) {
  const {done,value}=await reader.read()
  if(done) break
  if(offset+value.length>limit){await reader.cancel();throw Error('Size limit exceeded')}
  chunks.push(value);offset+=value.length
 }
 const buf=new Uint8Array(offset)
 offset=0
 for(const chunk of chunks){buf.set(chunk,offset);offset+=chunk.length}
 return buf
}
export async function checked(load,url,r){
 const data=await load(url,r.bytes)
 ok(data.length===r.bytes && await digest(data)===r.sha256,'File failed integrity check')
 return data
}
const parse=data=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data))
// Browser policy, independent of the library format.
export const indexBudget=2*1024*1024
export async function libraryIndex(input,load=read){
 const url=locationOf(input)
 const index=validateIndex(parse(await load(url,indexBudget)))
 return {url,name:index.name,files:index.noodles.map(file=>new URL(file,url).href)}
}

async function decode(blob){
 const url=URL.createObjectURL(blob)
 try{
  const image=new Image()
  image.src=url
  await image.decode()
 }finally{URL.revokeObjectURL(url)}
}

// A name is local to a library. The digest identifies this exact file revision.
const fileKey = (hash,name) => 'library:'+hash+'#'+name

// Imported media stays in the browser. Never interpret optional attachments.
export async function checkNoodle(bytes,filename){
 const item=inspect(bytes)
 ok(!filename || item.name+'.noodle'===filename,'The name inside '+filename+' does not match its filename')
 await decode(new Blob([item.still],{type:'image/png'}))
 if(item.animation){
  await decode(new Blob([item.animation],{type:'image/webp'}))
  for(let i=0;i<item.frames.length;i+=8)
   await Promise.all(item.frames.slice(i,i+8).map(frame=>decode(frame.blob)))
 }
 return item
}

// Connecting only reads index.json. A filename gives us a searchable
// shortcode immediately. Trust the description and timing only after decoding.
export async function openLibrary(input,load=read){
 const {url,name,files}=await libraryIndex(input,load)
 const emoji=files.map(href=>{
  const id=href.split('/').pop().slice(0,-7)
  return {id,href,remote:true,key:'url:'+encodeURIComponent(href),tags:[],alt:id,load}
 })
 return {url,name,emoji}
}

// Keep a bounded cache of verified archives. Concurrent tiles and
// downloads share one request. Queued previews can expire before fetching.
const recent=new Map(),queue=[]
let active=0,retained=0
function remember(e,data){
 if(recent.has(e))return
 recent.set(e,data);retained+=data.byteLength
 while(retained>40*1024*1024||recent.size>96){
  const first=recent.keys().next().value
  retained-=recent.get(first).byteLength;recent.delete(first)
 }
}
function pump(){
 while(active<4&&queue.length){
  const run=queue.shift()
  active++
  run().finally(()=>{active--;pump()})
 }
}
export function resolveEntry(e,wanted=()=>true){
 if(!e.remote)return
 if(recent.has(e)){
  const data=recent.get(e)
  recent.delete(e);recent.set(e,data)
  return data
 }
 if(e.pending){e.waiters.push(wanted);return e.pending}
 e.waiters=[wanted]
 e.pending=new Promise((resolve,reject)=>{
  queue.push(async()=>{
   try{
    if(!e.waiters.some(fn=>fn())){resolve();return}
    const data=await e.load(e.href,maxBytes)
    const hash=await digest(data)
    if(e.verified)ok(hash===e.hash,'Emoji changed. Refresh the library.')
    else{
     const item=await checkNoodle(data,e.id+'.noodle')
     Object.assign(e,{key:fileKey(hash,item.name),hash,verified:true,alt:item.alt,
      animated:!!item.animation,duration:item.duration,terms:null})
    }
    remember(e,data)
    resolve(data)
   }catch(err){reject(err)}
   finally{delete e.pending;delete e.waiters}
  })
 })
 const request=e.pending
 pump()
 return request
}

// The first-party gallery has a search cache so it can paint visible tiles
// without fetching thousands of archives. Other publishers need only index.json.
export async function bundledLibraries(load=read){
 const root=new URL('libraries/',import.meta.url)
 const groups=parse(await load(new URL('gallery.json',root).href,2_000_000))
 return groups.filter(g=>g.visible).map(group=>{
  const url=new URL(group.slug+'/index.json',root).href
  return {...group,url,emoji:group.emoji.map(item=>({...item,
   href:new URL(item.id+'.noodle',url).href,key:fileKey(item.archive.sha256,item.id)}))}
 })
}

export async function archive(e,load=read){
 if(e.remote)return resolveEntry(e)
 if(e.bytes)return e.bytes
 if(!recent.has(e))remember(e,await checked(load,e.href,e.archive))
 return recent.get(e)
}

// Only the bundled catalog has precomputed byte ranges. An imported
// library always goes through the full Core reader and validation.
const pages=new Map()
async function preview(e,type,load){
 const page=e.preview
 if(!pages.has(page)){
  const url=new URL('libraries/previews/'+page+'.json',import.meta.url).href
  pages.set(page,load(url,65536).then(parse).catch(()=>{pages.delete(page);return {}}))
 }
 const part=(await pages.get(page))[e.archive.sha256]?.[type]
 if(!part)return
 const [start,size,sha256]=part
 ok(Number.isSafeInteger(start)&&start>0&&Number.isSafeInteger(size)&&size>0&&
    start+size<=e.archive.bytes&&size<=(type==='png'?327680:393216))
 let bytes
 try{bytes=await load(e.href,e.archive.bytes,start+'-'+(start+size-1))}
 catch{return} // Some servers reject Range. Retry via the ordinary reader.
 if(bytes.length===e.archive.bytes){
  // Range ignored. Verify and reuse this response without a second request.
  ok(await digest(bytes)===e.archive.sha256,'File failed integrity check')
  remember(e,bytes)
  return media(e,type,load)
 }
 ok(bytes.length===size&&await digest(bytes)===sha256,'Preview failed integrity check')
 return new Blob([bytes],{type:'image/'+type})
}

const members={png:'static.png',webp:'animated.webp',gif:'fallback.gif',svg:'animated.svg'}
export async function media(e,type,load=read){
 if(!e.remote&&!e.bytes&&!recent.has(e)&&e.archive&&Number.isInteger(e.preview)&&(type==='png'||type==='webp')){
  const image=await preview(e,type,load)
  if(image)return image
 }
 const contents=inspect(await archive(e,load))
 ok(contents.name===e.id && contents.alt===e.alt,'Mismatched library entry')
 const data=contents.entries.get(members[type])
 ok(data && (e.archive || type==='png'|| type==='webp'),'Missing media')
 e.duration=contents.duration
 return new Blob([data],{type:type==='svg'?'image/svg+xml':'image/'+type})
}
