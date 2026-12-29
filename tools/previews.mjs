// The gallery's private cache. No changes to index.json or to the archives.
// Store byte positions from the Core reader, never assume a ZIP member order.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {inspect} from '../web/core.js'
import {popularKeys} from '../web/popular.js'

const root=new URL('../web/libraries/',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL(name,root)))
const write=(name,value)=>writeFileSync(new URL(name,root),JSON.stringify(value)+'\n')
const sha=data=>createHash('sha256').update(data).digest('hex')
const gallery=read('gallery.json'),imports=read('imports.json')
const popular=new Set(popularKeys)
mkdirSync(new URL('previews/',root),{recursive:true})
// Load only the small lookup for Popular on first paint. Group the rest
// in browsing order so scrolling shares a lookup across neighboring tiles.
const pages=[{}]
let next=0
function index(key,path,name,alt,animated,hash){
 const data=new Uint8Array(readFileSync(new URL(path+'/'+name+'.noodle',root)))
 const item=inspect(data)
 if(hash!==sha(data)||item.name!==name||item.alt!==alt||!!item.animation!==animated)
  throw Error('Unexpected archive for '+key)
 const page=popular.has(key)?0:1+Math.floor(next++/128)
 const part=bytes=>[bytes.byteOffset-data.byteOffset,bytes.byteLength,sha(bytes)]
 const row={png:part(item.still)}
 if(item.animation)row.webp=part(item.animation)
 pages[page]??={}
 pages[page][hash]=row
 return page
}
for(const group of gallery)if(group.visible)for(const e of group.emoji){
 e.preview=index(group.slug+'/'+e.id,group.slug,e.id,e.alt,e.animated,e.archive.sha256)
}
for(const {folder,name,files} of imports.groups)for(const row of files){
 const [file,,,,animated,id,alt,,hash]=row
 row[9]=index(name+'/'+file,folder,id,alt,!!animated,hash)
}
pages.forEach((page,i)=>write('previews/'+i+'.json',page))
write('gallery.json',gallery)
write('imports.json',imports)
console.log('Indexed',next+Object.keys(pages[0]).length,'gallery previews')
