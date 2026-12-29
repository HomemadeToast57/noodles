// One small search record per archive. The original path keeps old favorites
// and curated lists stable even when a filename needs a legal Core name.
export async function communityGroups(load){
 const root=new URL('libraries/',import.meta.url)
 const data=await load(new URL('imports.json',root).href,4_000_000)
 const {groups,picks}=JSON.parse(new TextDecoder().decode(data))
 const order=Object.keys(picks),categories=new Map()
 for(const {name,folder,files} of groups){
  if(!categories.has(name))categories.set(name,{name,emoji:[],author:'Community',external:true})
  const library=new URL(folder+'/',root)
  for(const [file,ext,bytes,sha256,animated,id,alt,size,digest,preview] of files){
   const path=name+'/'+file,pick=picks[path],tags=pick?.slice(1)||[]
   const previous=file.slice(0,file.lastIndexOf('.'))
   if(previous!==id)tags.push(previous.toLowerCase())
   if(/cat|parrot|piggies/i.test(name))tags.push('animals')
   if(['Scrabble Letters','Regional Indicator'].includes(name)||/^(lgtm|brb|thanks|thankyou|fyi|lol|yes|no|omg|tldr|ditto|ooo|wtf|ok|approved|this|done|gg)$/.test(id))tags.push('text')
   if(name==='Logo')tags.push('tech')
   if(name==='Party Parrot')tags.push('party')
   const original=new URL('originals/'+sha256.slice(0,2)+'/'+sha256+'.'+ext,import.meta.url).href
   categories.get(name).emoji.push({
    key:'community:'+path,id,alt,tags,original,ext,animated:!!animated,files:{[ext]:{bytes,sha256}},
    href:new URL(id+'.noodle',library).href,archive:{bytes:size,sha256:digest},preview,
    author:'Community',featured:!!pick,rank:pick?order.indexOf(path)-order.length:0
   })
  }
 }
 return [...categories.values()]
}
