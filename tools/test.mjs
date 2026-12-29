import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {libraryIndex, openLibrary, resolveEntry, bundledLibraries, checked, locationOf, media, archive} from '../web/reader.js'
import {inspect} from '../web/core.js'
import {phaseAt} from '../web/player.js'

const load=url=>fs.readFile(new URL(url))
const encode=data=>Buffer.from(JSON.stringify(data))
// A publisher needs only this index and the Core files. Use the actual starter kit inputs.
const sampleIndex=await fs.readFile('examples/index.json')
const example=await libraryIndex('https://example.org/emoji/',async()=>sampleIndex)
assert.deepEqual(Object.keys(JSON.parse(sampleIndex)).sort(),['name','noodles','version'])
assert.deepEqual(example.files,['https://example.org/emoji/hype.noodle','https://example.org/emoji/fire.noodle'])
for(const href of example.files){
 const filename=href.split('/').pop()
 const sample=inspect(await fs.readFile('examples/'+filename))
 assert.equal(sample.name+'.noodle',filename)
 assert.deepEqual(Object.keys(JSON.parse(sample.entries.get('manifest.json'))).sort(),['alt','name','version'])
}
const all=JSON.parse(await fs.readFile('web/libraries/gallery.json','utf8'))
const visible=await bundledLibraries(load)
assert.equal(visible.length,21)
assert.equal(visible.flatMap(s=>s.emoji).length,1707)
assert.equal(new Set(visible.flatMap(s=>s.emoji.map(e=>e.key))).size,1707)
let previews=0
async function verifyPreviews(entry,bytes,item){
 for(const [type,expected] of [['png',item.still],['webp',item.animation]]){
  if(!expected)continue
  let ranged=false
  const blob=await media(entry,type,async(url,limit,range)=>{
   if(url!==entry.href)return load(url)
   if(!range)throw Error('Unexpected full preview request')
   const [start,end]=range.split('-').map(Number)
   ranged=true
   return bytes.subarray(start,end+1)
  })
  assert(ranged)
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()),new Uint8Array(expected))
  previews++
 }
}
let count=0
for(const group of all){
 const dir=new URL('../web/libraries/'+group.slug+'/',import.meta.url)
 const index=await libraryIndex('https://demo.example/',()=>load(new URL('index.json',dir)))
 assert.equal(index.name,group.name)
 assert.deepEqual(index.files.map(f=>f.split('/').pop()),group.emoji.map(e=>e.id+'.noodle'))
 for(const [name,record] of Object.entries(group.notices)) await checked(load,new URL(name,dir),record)
 for(const e of group.emoji){
  const data=await checked(load,new URL(e.id+'.noodle',dir),e.archive)
  const item=inspect(data)
  assert.deepEqual([item.name,item.alt,!!item.animation],[e.id,e.alt,e.animated])
  if(e.animated)assert(item.entries.has('fallback.gif'))
  if(group.visible)await verifyPreviews({...e,href:new URL(e.id+'.noodle',dir).href},data,item)
  count++
 }
}
assert.equal(count,1829)
const input='https://a.example/emoji/'
assert.equal(locationOf(input),input+'index.json')
// More than 128 names and 16 KiB. Connecting and skipping an offscreen
// tile must never cause requests for the actual files.
const requests=[]
const largeIndex=encode({version:1,name:'Large',noodles:Array.from({length:5000},(_,i)=>'n'+i+'.noodle')})
const large=await openLibrary(input,async url=>{
 requests.push(url)
 return url.endsWith('index.json')?largeIndex:fs.readFile('examples/hype.noodle')
})
assert.equal(large.emoji.length,5000)
const last=large.emoji.at(-1)
assert.equal(last.id,'n4999')
await resolveEntry(last,()=>false)
assert.deepEqual(requests,[input+'index.json'])
await assert.rejects(resolveEntry(last),/does not match its filename/)
assert.deepEqual(requests,[input+'index.json',input+'n4999.noodle'])
assert(!last.verified)
for(const u of ['http://untrusted.example','file:///tmp/','https://name:pw@example.org','https://a.example/?q=foo']) assert.throws(()=>locationOf(u))
for(const noodles of [['../bad.noodle'],['https://b.example/a.noodle'],['bad%20name.noodle'],['same.noodle','same.noodle'],['a.png'],[42]]){
 await assert.rejects(libraryIndex(input,async()=>encode({version:1,name:'Test',noodles})))
}
await assert.rejects(libraryIndex(input,async()=>encode({version:1,name:'Old',packs:[]})))
assert.equal(phaseAt(360,1440),0.25)
assert.equal(phaseAt(1440,1440),0)
assert.equal(phaseAt(-360,1440),0.75)
console.log('Verified',count,'archives in',all.length,'libraries.')
// The community catalog uses the same Core reader and keeps originals for explicit downloads.
const {communityGroups}=await import('../web/community-emoji.js')

const groups=await communityGroups(load)
const originals=groups.flatMap(p=>p.emoji)
assert.equal(groups.length,29)
assert.equal(originals.length,11539)
assert.equal(new Set(originals.map(e=>e.key)).size,originals.length)
assert.equal(originals.filter(e=>e.animated).length,3643)
// A removed image must stay out even under an alternate filename.
const excludedImages=new Set(JSON.parse(await fs.readFile(new URL('./excluded-images.json',import.meta.url))))
const imported=new Map()
for(const entry of originals){
 const folder=new URL('.',entry.href).href
 if(!imported.has(folder))imported.set(folder,[])
 imported.get(folder).push(entry.id+'.noodle')
 const data=await checked(load,entry.href,entry.archive)
 const item=inspect(data)
 await verifyPreviews(entry,data,item)
 assert.deepEqual([item.name,item.alt,!!item.animation],[entry.id,entry.alt,entry.animated])
 assert(!excludedImages.has(entry.files[entry.ext].sha256))
 assert(entry.original.startsWith(new URL('../web/originals/',import.meta.url).href))
 await checked(url=>fs.readFile(new URL(url)),entry.original,entry.files[entry.ext])
 assert.match(entry.files[entry.ext].sha256,/^[0-9a-f]{64}$/)
 assert(entry.files[entry.ext].bytes>0 && entry.files[entry.ext].bytes<=300000)
}
assert(originals.find(e=>e.id==='typingcat' && e.featured && e.animated))
console.log('Verified',originals.length,'community images in',groups.length,'folders.')
assert.equal(imported.size,29)
assert([...imported.values()].some(names=>names.length>9000))
for(const [folder,names] of imported){
 const index=await libraryIndex('https://demo.example/',()=>load(new URL('index.json',folder)))
 assert.deepEqual(index.files.map(f=>f.split('/').pop()),names)
}
console.log('Validated community archives and',imported.size,'Core library indexes.')

// A host can ignore or decline a range. Reuse an intact 200, and reject
// a damaged partial response before any decoder sees its bytes.
const dog=visible.flatMap(group=>group.emoji).find(e=>e.id==='jammies-dog')
const dogBytes=await load(dog.href)
const webp=inspect(dogBytes).animation
let fetched=0
const fallback=await media(dog,'webp',async()=>{fetched++;return dogBytes})
await media(dog,'png',async()=>{fetched++;return dogBytes})
assert.equal(await archive(dog,async()=>{fetched++;return dogBytes}),dogBytes)
assert.equal(fetched,1)
assert.deepEqual(new Uint8Array(await fallback.arrayBuffer()),new Uint8Array(webp))
await assert.rejects(media({...dog},'webp',async()=>new Uint8Array(webp.length)),/integrity/)
await assert.rejects(media({...dog},'webp',async()=>new Uint8Array(dogBytes.length)),/integrity/)
console.log('Verified',previews,'byte-for-byte gallery previews and full-response fallback.')
