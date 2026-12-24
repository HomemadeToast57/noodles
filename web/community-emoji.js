// Community images served from web/originals, named by SHA-256. This is
// separate from the Noodle Packs protocol.
const picks=new Map([
 ['Random/typingcat.gif',['A cat typing on a laptop','animals','work']],
 ['Random/alert.gif',['Flashing red siren','siren','work']],
 ['Random/this-is-fine-fire.gif',['Dog surrounded by flames','thisisfine','awkward']],
 ['Random/dumpster-fire.gif',['A dumpster on fire','work']],
 ['Random/bananadance.gif',['A dancing banana','food','party']],
 ['Random/mic-drop.gif',['Hand dropping a microphone','party']],
 ['Random/done.jpg',['Red done stamp','done-stamp','work','text']],
 ['Meme/excuseme.gif',['A surprised double take','awkward']],
 ['Random/mild-panic-intensifies.gif',['A face sweating in panic','awkward']],
 ['Random/99.png',['Double underlined red 99','red_99_double_underline','text']],
 ['Random/shaking-fist-dark-mode.gif',['A face shaking its fist','shaking-fist']],
 ['Random/candycane.png',['A candy cane','food']]
])
const order=[...picks.keys()]
export async function communityGroups(checked,load){
 const url=new URL('community-emoji.json',import.meta.url)
 const data=await checked(load,url.href,{bytes:1149856,sha256:'605ac4c9a8eaef6481ea85a075f0ef1756e65dca9a83811ec8be87b75d67b8f8'})
 const index=JSON.parse(new TextDecoder().decode(data))
 return Object.entries(index).map(([name,files])=>{
  const emoji=files.map(([file,ext,bytes,sha256,animated])=>{
   const path=name+'/'+file,id=file.slice(0,file.lastIndexOf('.')),pick=picks.get(path)
   const alt=pick?.[0]||id.replace(/[-_]+/g,' ').trim()||'Emoji'
   const tags=pick?.slice(1)||[]
   if(/cat|parrot|piggies/i.test(name))tags.push('animals')
   if(['Scrabble Letters','Regional Indicator'].includes(name)||/^(lgtm|brb|thanks|thankyou|fyi|lol|yes|no|omg|tldr|ditto|ooo|wtf|ok|approved|this|done|gg)$/.test(id))tags.push('text')
   if(name==='Logo')tags.push('tech')
   if(name==='Party Parrot')tags.push('party')
   const original=new URL('originals/'+sha256.slice(0,2)+'/'+sha256+'.'+ext,import.meta.url).href
   return {key:'community:'+path,id,alt,tags,original,ext,animated,files:{[ext]:{bytes,sha256}},
    author:'Community',featured:!!pick,rank:pick?order.indexOf(path)-order.length:0}
  })
  return {name,emoji,author:'Community',external:true}
 })
}
