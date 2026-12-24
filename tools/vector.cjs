// Compile corresponding vector poses to declarative SMIL tracks.
const render=require('./draw.cjs')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const record=buf=>({bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex')})
const encode=o=>Buffer.from(JSON.stringify(o)+'\n')
const round=s=>s.replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/ig,x=>String(+Number(x).toFixed(3)))
const moving=xs=>xs.some(x=>x!==xs[0])
const animation=(name,track,type)=>'<animate'+(type?'Transform type="'+type+'"':'')+' attributeName="'+name+'" dur="1440ms" repeatCount="indefinite" values="'+track.join(';')+'"/>'
function compile(id){
 const samples=Array.from({length:37},(_,i)=>render(id,i*Math.PI/18).match(/<[^>]+>/g))
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round">']
 for(let i=0;i<samples[0].length;i++){
  const items=samples.map(pose=>pose[i])
  if(items[0]==='</g>'){out.push('</g>'.repeat(4));continue}
  if(items[0].startsWith('<g ')){
   const transforms=items.map(it=>Array.from(it.matchAll(/(translate|rotate|scale)\(([^)]+)\)/g)))
   for(let j=0;j<4;j++){
    const type=transforms[0][j][1],track=transforms.map(parts=>round(parts[j][2]))
    out.push('<g transform="'+type+'('+track[0]+')">')
    if(moving(track))out.push(animation('transform',track,type))
   }
   continue
  }
  const name=items[0].match(/^<(\w+)/)[1]
  const attrs=items.map(it=>Object.fromEntries([...it.matchAll(/([\w-]+)="([^"]+)"/g)].map(x=>[x[1],x[2]])))
  let tracks='',tag='<'+name
  for(const key of Object.keys(attrs[0])){
   const values=attrs.map(a=>['fill','stroke'].includes(key)?a[key]:round(a[key]))
   tag+=' '+key+'="'+values[0]+'"'
   if(moving(values))tracks+=animation(key,values)
  }
  out.push(tag+(tracks?'>'+tracks+'</'+name+'>':'/>'))
 }
 return Buffer.from(out.join('')+'</svg>\n')
}
const catalog=JSON.parse(fs.readFileSync('repository/index.json'))
for(const ref of catalog.packs){
 const file=path.join('repository',ref.path),pack=JSON.parse(fs.readFileSync(file))
 for(const e of pack.emoji){
  const svg=compile(e.id)
  if(svg.length>65536)throw Error('Large SVG')
  e.files.svg=record(svg)
  fs.writeFileSync(path.join(path.dirname(file),e.id+'.svg'),svg)
 }
 const newPack=encode(pack)
 fs.writeFileSync(file,newPack);Object.assign(ref,record(newPack))
}
fs.writeFileSync('repository/index.json',encode(catalog))
fs.writeFileSync('examples/message.json',JSON.stringify({version:1,pack:catalog.packs[0].sha256,id:'dance',text:':dance:'},null,2)+'\n')
fs.copyFileSync('repository/moods/1/dance.svg','examples/input/dance.svg')
