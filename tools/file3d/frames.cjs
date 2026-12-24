// Draws every frame of a Moods emoji from its SVG at 320 px, for large copies on the homepage. art.py packs them.
// NODE_PATH=<folder with playwright> node tools/file3d/frames.cjs <chromium> <output folder> hype love ...
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),[,,exe,out,...names]=process.argv,FRAMES=48,SIZE=320
;(async()=>{const b=await chromium.launch({executablePath:exe}),p=await b.newPage({viewport:{width:SIZE,height:SIZE}})
for(const name of names){const svg=fs.readFileSync(path.join(__dirname,'../../repository/moods/1',name+'.svg'),'utf8');fs.mkdirSync(path.join(out,name),{recursive:true})
 for(let i=0;i<FRAMES;i++){const url=await p.evaluate(async({svg,at,SIZE})=>{const d=new DOMParser().parseFromString(svg,'image/svg+xml')
   d.querySelectorAll('animate,animateTransform').forEach(a=>{const all=a.getAttribute('values').split(';').map(v=>v.trim().split(/[ ,]+/).map(Number)),x=at*(all.length-1),n=Math.floor(x),v=all[n].map((q,k)=>q+(all[Math.min(n+1,all.length-1)][k]-q)*(x-n)).join(' '),to=a.getAttribute('attributeName');a.parentNode.setAttribute(to,to==='transform'?`${a.getAttribute('type')}(${v})`:v);a.remove()})
   d.documentElement.setAttribute('width',SIZE);d.documentElement.setAttribute('height',SIZE);const m=new Image;m.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(d));await m.decode()
   const c=document.createElement('canvas');c.width=c.height=SIZE;c.getContext('2d').drawImage(m,0,0,SIZE,SIZE);return c.toDataURL()},{svg,at:i/FRAMES,SIZE})
  fs.writeFileSync(path.join(out,name,String(i).padStart(2,'0')+'.png'),Buffer.from(url.split(',')[1],'base64'))}}
await b.close()})()
