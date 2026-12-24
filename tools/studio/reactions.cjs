// Original Noodles Studio reactions. Draw each pose on a transparent 128 px canvas.
// Install sharp, then run "node reactions.cjs". Output strips run from top to bottom.
const sharp=require('sharp'),fs=require('fs')
const ink='#232037', white='#fff', sun='#ffcd21',red='#ff3049',mint='#00dfad',blue='#3f64fc'
const {PI,sin,cos,max}=Math
const group=(x,y,art,r=0,z=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})">${art}</g>`
const path=(d,f='none',s='none',w=0)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const rect=(x,y,w,h,f,r=0,s='none',b=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${b}"/>`
const oval=(x,y,r,f,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}"/>`
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const art={
 'typing':a=>rect(4,24,120,74,'#898fac',36)+path('M30 88L19 114L59 93','#898fac')+many(3,i=>oval(36+28*i,62-12*max(0,sin(a-i)),10,white)),
 'rainbow-spinner':a=>many(10,i=>group(64,64,rect(-7,-59,14,36,'hsl('+36*i+',92%,54%)',7),36*i+a*180/PI)),
 'progress':a=>rect(4,42,120,44,ink,11)+rect(9,47,110,34,white,7)+rect(13,51,7+95*(.5-.5*cos(a)),26,mint,5),
 'confetti':a=>many(38,i=>group(9+((i*43)%111)+4*sin(a+i),10+(i*19+a*54/PI)%108,rect(-4,-7,8,15,[red,blue,sun,mint,'#f856d5'][i%5],2),i*38+a*180/PI,.65+.32*cos(a*3+i)))
}
;(async()=>{
fs.mkdirSync('strips',{recursive:true})
for(const [key,draw] of Object.entries(art)){
 const rows=[]
 for(let i=0;i<40;i++){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round">${draw(i*PI/20)}</svg>`
 rows.push({input:await sharp(Buffer.from(svg)).resize(128).png().toBuffer(),top:i*128,left:0})
 }
 await sharp({create:{width:128,height:5120,channels:4,background:'#0000'}}).composite(rows).png().toFile('strips/'+key+'.png')
}
})()
