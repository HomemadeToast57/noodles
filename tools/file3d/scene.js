// The 3D .noodle files on the homepage. Built into web/file3d.js by build.cjs.
import {BackSide,BoxGeometry,CanvasTexture,Color,DirectionalLight,ExtrudeGeometry,Group,Mesh,MeshBasicMaterial,MeshPhysicalMaterial,NeutralToneMapping,PCFShadowMap,PerspectiveCamera,PlaneGeometry,PMREMGenerator,Scene,Shape,SRGBColorSpace,TextureLoader,Vector3,WebGLRenderer} from 'three'

const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t
const ease=t=>1-(1-t)**3,spring=t=>t<=0?0:t>=1?1:1-Math.cos(t*Math.PI*2.4)*Math.exp(-5.4*t)*(1-t)
const gloss=(color,more)=>new MeshPhysicalMaterial({color,roughness:.32,clearcoat:1,clearcoatRoughness:.12,...more})

// Turns an emoji's own SVG path into the badge on its cover, centered on its 128 px canvas.
function outline(d,cx=64,cy=64){const s=new Shape,n=c=>c.match(/-?[\d.]+/g).map(Number).map((v,i)=>i%2?cy-v:v-cx)
 for(const [,k,r] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)){if(k==='M')s.moveTo(...n(r));if(k==='L')s.lineTo(...n(r));if(k==='Q')s.quadraticCurveTo(...n(r));if(k==='C')s.bezierCurveTo(...n(r));if(k==='Z')s.closePath()}
 return s}
const solid=(shape,depth,bevel,puff=bevel,steps=8)=>new ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelOffset:-bevel,bevelThickness:puff,bevelSegments:steps,curveSegments:20})
function sheet(w,h,r,cut=0){const s=new Shape,x=w/2;s.moveTo(-x+r,0);s.lineTo(x-r,0);s.quadraticCurveTo(x,0,x,r)
 if(cut){s.lineTo(x,h-cut-.08);s.quadraticCurveTo(x,h-cut,x-.06,h-cut+.06);s.lineTo(x-cut+.06,h-.06);s.quadraticCurveTo(x-cut,h,x-cut-.08,h)}
 else{s.lineTo(x,h-r);s.quadraticCurveTo(x,h,x-r,h)}
 s.lineTo(-x+r,h);s.quadraticCurveTo(-x,h,-x,h-r);s.lineTo(-x,r);s.quadraticCurveTo(-x,0,-x+r,0);return s}
const W=2.15,H=2.65,paper=sheet(W,H,.3,.62),fold=new Shape
fold.moveTo(-.02,.04);fold.lineTo(.5,.04);fold.quadraticCurveTo(.56,.05,.52,.1);fold.lineTo(.08,.56);fold.quadraticCurveTo(.03,.6,.02,.53);fold.quadraticCurveTo(-.02,.3,-.02,.04)
const shape={back:solid(paper,.08,.05,.05),cover:solid(paper,.12,.07,.07),flap:solid(fold,.03,.02,.02,4),label:new PlaneGeometry(1.9,1.9*200/1024)}

function picture(w,h,k,paint){const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.scale(k,k);paint(x,w,h);const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return new MeshBasicMaterial({map,transparent:true,toneMapped:false})}
function makeCard(w,h,draw){const g=new Group,slab=new Mesh(solid(sheet(w,h,.17),.05,.03,.03,5),gloss('#ffffff',{roughness:.5,emissive:'#ffffff',emissiveIntensity:.16}));slab.position.set(0,-h/2,-.05);slab.castShadow=true
 const print=new Mesh(new PlaneGeometry(w,h),picture(w,h,300,draw));print.position.z=.036;g.add(slab,print);g.visible=false;return g}

export async function mount(canvas,{behind,image,files,font,still=false}){
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap
 const scene=new Scene,camera=new PerspectiveCamera(28,1,.1,60),world=new Group;scene.add(world)
 // A small photo studio: a soft room with bright panels, only ever seen in the reflections.
 const room=new Scene;room.add(new Mesh(new BoxGeometry(20,20,20),new MeshBasicMaterial({color:new Color('#b9b2cf'),side:BackSide})))
 for(const [x,y,z,w,h,l] of [[0,9,2,12,8,7],[-9,2,4,.2,9,5],[9,1,3,.2,6,3],[0,2,9.5,7,2,2.4]]){const p=new Mesh(new BoxGeometry(w,y===9?.2:h,y===9?h:z===9.5?.2:6),new MeshBasicMaterial({color:new Color(l,l,l)}));p.position.set(x,y,z);room.add(p)}
 const pm=new PMREMGenerator(renderer);scene.environment=pm.fromScene(room,.03).texture;scene.environmentIntensity=.72;pm.dispose()
 const sun=new DirectionalLight('#fff',2.2);sun.position.set(-2.6,5,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03
 Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:16});scene.add(sun)

 // Text is drawn at 100 times its size, because canvases can't use tiny fonts everywhere. Long lines shrink to fit.
 const write=(x,lines,w)=>lines.forEach(([t,y,n,c,b])=>{x.save();x.scale(.01,.01);x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';x.font=`${b} ${n*100}px ${font}`;const wide=x.measureText(t).width/(w*100-16);if(wide>1)x.font=`${b} ${n*100/wide}px ${font}`;x.fillText(t,w*50,y*100);x.restore()})
 const quiet='#6b6675',black='#17151a',half=t=>{const words=t.split(' ');let best=1;for(let i=1;i<words.length;i++){const gap=n=>Math.abs(words.slice(0,n).join(' ').length-words.slice(n).join(' ').length);if(gap(i)<gap(best))best=i}return['“'+words.slice(0,best).join(' '),words.slice(best).join(' ')+'”']}
 const set=await Promise.all(files.map(async f=>{
  const pic=(await new TextureLoader().loadAsync(f.still)).image,g=new Group,front=new Group,[one,two]=half(f.alt)
  const back=new Mesh(shape.back,gloss(f.colors[1])),cover=new Mesh(shape.cover,gloss(f.colors[0])),flap=new Mesh(shape.flap,gloss(f.colors[3])),badge=new Mesh(solid(f.icon.map(d=>outline(d)),2,5,5,6),gloss(f.colors[2]))
  const label=new Mesh(shape.label,picture(1.024,.2,1000,x=>write(x,[[f.name+'.noodle',.104,.132,'#fff',700]],1.024)))
  back.position.z=-.2;flap.position.set(W/2-.62,H-.66,.17);badge.scale.setScalar(.0088);badge.position.set(0,1.42,.17);label.position.set(0,.52,.2)
  back.receiveShadow=cover.receiveShadow=true;front.add(cover,flap,badge,label);g.add(back,front);world.add(g)
  const cards=[
   {to:[-2.5,1.12,.1],turn:.3,tip:.08,at:.12,g:makeCard(1.3,.86,(x,w)=>write(x,[[f.name,.36,.36,black,700],['Name',.65,.165,quiet,600]],w))},
   {to:[2.52,1.06,.1],turn:-.3,tip:-.06,at:.18,g:makeCard(1.78,1.02,(x,w)=>write(x,[[one,.27,.225,black,650],[two,.51,.225,black,650],['Description',.81,.165,quiet,600]],w))},
   {to:[-2.22,-.72,.3],turn:.34,tip:-.07,at:.24,g:makeCard(1.2,1.34,(x,w)=>{x.drawImage(pic,.16,.1,.88,.88);write(x,[['Still',1.14,.165,quiet,600]],w)})},
   {to:[2.24,-.76,.3],turn:-.34,tip:.07,at:.3,g:makeCard(1.2,1.34,(x,w)=>{x.fillStyle=f.colors[0];x.beginPath();x.arc(.6,.54,.33,0,7);x.fill();x.fillStyle=x.strokeStyle='#fff';x.lineJoin='round';x.lineWidth=.07;x.beginPath();x.moveTo(.52,.41);x.lineTo(.74,.54);x.lineTo(.52,.67);x.closePath();x.fill();x.stroke();write(x,[['Animation',1.14,.165,quiet,600]],w)})}]
  cards.forEach(c=>world.add(c.g));return{g,back,front,cover,cards,skins:[cover,flap,badge,label].map(m=>m.material)}}))

 // Every file is built the same way. One shows at a time: it closes and slides off as the next slides in and opens.
 const star=new Group,at=new Vector3,edge=new Vector3,under=behind.getContext('2d'),N=set.length,near=i=>{const d=((i-place)%N+N*1.5)%N-N/2;return d};world.add(star)
 let place=0,goal=0,shown=0,open=0,opening=false,began=0,entered=null,last=0,frameId=0,on=false,wide=1,side=4,tx=0,ty=0,rx=0,ry=0,spin=0,spinV=0,held=null
 function pose(t){
  const arrive=still?1:entered===null?0:clamp((t-entered)/.9),a=spring(arrive),p=open,lift=ease(clamp(p/.55)),k=clamp((p-.12)/.6)
  set.forEach((f,i)=>{const d=near(i),n=Math.abs(d),mid=n<.002,reach=Math.min(n,1),o=mid?1:clamp((.8-n)*1.5)
   f.g.visible=o>.01&&(mid||arrive>.3);f.now=mid;f.g.position.set(d*side,mix(mix(-H/2,-2.42,mid?lift:0),-1.25,reach),-1.3*reach);f.g.scale.setScalar(mix(1.12,.98,mid?lift:0)*mix(1,.84,reach)*(mid?mix(.5,1,a):ease(clamp((arrive-.3)/.7))))
   f.g.rotation.set(mid?rx*1.3:0,mid?mix(-2.6,0,ease(arrive))+(ry+spin)*1.3:-clamp(d,-1,1)*.32,0);f.front.rotation.x=mid?spring(clamp(p/.6))*.36:0
   f.back.castShadow=f.cover.castShadow=n<.4;f.solid=o>.985;f.skins.forEach((m,j)=>{const see=!f.solid||j===3;if(m.transparent!==see){m.transparent=see;m.needsUpdate=true}m.opacity=f.solid?1:o})
   f.cards.forEach((q,j)=>{const c=mid?clamp((p-.12-q.at)/.6):0,s=spring(c);q.g.visible=c>.001;if(!q.g.visible)return
    q.g.position.set(q.to[0]*s*wide,mix(-1.1,q.to[1],s)+(still?0:Math.sin(t*1.5+(j+1)*1.9)*.045*c),mix(-.06,q.to[2],ease(clamp(c*1.6-.6))));q.g.scale.setScalar(mix(.6,1,wide*wide)*mix(.25,1,ease(c)));q.g.rotation.set(0,q.turn*s,q.tip*s)})})
  star.visible=k>.001;star.position.set(0,mix(-1.1,1.3,spring(k)),mix(-.06,.75,ease(clamp(k*1.6-.6))));star.scale.setScalar(mix(.25,1,ease(k)))
  world.rotation.set(.06,-.1,0)}
 function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);behind.width=canvas.width;behind.height=canvas.height;camera.aspect=w/h
  wide=clamp(.72+(camera.aspect-.9)*.7,.78,1);const need=Math.max(5.75,(wide*5+2.05)/camera.aspect),half=need*camera.aspect/2;side=Math.min(4,half+.3)
  camera.position.set(0,.15,need/2/Math.tan(camera.fov*Math.PI/360));camera.lookAt(0,-.06,0);camera.updateProjectionMatrix();if(!on)draw(performance.now()/1000)}
 // The emoji is the page's own animated image, so it keeps time with every other copy. It sits between two layers:
 // the open file's back cover is drawn first and copied to the canvas behind it, then everything else is drawn over it.
 function draw(t){pose(t);const w=canvas.clientWidth,h=canvas.clientHeight,all=[];set.forEach(f=>{all.push([f.g,f.g.visible],...f.cards.map(c=>[c.g,c.g.visible]))})
  set.forEach(f=>{f.front.visible=false;f.back.visible=true;f.g.visible=f.g.visible&&f.now;f.cards.forEach(c=>{c.g.visible=false})});renderer.render(scene,camera);under.clearRect(0,0,behind.width,behind.height);under.drawImage(canvas,0,0)
  all.forEach(([g,v])=>{g.visible=v});set.forEach(f=>{f.front.visible=true;f.back.visible=f.solid&&!f.now});renderer.render(scene,camera)
  star.getWorldPosition(at);edge.copy(at);edge.y+=1.1*star.scale.y;at.project(camera);edge.project(camera);const s=(edge.y-at.y)*h
  image.style.visibility=star.visible?'visible':'hidden';image.style.width=image.style.height=s+'px'
  image.style.transform=`translate(${(at.x+1)/2*w-s/2}px,${(1-at.y)/2*h-s/2}px) perspective(1200px) rotateY(${world.rotation.y}rad)`}
 function tick(ms){frameId=requestAnimationFrame(tick);const t=ms/1000,dt=Math.min(.05,t-last||.016);last=t
  if(goal!==place){opening=false;open=Math.max(0,open-dt/.4);if(!open){place+=(goal-place)*(1-Math.exp(-dt*8.5));if(Math.abs(goal-place)<.004){place=goal;arrived();opening=true;began=t}}}
  else if(opening)open=clamp(Math.max(0,t-began)/1.5)
  rx+=(ty*.16-rx)*Math.min(1,dt*6);ry+=(tx*.24-ry)*Math.min(1,dt*6)
  if(!held){spinV+=(-spin*22-spinV*5.5)*dt;spin+=spinV*dt}draw(t)}
 const index=()=>((goal%N)+N)%N;function arrived(){shown=index();image.dispatchEvent(new CustomEvent('file',{detail:shown}))}
 size();new ResizeObserver(size).observe(canvas);if(still){open=1;draw(0)}
 return{
  play(){if(still||entered!==null)return;const t=performance.now()/1000;entered=t;opening=true;began=t+.75},
  go(by){goal+=by;if(still){place=goal;arrived();draw(0)}else if(entered===null)this.play();return index()},
  run(yes){if(still||yes===on)return;on=yes;cancelAnimationFrame(frameId);if(yes){last=performance.now()/1000;frameId=requestAnimationFrame(tick)}},
  look(x,y){tx=clamp(x,-.5,.5);ty=clamp(y,-.5,.5)},
  grab(x){held={x}},drag(x){if(held)spin=Math.tanh((x-held.x)/150)*.1},drop(){held=null},
  settle(){this.run(false);still=true;open=1;rx=ry=spin=0;if(place!==goal){place=goal;arrived()}draw(0)}
 }}
