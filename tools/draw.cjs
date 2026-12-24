// Original frame artwork. Run with Node and sharp installed, then run pack.py.
const fs=require('fs')
const smooth=process.env.NOODLE_SMOOTH==='1', count=smooth?87:36, dir=smooth?'frames/smooth/':'frames/'
if(require.main===module)fs.mkdirSync(dir,{recursive:true})
const ink='#221c20',white='#fffdf5',yellow='#ffdc38',red='#ff5b44',pink='#ff87bc',blue='#6fbcff',green='#a2eb69',lilac='#b09aff',orange='#ff933d',mint='#68ebc6'
const {sin,cos,PI,abs,max}=Math
const outline=f=>({[yellow]:'#eda90e',[pink]:'#e44785',[green]:'#4ebc52',[mint]:'#18b79e',[lilac]:'#8261e8',[orange]:'#f16921',[blue]:'#368eeb',[white]:'#858ba2',[red]:'#ee3e38','#ff7089':'#e94367','#ff6437':'#ee3e38','#71e2ff':'#47adb8'}[f]||ink)
const path=(d,f='none',w=5,s=outline(f))=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${f==="none"||f===ink?w:0.59*w}"/>`
const oval=(x,y,rx,ry,f=ink,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${outline(f)}" stroke-width="${f==="none"||f===ink?w:0.59*w}"/>`
const group=(body,x=0,y=0,r=0,s=1,h=s)=>`<g transform="translate(${64+x} ${64+y}) rotate(${r}) scale(${s} ${h}) translate(-64 -64)">${body}</g>`
const star=(x,y,s=1,f=yellow)=>group(path('M64 46Q66 61 78 64Q66 66 64 82Q62 67 50 64Q62 61 64 46Z',f,4),x-64,y-64,0,s)
const eyes=(x=64,y=60,b=1,d=15)=>[-1,1].map(i=>oval(x+i*d,y,5,Math.max(2,10*b))).join('')
const smile=(y=69)=>path(`M52 ${y}q12 17 24 0`)
const grin=path('M43 68Q61 73 85 68C83 98 46 98 43 68Z',ink,3)+path('M52 83Q63 73 76 83Q64 93 52 83',pink,0)
const blush=oval(34,69,8,5,'#ff8376')+oval(94,69,8,5,'#ff8376')
const heart=(x,y,s,c=pink)=>group(path('M64 110C57 108 10 78 10 47C10 15 46 8 64 34C82 8 118 15 118 47C118 78 71 108 64 110Z',c,5.5),x-64,y-64,0,s)
const ray=(x,y,r)=>group(path('M64 51V65', 'none',6),x-64,y-64,r)
function draw(id,a){
 let t=sin(a),u=cos(a),j=sin(a*2),b=abs(t),blink=1-.81*Math.exp(-22*(1+u))
 let face=eyes(64,54,blink)+smile(68), sky=star(105,25,.66+.2*t)+star(18,92,.53-.18*t,white)
 let circle=(c=yellow)=>oval(64,64,48,48,c,5.5)
 switch(id){
 case 'hype':return group(path('M60 13Q68 4 75 19L85 39L111 44Q127 47 115 60L96 77L99 103Q100 119 85 111L63 99L39 111Q24 118 27 101L31 77L11 57Q1 44 19 42L43 39Z',yellow,5.5)+eyes(64,57,blink,13)+grin+blush,0,-4*b,10*t,.95+.03*b)+sky
 case 'love':return group(heart(64,66,1,'#ff7089')+eyes(64,57,blink)+smile(69)+path('M22 45Q24 32 36 32','none',6,white),0,1, -9+6*t,.9+.13*b)+star(104,20,.63-.17*j)
 case 'side-eye':return group([40,88].map(x=>oval(x,65,27,39,white,5)+oval(x+11*Math.tanh(4*t+1),68,14,23)+oval(x+11*Math.tanh(4*t+1)+4,58,4,6,white)).join(''),0,0,-8,1,.94+.06*u)
 case 'melt':return group(path('M26 78C24 51 31 21 63 21C97 21 104 46 104 77Q126 86 115 95Q111 100 91 98C102 110 66 115 52 102C27 111 9 105 17 97C-3 91 17 79 26 78Z',blue)+eyes(64,60+7*t,blink)+path(`M52 ${77+6*t}q6 -6 12 0t12 0`),0,6*t,-4,.95+.07*t,1-.13*t)
 case 'crush':return group(circle(yellow)+heart(42,54,.36,red)+heart(86,54,.36,red)+grin,0,3*j,12*t)
 case 'sob':return group(circle(lilac)+path('M28 56L52 51M76 51L100 56')+oval(64,80,10,16)+[31,83].map(x=>path(`M${x} 56q8 -5 16 -1v54q-9 9 -16 0Z`,'#71e2ff',3.8)+path(`M${x+6} ${65+8*t}v19`,'none',4,white)).join(''),0,4*j,6*t,.96)
 case 'cool':return group(circle(mint)+path('M14 45H114L107 65Q86 85 69 61L64 53L58 61Q39 85 21 65Z',ink)+path('M42 49L32 62M92 49L82 62','none',5,white)+path('M54 84Q71 92 82 76'),0,2*j,-9+6*t)+star(98,32,.7+.27*u,white)
 case 'panic':return group(circle(orange)+[43,85].map(x=>oval(x,55,17,21,white,4)+oval(x+3*j,56,5,9)).join('')+oval(64,91,12,11+4*t),3*j,3*t,6*j,.94)+path('M105 8Q81 41 104 42Q123 40 105 8Z',blue,4)
 case 'fire':return group(path('M55 8C87 22 99 38 95 57Q105 54 109 42C136 137 12 140 14 77C15 60 25 48 31 32Q43 43 41 55Q62 40 55 8Z','#ff6437')+path('M45 90Q60 74 60 54C107 94 77 110 62 109Q43 109 45 90',yellow,0)+eyes(64,74,blink,19)+smile(87),0,3*j,8*t,.98-.05*j,.94+.05*j)
 case 'bloom':return group(Array.from({length:8},(_,i)=>group(oval(64,32,16,23,pink,4.6),0,0,i*45)).join('')+oval(64,64,31,31,yellow,5)+group(face,0,1,0,.68),0,1,18*t,.98+.045*j)
 case 'brain-fog':return group(path('M27 95C-1 92 1 52 24 52Q16 24 45 29C58 1 96 15 94 40Q126 35 115 68Q130 103 83 98Q65 117 45 96Z',white)+eyes(64,64,blink)+path('M59 80h10'),0,7*t,-6*u,.96)+oval(23,109+4*u,7,6,white,4)
 case 'rip':return group(path('M38 83Q10 79 14 51C19 -4 111 -1 114 51Q118 79 90 83L90 103Q64 113 38 103Z',white)+oval(43,58,14,17)+oval(85,58,14,17)+path('M60 82L64 74L68 82Z M55 95V104M73 95V104',ink,4),0,6*t,11*u)+sky
 case 'ship-it':return group(path('M45 58Q17 62 21 96L45 84M83 58Q111 62 107 96L83 84',red)+path(`M51 84Q52 ${108+7*j} 64 ${116+4*j}Q78 109 77 84Z`,orange)+path('M41 87Q29 35 64 9Q99 35 87 87Z',white)+path('M45 34Q52 18 64 9Q76 18 83 34Z',red,4)+oval(64,58,12,12,blue,5),4*t,-4*t,39+4*j,1.08)+star(19,31,.62+.18*j)
 case 'done':return group(oval(64,64,50,50,green,5)+path('M33 62L55 85L95 43','none',15),0,2*j,10*t,.9+.13*b)+sky
 case 'coffee':return group(path('M82 46C133 26 130 89 91 86',white)+path('M17 40H98V66Q94 106 57 106Q21 106 17 66Z',orange)+oval(57,40,40,10,'#663626',5)+group(face,-6,16,0,.73),0,3*j,6*t)+[42,63].map(x=>path(`M${x} 23q${10*t} -5 0 -16`,'none',5)).join('')
 case 'nope':return group(circle(red)+path('M44 44L84 84M84 44L44 84','none',14,white),6*j,1.8*cos(2*a),j*13)
 case 'zap':return group(path('M66 12L22 61Q15 70 30 70H52L39 108Q36 125 51 114L108 53Q114 44 103 44H79L92 15Q95 8 84 8Z',yellow,6),3*j,3*t,9*t,.95)+sky
 case 'waiting':return group(path('M33 20Q32 52 57 64Q32 76 33 108H95Q96 76 71 64Q96 52 95 20Z',white)+path('M40 30H88Q84 50 64 58Q44 49 40 30M40 103L64 85L88 103Z',lilac,0)+path('M27 17H101M27 111H101','none',11)+oval(64,72+9*j,3,4,lilac),0,0,180*(a/2/PI-sin(a)/2/PI))
 case 'tiny-win':return group(path('M47 33H12Q11 71 49 71M81 33H116Q117 71 79 71M62 68V101M44 103H84','none',9)+path('M29 20H99Q99 84 64 84Q29 84 29 20Z',yellow)+group(face,0,-9,0,.78)+path('M38 99H90V112H38Z',orange),0,4*j,9*t,.94)+sky
 case 'lurk':return group(path('M17 108V60C17 -4 111 -4 111 60V108Q105 117 88 99Q74 122 59 100Q44 119 33 100Q19 119 17 108Z',white)+eyes(65+13*t,56,blink)+oval(65+13*t,74,5,7),0,6*u,6*t)
 case 'party':return group(path('M13 107L35 40L87 91L22 115Q9 120 13 107Z',pink)+path('M25 79L49 102M33 58L70 93','none',9,yellow)+group(oval(61,65,36,13,lilac,5),0,0,44)+path(`M58 60q28 -49 52 ${-35+10*j}M72 70q23 -14 43 0M51 50Q41 26 60 11`,'none',6),0,3*t,4*t,.95)+star(89,21,.7+.2*t)+oval(110,51,8,8,green,3)+oval(21,25+5*t,7,7,blue,3)
 case 'disco':return group(circle(lilac)+path('M16 64H112M24 39Q64 49 104 39M24 89Q64 79 104 89M64 16V112M64 16C28 26 28 102 64 112C100 102 100 26 64 16','none',4)+path('M45 48H60V60H42Z M69 68H86L83 79H69Z',white,0),0,4*u,15*t)+star(98,30,.9+.24*j,white)+star(23,89,.78-.2*j)
 case 'ramen':return group(path('M44 59Q29 39 48 21M64 59Q49 39 68 21M84 59Q69 39 88 21','none',10,yellow)+path('M42 21L104 7M44 25L111 19','none',5)+path('M12 53H116Q110 96 81 101L80 111H48L47 101Q18 96 12 53Z',red)+group(face,0,13,0,.73),0,4*t,7*t)
 case 'dance':{let d=`M19 ${90+9*j}C${27+19*t} 36 ${49+18*t} 44 61 78S${103+10*t} 85 97 ${35+5*u}`;return path(d,'none',30,outline(yellow))+path(d,'none',24,yellow)+oval(94,35+5*u,22,21,yellow,5)+group(face,30,-28+5*u,9*t,.49)+ray(61,26,-35)+ray(50,37,-64)}
 }
}
module.exports=(id,a)=>group(draw(id,a),0,0,0,['ship-it','waiting','ramen','dance'].includes(id)?.9:1)
if(require.main===module)(async()=>{const sharp=require('sharp');for(let id of process.argv.slice(2))for(let f=0;f<count;f++){
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128"><g stroke-linecap="round" stroke-linejoin="round">${group(draw(id,2*PI*f/count),0,0,0,['ship-it','waiting','ramen','dance'].includes(id)?.9:1)}</g></svg>`
await sharp(Buffer.from(svg)).resize(128).png().toFile(dir+id+f+'.png')
}})()
