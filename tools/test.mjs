import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {validateSVG,catalog,openPack,asset,formats,digest,resolve,reference,locationOf} from '../web/reader.js'
const load=async url=>fs.readFile('repository'+new URL(url).pathname)
const encode=obj=>Buffer.from(JSON.stringify(obj))
const index=await catalog('https://a.example/',load), installed=[]
for(const ref of index.packs){
 const p=await openPack(ref,load);installed.push(p)
 for(const e of p.emoji)for(const x of ['gif','png','webp','smooth','svg'])if(e.files[x])await asset(e,x,load)
}
const studio=installed.filter(p=>p.author==='Noodles Studio').flatMap(p=>p.emoji)
const retired=new Set('finish-line siren ty thisisfine mic-drop catblush typingcat loading done-stamp shaking-fist mild-panic-intensifies excuseme candycane dumpster-fire huh sisyphus bananadance acknowledge red-99 plus1 red-1000'.split(' '))
assert.deepEqual(studio.filter(e=>retired.has(e.id)).map(e=>e.id),[])
const guests=installed.find(p=>p.name==='Party Guests')
assert.deepEqual(guests.emoji.map(e=>e.id),['meow-party','party-blob'])
for(const guest of guests.emoji)assert.equal(guest.files.gif.sha256,guest.source.sha256)
const e=installed[0].emoji[0], message=reference(e)
const mirror=await openPack((await catalog('https://b.example/',load)).packs[0],load)
assert.equal(resolve(message,[mirror]).key,e.key)
assert.equal(resolve(message,installed.slice(1)),undefined)
assert.equal(resolve({...message,version:2},installed),undefined)
assert.equal(formats(e,true,true,true,true)[0],'svg')
assert.deepEqual(formats(e,false,true,true,true),['png'])
const vector=await (await asset(e,'svg',load)).text()
for(const changed of [vector.replace('<g ','<g onclick="bad" '),vector.replace('</svg>','<script/></svg>'),vector.replace('attributeName="transform"','attributeName="href"'),vector.replace('<g ','<g style="display:none" '),vector.replace('</svg>','<image/></svg>')])assert.throws(()=>validateSVG(encode(changed)))
assert.equal(formats(e)[0],'smooth')
assert.equal(formats(e,true,true,false)[0],'webp')
assert.deepEqual(formats(e,false),['png'])
assert.deepEqual(formats(e,true,false),['gif','png'])
assert.deepEqual(formats({...e,files:{gif:e.files.gif,png:e.files.png}}),['gif','png'])
assert.deepEqual(formats({...e,files:{...e.files,webp:{bytes:127999}}},true,true,false),['gif','png'])
for(const u of ['http://untrusted.example','file:///tmp/','https://name:pw@example.org','https://a.example/?q=foo'])assert.throws(()=>locationOf(u))
for(const path of ['../bad','pack/0/pack.json','https://b.example/pack.json','%2e%2e/1/pack.json']){
 await assert.rejects(catalog(index.url,async()=>encode({version:1,name:'bad',packs:[{...index.packs[0],path}]})))
}
const changed=async url=>{let data=await load(url);data[data.length-1]^=1;return data}
await assert.rejects(asset(e,'gif',changed),/integrity/)
await assert.rejects(openPack(index.packs[0],changed),/integrity/)
async function custom(mutate){
 const pack=JSON.parse(installed[0].data);mutate(pack);const data=encode(pack)
 return openPack({url:index.packs[0].url,sha256:await digest(data),bytes:data.length},async()=>data)
}
for(const change of [p=>p.emoji.push(p.emoji[0]),p=>p.version=2,p=>p.emoji[0].files.gif.bytes=128000,p=>p.emoji[0].files.smooth.bytes=393217,p=>p.emoji[0].alt='',p=>p.emoji[0].id='../oops',p=>delete p.emoji[0].files.png])await assert.rejects(custom(change))
await custom(p=>p.emoji[0].files.smooth.bytes=393216)
const updated=await custom(p=>p.name='Changed')
assert.notEqual(updated.emoji[0].key,e.key)
assert.equal(resolve(message,[updated]),undefined)
assert.equal(resolve(message,[updated,mirror]).key,e.key)
console.log('Verified',installed.length,'packs. Integrity, fallback, mirror, collision and rejection tests passed.')

import {phaseAt} from '../web/player.js'
assert.equal(phaseAt(360,1440),0.25)
assert.equal(phaseAt(1440,1440),0)
assert.equal(phaseAt(-360,1440),0.75)
assert.equal(phaseAt(360+1440*1000000000,1440),0.25)
for(const p of installed)for(const e of p.emoji)if(!e.files.gif)assert.deepEqual(formats(e),['png'])
for(const change of [p=>p.emoji[0].loopMs=0,p=>p.emoji[0].still=true,p=>p.notices={'../NOTICE.txt':p.emoji[0].files.png}])await assert.rejects(custom(change))

// Community images stay outside the Noodle Packs reader. Check that every
// indexed image is served from this repo and matches its recorded hash.
const {communityGroups}=await import('../web/community-emoji.js')
const {checked}=await import('../web/reader.js')
const groups=await communityGroups(checked,url=>fs.readFile(new URL(url)))
const originals=groups.flatMap(p=>p.emoji)
assert.equal(groups.length,29)
assert.equal(originals.length,11539)
assert.equal(new Set(originals.map(e=>e.key)).size,originals.length)
assert.equal(originals.filter(e=>e.animated).length,3643)
// A removed image must stay out even under an alternate filename.
const excludedImages=new Set(JSON.parse(await fs.readFile(new URL('./excluded-images.json',import.meta.url))))
for(const entry of originals){
 assert(!excludedImages.has(entry.files[entry.ext].sha256))
 assert(entry.original.startsWith(new URL('../web/originals/',import.meta.url).href))
 await checked(url=>fs.readFile(new URL(url)),entry.original,entry.files[entry.ext])
 assert.match(entry.files[entry.ext].sha256,/^[0-9a-f]{64}$/)
 assert(entry.files[entry.ext].bytes>0 && entry.files[entry.ext].bytes<=300000)
}
assert(originals.find(e=>e.id==='typingcat' && e.featured && e.animated))
console.log('Verified',originals.length,'community images in',groups.length,'folders.')
