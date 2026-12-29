// Check the published discovery files against the local build without a network.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const base='https://usenoodles.dev'
const read=file=>readFileSync(new URL('../web/'+file,import.meta.url),'utf8')
assert.match(read('robots.txt'),/^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/usenoodles\.dev\/sitemap\.xml\s*$/)
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
assert.equal(new Set(urls).size,5)
const titles=new Set()
for(const url of urls){
 const u=new URL(url)
 assert.equal(u.origin,base)
 assert(!u.hash&&!u.search)
 const html=read(u.pathname==='/'?'index.html':u.pathname.slice(1))
 const head=html.split('<body')[0]
 assert(head.includes('rel="canonical" href="'+url+'"'))
 assert(head.includes('rel="describedby" href="'+base+'/llms.txt"'))
 const data=JSON.parse(head.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
 assert.equal(data.url,url)
 assert.equal(data.description,head.match(/<meta name="description" content="([^"]+)"/)[1])
 titles.add(head.match(/<title>([^<]+)<\/title>/)[1])
}
assert.equal(titles.size,urls.length)
const index=read('llms.txt'),full=read('llms-full.txt')
assert(index.startsWith('# Noodles\n\n> '))
assert(index.includes(base+'/llms-full.txt'))
assert(!full.includes('<!--'))
const docs=read('docs.html')
const ids=Array.from(docs.matchAll(/<article id="([a-z]+)"/g),match=>match[1])
assert(ids.includes('core')&&ids.includes('libraries')&&ids.includes('agents'))
for(const id of ids){
 const file='docs/'+id+'.md'
 assert(index.includes(base+'/'+file))
 assert(full.includes(read(file).trim()))
}
for(const link of (index+'\n'+full).matchAll(/\[[^\]\n]+\]\((https?:\/\/[^)]+)\)/g)){
 const u=new URL(link[1])
 if(u.origin===base)assert(existsSync(new URL('../web'+u.pathname,import.meta.url)),u.href)
}
console.log('Verified metadata for',urls.length,'pages and',ids.length,'guides in both text files.')
