import {gestures} from './mobile.js'
import {populate,mask,stamps} from './extras.js'
import {rating,satisfaction,nasalPair,coating,noseStrip} from './care.js'
import {mound,suitable} from './skin.js'
import {jaw,catchPoint,tension} from './tweezers.js'
import {begin,expose,advanceRelease} from './release.js'
import {plug,extract,advance,cancel} from './extraction.js'
import {surface} from './surface.js'
import {liquid} from './blood.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import './style.css'
import studio from './studio.html?raw'

// Keep the existing Vite entry page and mount the complete game UI here.
document.body.innerHTML=studio
document.querySelector('meta[name="viewport"]').content='width=device-width, initial-scale=1, viewport-fit=cover'
const $=s=>document.querySelector(s), V=(...a)=>new T.Vector3(...a), Z=V(0,0,1), G=()=>new T.Group(),rand=Math.random
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.2,1600),head=G(),sites=G(),tool=G()
scene.add(head,tool);head.add(sites)
renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1.4:2))
renderer.toneMapping=T.ACESFilmicToneMapping
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.56
for(let [x,y,z,c,p] of [[-3,5,4,0xffead6,2],[3,1,3,0xdffaff,.8],[2,3,-4,0xc9fff5,3]]){
 let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
 let m=new T.Mesh(geo,mat.isMaterial?mat:new T.MeshStandardMaterial({color:mat}));m.position.set(x,y,z);parent.add(m);return m
}
function line(parent,pts,r,mat){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6),mat)}
const names=['Vacuum','Tweezers','Loop Extractor','Lancet','Scalpel','Gauze','Antiseptic','Aloe Gel','Clay Mask','Nose Strip','Salicylic Acid','Zinc','Retinoid','Kiss'],tips=['Hold on one pore for 1 second','Pinch hairs, blackheads or opened milia and drag','Whiteheads and opened pustules','Open pustules and milia','Deep cysts only','Blot or smear fluid','Clean open pores','Calm treated skin','Brush on clay · Wipe with gauze','Click the nose to apply and peel','Brush over clogged pores to soften plugs','Brush zinc over scar discoloration','Smooth pitted scars and soften plugs','Tap anywhere on skin · +5 satisfaction']
let active=0,face,spots=[],score=90,pain=0,done=0,clean=0,injuries=0,hurt=0,side=1,hold=null,orbit=false,hover=null,ac,muted=false,jaws=[]
const coat=coating()
let strip=null,totalPain=0,seconds=0,started=false
const keys='1234567890SZRK'
let monster=false,scars=[],marks=[],bonus=0,stamp,dirty=true
const surfaceMap=mask()
$('#mode').onclick=()=>{
 if(started&&!confirm('Start a new session in the other mode?'))return
 monster=!monster
 $('#mode').classList.toggle('active',monster)
 $('#mode').textContent=monster?'Pimple Monster · 4×':'Pimple Monster'
 if(face)reset()
}
const metal=new T.MeshStandardMaterial({color:0xd5e4e4,metalness:.97,roughness:.21}),mint=0x91cbbd
function releaseVacuum(){
 const s=hold?.vacuum
 if(!s)return
 if(s.pulling&&s.age<1){
  advance(s,Math.max(0,(performance.now()-s.started)/1000-s.age),complete)
  cancel(s)
 }
 hold.seen.delete(s);hold.vacuum=null
 $('#hint').textContent='Vacuum · Hold on one pore for 1 second'
}
let grip=null
function dropGrip(){
 if(!grip)return
 const {s,item,free}=grip
 if(free){
  item.removeFromParent();item.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 }else item.position.copy(grip.home)
 grip=null;hover=null;tool.visible=false
}
function select(n){
 dropGrip()
 releaseVacuum()
 tool.visible=false;
 active=n;hold=null;tool.clear();jaws=[]
 document.querySelectorAll('#tools button').forEach((b,i)=>b.classList.toggle('active',i===n))
 $('#hint').textContent=names[n]+' · '+tips[n]
 let shaft=G();tool.add(shaft);shaft.rotation.y=.59
 function rod(z,h,a,b,m){let o=mesh(shaft,new T.CylinderGeometry(b,a,h,32),m,0,0,z+h/2);o.rotation.x=Math.PI/2;return o}
 if(n===9||n===13){mesh(tool,new T.TorusGeometry(2,.09,8,30),mint);return}
 if(n===8){
  mesh(shaft,new T.BoxGeometry(10,2,7),0x9eac86,0,0,3.5)
  mesh(shaft,new T.BoxGeometry(10,2.3,6),metal,0,0,10)
  rod(13,45,2.4,2,0xd3bc99);return
 }
 if(n===1)for(let sign of [-1,1]){
  let j=G();shaft.add(j);jaws.push(j);j.position.z=72
  mesh(j,jaw(sign),metal)
  for(let i=0;i<18;i++)mesh(j,new T.BoxGeometry(.08,2.55,.21),metal,sign*(1.52-i*.014),0,-42+i*.72)
 }else if(n===2){
 mesh(tool,new T.TorusGeometry(1.65,.24,10,48),metal,0,0,.24)
 line(shaft,[V(1.45,0,.9),V(1,0,4),V(0,0,11)],.36,metal)
 }else if(n===3)rod(0,12,.02,.4,metal)
 else if(n===4){
 let shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(14,4);shape.lineTo(14,0);shape.closePath()
 let blade=mesh(shaft,new T.ExtrudeGeometry(shape,{depth:.19,bevelThickness:.06,bevelSize:.06}),metal);blade.rotation.y=-Math.PI/2
 }else if(n===5){for(let i=0;i<5;i++)mesh(shaft,new T.BoxGeometry(13,13,1),0xfffaf2,0,0,4+i).rotation.z=i*.04;return}
 else if(n===0){
  const glass=new T.MeshPhysicalMaterial({color:0xc2eff2,transparent:true,opacity:.135,roughness:.16,depthWrite:false,side:T.DoubleSide})
  const nozzle=mesh(shaft,new T.CylinderGeometry(2.9,2,9,48,1,true),glass,0,0,4.5)
  nozzle.rotation.x=Math.PI/2
  mesh(tool,new T.TorusGeometry(2,.078,10,48),glass)
  rod(9,3,3,4,metal)
 }
 else {rod(0,9,n?1:2,3,new T.MeshPhysicalMaterial({color:n===7?mint:0xe7ffff,transparent:true,opacity:.53,side:T.DoubleSide}));rod(9,3,3,4,metal)}
 if(n!==1){rod(11,64,n===0||n>5?4:1.8,n===0||n>5?6:2.6,n===0||n>5?0xf3f5ee:metal);for(let i=0;i<13;i++)rod(14+i*.64,.27,n===0||n>5?4.4:2.1,n===0||n>5?4.4:2.1,i?metal:mint)}
}
function buttons(el,arr,fn){arr.forEach((s,i)=>{let b=document.createElement('button');b.innerHTML=(el==='#tools'?'<kbd>'+keys[i]+'</kbd>':'')+s;b.onclick=()=>fn(i);$(el).append(b)})}
buttons('#tools',names,select);select(0)
onkeydown=e=>{const i=keys.indexOf(e.key.toUpperCase());if(i>=0&&!$('dialog').open)select(i)}
const target=V(),goal=V()
let yaw=0,pitch=0,d=475,ay=0,ap=0,ad=475
function preset(i){
 let [x,y,z,a,b,c]=[[0,4,52,0,0,475],[-36,-4,69,-.56,0,191],[36,-4,69,.56,0,191],[0,-5,92,0,-.49,116],[0,57,75,0,.1,192],[0,-51,72,0,-.25,156]][i]
 goal.set(x,y,z);ay=a;ap=b;ad=c* Math.max(1,.8/cam.aspect)
 document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('active',i===j))
}
buttons('nav',['Front','L Cheek','R Cheek','Nose','Forehead','Chin'],preset);preset(0);target.copy(goal)
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize();preset(0);d=ad
const ray=new T.Raycaster()
let point,blood,fluids,expression
function normal(h){return h.normal.clone().normalize()}
const paths=['https://cdn.jsdelivr.net/gh/mrdoob/three.js@r164/examples/models/gltf/LeePerrySmith/','https://raw.githubusercontent.com/mrdoob/three.js/r164/examples/models/gltf/LeePerrySmith/']
async function load(){
 for(let path of paths)try{
 let [model,map,norm,spec]=await Promise.all([new GLTFLoader().loadAsync(path+'LeePerrySmith.glb'),...['Map-COL.jpg','Infinite-Level_02_Tangent_SmoothUV.jpg','Map-SPEC.jpg'].map(f=>new T.TextureLoader().loadAsync(path+f))])
 let geo;model.scene.updateMatrixWorld();model.scene.traverse(o=>{if(o.isMesh)geo=o.geometry.clone().applyMatrix4(o.matrixWorld)})
 geo.center();geo.computeBoundingBox();let scale=158/geo.boundingBox.getSize(V()).x;geo.scale(scale,scale,scale)
 let pos=geo.attributes.position,tip=V(0,0,-999)
 for(let i=0;i<pos.count;i++)if(pos.getZ(i)>tip.z)tip.fromBufferAttribute(pos,i)
 geo.translate(-tip.x,-tip.y,100-tip.z)
 map.colorSpace=T.SRGBColorSpace
 for(let t of [map,norm,spec]){t.flipY=true;t.anisotropy=8
 let c=document.createElement('canvas');c.width=c.height=2048
 let ctx=c.getContext('2d');ctx.drawImage(t.image,0,0,2048,2048)
 if(t===spec){
 let pixels=ctx.getImageData(0,0,2048,2048)
 for(let i=0;i<pixels.data.length;i+=4)pixels.data[i]=255*(.68-.33*pixels.data[i]/255)+12*(rand()-.5)
 ctx.putImageData(pixels,0,0)
 }
 t.image=c;t.needsUpdate=true}
 onkeyup=e=>{if(e.key.toLowerCase()==='v')for(let t of [map,norm,spec]){t.flipY=!t.flipY;t.needsUpdate=true}}
 let skin=new T.MeshPhysicalMaterial({map,normalMap:norm,normalScale:new T.Vector2(.8,.8),roughness:.78,sheen:.28,sheenColor:0xffaa88})
 skin.onBeforeCompile=s=>{
 s.uniforms.nares={value:[0,1].map(i=>{
  const n=face.userData.nares[i]
  return n?new T.Vector4(...n.point.toArray(),n.scale):new T.Vector4(0,0,-500,1)
 })}
 s.uniforms.coatMap={value:coat.map};s.uniforms.skinMap={value:surfaceMap.texture};s.uniforms.specTex={value:spec}
 s.vertexShader='attribute vec3 originalP; varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=originalP;')
 s.fragmentShader='varying vec3 localP; uniform sampler2D skinMap; uniform vec4 nares[2]; uniform sampler2D coatMap; uniform sampler2D specTex;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 marks=texture2D(skinMap,localP.xy*(12./2048.)+.5).rgb*step(15.,localP.z);
 if(marks.r>.5)discard;
 for(int i=0;i<2;i++){
  vec3 delta=(localP-nares[i].xyz)/nares[i].w;
  float recess=length(vec3(delta.x*.37,(delta.y*.68+delta.z*.73)*.64,(delta.z*.68-delta.y*.73)*.27));
  diffuseColor.rgb*=mix(.068,1.,smoothstep(.44,1.17,recess));
 }
 float flushAmount=marks.g*.65;
 float scar=marks.b;
 diffuseColor.rgb*=1.-vec3(.39,.62,.56)*scar+vec3(.16)*smoothstep(.08,.28,scar)*(1.-smoothstep(.28,.5,scar));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.09,.21,.17),flushAmount);
 vec4 paint=texture2D(coatMap,localP.xy/192.+.5);
 float clay=paint.r*paint.a*step(20.,localP.z);
 float serum=paint.g*paint.a*step(20.,localP.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.315,.188),clay*.97);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.78,.78),serum*.31);
 vec2 cell=localP.xy*3.6+localP.z*.31;
 vec2 jitter=fract(sin(vec2(dot(floor(cell),vec2(17.3,93.1)),dot(floor(cell),vec2(73.7,43.3))))*4121.);
 float pore=1.-smoothstep(.03,.22,length(fract(cell)-.24-.52*jitter));
 diffuseColor.rgb*=1.-.19*pore;
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(texture2D(specTex,vMapUv).r+.11*pore+.45*clay-.38*serum,.14,.98);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+vec3(dFdx(pore+scar*14.),dFdy(pore+scar*14.),0.)*.12);')
 }
 geo.setAttribute('originalP',geo.attributes.position.clone());face=mesh(head,geo,skin);stamp=stamps(head,face);face.updateMatrixWorld()
 point=surface(geo);blood=liquid(head,point);fluids={0:blood,2:liquid(head,point,2),3:liquid(head,point,3),4:liquid(head,point,4)};setup();$('#status').remove();return
 }catch(e){console.error(e);if(face)break}
 $('#status').innerHTML='Scan unavailable. Check internet access and <button onclick="location.reload()">Retry</button>'
}
const kinds=['Blackhead','Filament','Whitehead','Pustule','Cyst','Ingrown hair','Milium','Nose hair','Cut']
function add(x,y,k,cut=false,deep=false){
 let h=point(x,y);if(!h)return
 let r=[.47,.28,1.15,1.65,3,.96,.75,.36,1][k]
 if(deep)r=3.55
 if(k!==8&&k!==7&&!suitable(point,h,r))return
 if(k!==8&&spots.some(s=>s.g.position.distanceTo(h.point)<(r+s.r)*1.45))return
 let g=G();sites.add(g);g.position.copy(h.point);g.quaternion.setFromUnitVectors(Z,normal(h))
 let s={g,deep,anchor:h.anchor,k,r,state:k===8?2:0,cut,id:k===8?-1:spots.length};spots.push(s);draw(s);return s
}
function flushSkin(){dirty=true}
function draw(s){
 flushSkin()
 let {g,r,k,state}=s;s.dome=null
 for(let m of g.children){m.geometry.dispose();m.material.dispose()}
 g.clear()
 if(k===7&&state<2){
  const end=s.endHair
  s.hair=line(g,[V(),end.clone().multiplyScalar(.4),end.clone().multiplyScalar(.78).add(V(.16,0,.08)),end],.048,0x291910)
 }
 if(k===5&&state<2)s.hair=line(g,[V(),V(.24,-.7,1),V(.43,-1.4,1.6),V(1,0,.3)],.066,0x261915)
 if(k===7&&state<2)return
 let open=state>=2||k===8,red=k===3||k===4||k===5||open
 let radius=k<2?(k===0?.36:.28):open?Math.min(.82,Math.max(.24,r*.41)):r
 if((open||k<2)&&s.id>=0&&!s.cut&&k!==7){
 s.hole=radius
 const wall=new T.CylinderGeometry(radius*1.06,radius*.41,radius*2.4,32,8,true)
 const tint=[]
 for(let i=0;i<wall.attributes.position.count;i++){
  let depth=1-wall.attributes.uv.getY(i)
  tint.push(...new T.Color(0x924131).lerp(new T.Color(0x160907),Math.min(1,depth*2.4)).toArray())
 }
 wall.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 let pit=mesh(g,wall,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}),0,0,-radius*1.18)
 pit.rotation.x=Math.PI/2
 mesh(g,new T.CircleGeometry(radius*.47,32),0x130806,0,0,-radius*2.36)
 }
 if(k<2&&!open){plug(s);return}
 if(open)return
 s.dome=mound(face.geometry,s)
 if(state===1){
  s.dome.scale.z=k===3?.55:.68
  expose(s)
 }
}
let rest
function setup(){
 rest=face.geometry.attributes.position.array.slice()
 expression=new Float32Array(rest.length)
 for(let i=0;i<rest.length;i+=3){
  let a=Math.abs(rest[i]),y=rest[i+1];if(rest[i+2]<40)continue
  let g=(u,v,b,c)=>Math.exp(-(((a-u)/b)**2+((y-v)/c)**2))
  expression[i]=Math.sign(rest[i])*(-.7*g(17,35,12,7)+1.1*g(23,-32,10,7))
  expression[i+1]=-1.3*g(19,35,14,7)-(y-22)*.24*g(32,22,16,5)-1.3*g(23,-32,10,8)
 }
 // Use the scan's own brow and lid texture.
 face.userData.nares=nasalPair(face)
 reset()
}
function reset(){
 strip?.dispose();strip=null;coat.reset();totalPain=seconds=0;started=false
 dropGrip()
 tool.visible=false;hold=hover=null;pull=0;face.geometry.attributes.position.array.set(rest);face.geometry.attributes.position.needsUpdate=true;head.rotation.set(0,0,0);head.updateMatrixWorld(true);Object.values(fluids).forEach(f=>f.reset());sites.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});sites.clear();spots=[];score=90;pain=done=clean=injuries=hurt=0
 for(const m of marks){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 marks=[];bonus=0;scars=[];dirty=true
 if(monster)for(let i=0;i<72;i++){
  const x=(i%2?-1:1)*(21+rand()*27),y=11-rand()*46,h=point(x,y)
  if(h&&h.normal.z>.5)scars.push({p:h.point,r:1.1+rand()*2.4})
 }
 for(const h of face.userData.nares){
  if(!h)continue
  for(let i=-1;i<=1;i++){
   const g=G();sites.add(g);g.position.copy(h.point)
   g.position.x+=i*.48*h.scale;g.position.y+=.15*h.scale;g.position.z-=.12*h.scale
   const s={g,k:7,state:0,id:spots.length,r:.25,endHair:V(i*.23+.06,-1.65-rand()*.58,1.7+rand()*.52).multiplyScalar(h.scale)}
   spots.push(s);draw(s)
  }
 }
 populate(monster,add)
 preset(0);select(0);update()
}
function update(){
 score=Math.min(100,satisfaction(done,totalPain)+bonus);pain=Math.min(100,Math.max(0,pain))
 $('#score').textContent=Math.round(score)+'%';$('#stars').textContent='★'.repeat(Math.max(1,Math.ceil(score/20)))
 $('#pain').textContent=$('#bar').style.width=Math.round(pain)+'%';$('#count').textContent=done+' / '+spots.filter(s=>s.k!==8).length
}
function fx(f,end,time,noise=false){
 if(!ac||muted)return
 let o=noise?ac.createBufferSource():ac.createOscillator(),a=ac.createGain(),t=ac.currentTime
 if(noise){o.buffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*time),ac.sampleRate);let b=o.buffer.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=rand()-.5}
 else{o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+time)}
 a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(.055,t+.012);a.gain.exponentialRampToValueAtTime(.001,t+time);o.connect(a).connect(ac.destination);o.start();o.stop(t+time)
}
$('#sound').onclick=()=>{$('#sound').textContent=(muted=!muted)?'Sound off':'Sound on'}
function react(p,cut){
 if(hurt<.25){hurt=1;side=Math.sign(p.x)||1;fx(265,140,.21)}
 pain+=cut?10:4;totalPain+=cut?10:4;injuries++
 if(cut)blood.bleed(p,active===4?1.1:.7)
}
function needed(s){return s.state===2?6:s.state===3?7:s.state===4?-1:s.state===1?(s.k===3?2:1):[0,0,2,3,4,1,3,1,6][s.k]}
function operate({s,p},force=false){
 if(active===5||s?.pulling)return
 if(active===0&&s?.k<2){
  if(s.state===0)extract(s,tool,head)
  return
 }
 if(s&&active===7&&s.state===2){s.state=4;if(s.k!==8)clean++;pain-=10;draw(s);update();return}
 if(force||!s||active!==needed(s)){
  if(active>=6||(!force&&!s&&active<3))return
  react(p,true)
  if(!s||s.state<2){
   let wound=add(p.x,p.y,8,active===4||active===3)
   if(wound&&hold)hold.seen.add(wound)
  }
  else{s.state=2;draw(s)}
 }else{
  if(active>=6){s.state++;pain-=active===7?12:3;if(active===7&&s.k!==8)clean++;fx(1,1,.34,true)}
  else if(active===3){
   s.state=1;fx(950,440,.07)
   if(s.k===3)fluids[3].bleed(s.g.position,.79)
  }
  else{
   begin(s)
   if(s.k===7)react(p,false)
   fx(s.k<=4?305:785,95,.16)
   return
  }
  draw(s)
 }
 update()
}
let pull=0,center=V(),axis=Z.clone(),moving=false
function deform(dt){
 let pinch=grip&&!grip.free
 const bare=active===1&&hold&&hover&&!grip&&!hover.s
 let sucking=hold&&active===0&&hover
 if(!bare&&!pinch&&!sucking&&pull<.001&&!hurt&&!moving)return
 if(sucking){center.copy(hover.p);axis.copy(hover.n)}
 if(pinch){
  center.copy(grip.s.g.userData.base||grip.s.g.position)
  axis.copy(grip.n).addScaledVector(grip.drag,.24).normalize()
 }
 if(bare){center.copy(hold.anchor);axis.copy(hover.n).addScaledVector(hover.p.clone().sub(center).clampLength(0,1),.6).normalize()}
 pull+=((bare?.85*Math.min(1,hold.t*3):pinch?1.65*grip.force:sucking?1:0)-pull)*(1-Math.exp(-dt*(sucking?32:14)))
 if(pull<.001)pull=0
 hurt=Math.max(0,hurt-dt*2.2)
 let w=Math.sin(Math.PI*(1-hurt))**2,attr=face.geometry.attributes.position
 head.rotation.y=-side*w*.012;head.rotation.x=-.006*w
 moving=!!(hurt||pull)
 for(let i=0;i<rest.length;i+=3){
  let x=rest[i],y=rest[i+1],z=rest[i+2]
  let dist=(x-center.x)**2+(y-center.y)**2+(z-center.z)**2
  let lift=pull&&dist<100?pull*1.08*Math.exp(-dist/15):0
  attr.array[i]=x+w*expression[i]+lift*axis.x
  attr.array[i+1]=y+w*expression[i+1]+lift*axis.y
  attr.array[i+2]=z+lift*axis.z
 }
 for(let {g,anchor,dome} of spots){
  g.userData.base??=g.position.clone()
  let base=g.userData.base
  if(anchor)anchor(g.position)
  if(dome)dome.sync()
 }
 attr.needsUpdate=true
}
function stroke(hit,dt){
 if(hold?.vacuum&&hold.vacuum!==hit?.s)releaseVacuum()
 if(!hit||!hold||active===1&&hit.item)return
 if(active===11||active===12){
  for(const scar of scars)if(scar.p.distanceTo(hit.p)<6&&!hold.seen.has(scar)){
   hold.seen.add(scar);scar[active===11?'zinc':'ret']=true;dirty=true
   $('#hint').textContent=active===11?'Scar redness faded':'Scar softened'
  }
  if(active===12)for(const a of spots)if(a.k<2&&!a.state&&a.g.position.distanceTo(hit.p)<5)a.soft=true
  coat.paint(hit.p,10);return
 }
 if(active===13)return
 if(active===8||active===10){
  coat.paint(hit.p,active)
  for(const a of spots){
   if(hold.seen.has(a)||a.g.position.distanceTo(hit.p)>(active===8?9:4.5))continue
   hold.seen.add(a)
   if(active===10&&a.k<2&&!a.state){a.soft=true;a.plug.material.color.setHex(0xffe5b5)}
   if(active===8&&a.state===3){a.state=4;if(a.k!==8)clean++;draw(a);pain=Math.max(0,pain-2)}
  }
  return
 }
 if(active===9)return
 let {p,s}=hit,delta=p.clone().sub(hold.last),len=delta.length()
 if(active===5){
  coat.paint(p,5)
  let steps=Math.max(1,Math.ceil(len/1.4))
  for(let i=1;i<=steps;i++)for(let fluid of Object.values(fluids))fluid.wipe(hold.last.clone().lerp(p,i/steps),delta.clone().divideScalar(steps),dt/steps)
 }else{
  if(p.distanceTo(hold.anchor)>2.2){hold.anchor.copy(p);hold.t=0;hold.forced=false}
  hold.t+=dt
  if(s?.pulling){hold.last.copy(p);return}
  if(s&&!hold.seen.has(s)&&(!hold.mark||active!==4||p.distanceTo(hold.mark)>1)){
   hold.seen.add(s);operate(hit);if(active===0&&s.k<2&&s.pulling)hold.vacuum=s;hold.mark=p.clone()
  }else if(!s&&(active===3||active===4)&&(!hold.mark||p.distanceTo(hold.mark)>(active===4?1.15:2.5))){
   operate(hit);hold.mark=p.clone()

  }else if(hold.t>1.8&&active<5&&!(active===0&&hold.seen.size)&&!hold.forced){operate(hit,true);hold.forced=true}
 }
 hold.last.copy(p)
}
function complete(s){
 s.state=2;done++;draw(s)
 if(s.k===4)blood.bleed(s.g.position,.47)
 if(s.k===5||s.k===7){if(rand()<.16)blood.bleed(s.g.position,.32)}
 fx(s.k===6?710:395,90,.13);update()
}
function moveGrip(e){
 const dx=e.clientX-grip.x,dy=grip.y-e.clientY
 grip.pixels=Math.hypot(dx,dy)
 grip.drag.set(dx,dy,0).applyQuaternion(cam.quaternion).applyQuaternion(head.quaternion.clone().invert()).normalize()
}
function animateGrip(dt){
 let g=grip
 g.time+=dt;g.force=tension(g.time,g.pixels)
 const {s,item,n,offset}=g
 const gap=s.k===0?.21:s.k===6?.37:.05
 for(const [i,j] of jaws.entries())j.rotation.y=(i?-1:1)*T.MathUtils.lerp(.82,gap,T.MathUtils.smoothstep(g.time,0,.115))/72
 if(!g.free&&g.force>=1){
  g.free=true;g.elapsed=0
  head.attach(item)
  g.start=item.position.clone()
  if(s.hair){
   const bulb=mesh(item,new T.SphereGeometry(.103,12,10),0xdec092)
   bulb.scale.z=1.82
  }
  s.hair=s.plug=s.pearl=null
  if(s.k===7)react(s.g.position,false)
  complete(s)
  $('#hint').textContent=kinds[s.k]+' · Plucked'
 }
 if(g.free){
  g.elapsed+=dt
  const lift=T.MathUtils.smoothstep(g.elapsed,0,.24)
  item.position.copy(g.start).addScaledVector(n,lift*3.4).addScaledVector(g.drag,lift*Math.min(12,g.pixels*.064))
  if(!g.pixels)item.position.x+=lift*1.8
 }else{
  item.position.copy(g.home)
  item.position.z+=g.force*(s.k===0?.31:.18)
 }
 tool.position.copy(item.localToWorld(offset.clone()))
 tool.quaternion.setFromUnitVectors(Z,n.clone().transformDirection(head.matrixWorld))
 tool.visible=true
 if(g.released&&g.elapsed>.48)dropGrip()
}
function pick(e){
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam)
 let h=ray.intersectObject(face,false)[0]
 if(active===1){
  const hit=catchPoint(ray.ray,spots,h?.distance??Infinity,d*.536/innerHeight)
  if(hit){
   const {s,item,offset}=hit,n=Z.clone().applyQuaternion(s.g.quaternion)
   const p=offset.clone().applyQuaternion(s.g.quaternion).add(s.g.position)
   tool.visible=true;tool.position.copy(head.localToWorld(p.clone()))
   tool.quaternion.setFromUnitVectors(Z,n.clone().transformDirection(head.matrixWorld))
   offset.sub(item.position)
   $('#hint').textContent=kinds[s.k]+' · Pinch and drag to pluck'
   return {...hit,p,n}
  }
 }
 if(!h){tool.visible=false;return null}
 let p=head.worldToLocal(h.point.clone()),n=normal(h)
 let s,nearest=Infinity
 for(let a of spots){
  let dist=p.distanceTo(a.g.position)
  let range=active>=6?Math.max(3,a.r*1.8):active===0?2:active===2?1.7:Math.max(.7,Math.min(1.6,d*.0035))
  if(active===0&&a.state>=2||hold?.seen.has(a)&&active>=5)continue
  if(active===1&&[0,5,7].includes(a.k)&&a.state===0)continue
  if(active===0&&hold?.vacuum===a&&dist<=2.15){s=a;break}
  if(a.state!==4&&dist<Math.max(range,a.r*.86)&&dist<nearest){s=a;nearest=dist}
 }
 tool.visible=true;tool.position.copy(p).applyMatrix4(head.matrixWorld);tool.quaternion.setFromUnitVectors(Z,n.clone().transformDirection(head.matrixWorld))
 $('#hint').textContent=active>=8?tips[active]:s?(s.deep?'Deep cyst':kinds[s.k])+' · '+(names[needed(s)]||'Complete'):names[active]+' · '+tips[active]
 return {s,p,n}
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 dropGrip();if(e.pointerType!=="touch")canvas.setPointerCapture(e.pointerId)
 if(e.button===2){releaseVacuum();hold=null;orbit=true;tool.visible=false;return}
 if(!face||e.button!==0||strip)return
 ac??=new AudioContext();ac.resume()
 hover=pick(e)
 if(hover)started=true
 if(active===13&&hover){
  marks.push(stamp(hover.p,hover.n));bonus+=Math.min(5,100-score);fx(280,740,.17);update()
  $('#hint').textContent='Kiss · +5 satisfaction';tool.visible=false;return
 }
 if(active===9&&hover){
  const {x,y,z}=hover.p
  if(Math.abs(x)>20||Math.abs(y)>14||z<65){preset(3);return}
  strip=noseStrip(head,point,spots);tool.visible=false;fx(1,1,.42,true)
  return
 }
 if(active===1&&hover?.item){
  grip={...hover,x:e.clientX,y:e.clientY,pixels:0,time:0,force:0,drag:V(),home:hover.item.position.clone()}
  fx(1450,570,.075);return
 }
 if(hover){hold={last:hover.p.clone(),anchor:hover.p.clone(),t:0,seen:new Set()};stroke(hover,0);if(!active)fx(95,155,.57);if(active===1)fx(1500,620,.068)}
}
canvas.onpointermove=e=>{
 if(grip&&!grip.released){moveGrip(e);return}
 if(grip){dropGrip()}
 if(orbit){ay=T.MathUtils.clamp(ay-e.movementX*.007,-1.35,1.35);ap=T.MathUtils.clamp(ap+e.movementY*.007,-.9,.85)}
 else if(face){let next=pick(e);if(!hover&&hold&&next)hold.last.copy(next.p);hover=next;stroke(hover,0)}
}
canvas.onpointerup=e=>{
 if(grip){
  moveGrip(e)
  if(!grip.free&&grip.pixels>=26)animateGrip(.12)
  if(grip?.free)grip.released=true
  else dropGrip()
 }
 releaseVacuum();hold=null;orbit=false
}
canvas.onpointercancel=onblur=()=>{dropGrip();releaseVacuum();hold=null;orbit=false}
canvas.onpointerleave=()=>tool.visible=false
canvas.onwheel=e=>{
 dropGrip()
 releaseVacuum();hold=null
 if(face&&e.deltaY<0){let h=pick(e);if(h)goal.lerp(h.p,.32)}
 ad=T.MathUtils.clamp(ad*Math.exp(T.MathUtils.clamp(e.deltaY*.0017,-.4,.4)),24,740);tool.visible=false
}
$('#finish').onclick=()=>{
 const total=spots.filter(a=>a.k!==8).length
 const time=Math.floor(seconds/60)+'m '+Math.floor(seconds%60)+'s'
 const result=rating(done,total,totalPain,seconds)
 $('#summary').innerHTML=result+' / 100<br><span style="font:15px system-ui">'+done+' of '+total+' extracted · '+clean+' soothed<br>'+time+' · '+totalPain+' cumulative pain<br>'+score+'% satisfaction (+'+bonus+' kiss bonus) · '+injuries+' pain reactions</span>'
 $('dialog').showModal()
}
$('#again').onclick=()=>{if(face)reset();$('dialog').close()}
$('#back').onclick=()=>$('dialog').close()
gestures(canvas,(dx,dy)=>{
 ay=T.MathUtils.clamp(ay-dx*.009,-1.35,1.35);ap=T.MathUtils.clamp(ap+dy*.009,-.9,.85)
},(a,b)=>{
 if(face&&b.d>a.d){
  ray.setFromCamera(new T.Vector2(2*a.x/innerWidth-1,1-2*a.y/innerHeight),cam)
  const h=ray.intersectObject(face,false)[0]
  if(h){
   const forward=cam.getWorldDirection(V()),delta=h.point.clone().sub(goal).dot(forward)
   if(delta<ad-24){goal.addScaledVector(forward,delta);ad-=delta}
  }
 }
 const z=ad,scale=.536/innerHeight
 ad=T.MathUtils.clamp(ad*a.d/b.d,24,1250)
 const x=(a.x-innerWidth/2)*z-(b.x-innerWidth/2)*ad
 const y=(innerHeight/2-a.y)*z-(innerHeight/2-b.y)*ad
 goal.add(V(x*scale,y*scale,0).applyQuaternion(cam.quaternion)).clamp(V(-84,-100,-20),V(84,115,102))
},()=>{dropGrip();releaseVacuum();hold=hover=null;orbit=false;tool.visible=false})
let clock=new T.Clock()
 document.addEventListener('visibilitychange',()=>clock.getDelta())
tool.visible=false
renderer.setAnimationLoop(()=>{
 let elapsedFrame=clock.getDelta(),dt=Math.min(.05,elapsedFrame),f=1-Math.exp(-dt*10)
 target.lerp(goal,f);yaw+=(ay-yaw)*f;pitch+=(ap-pitch)*f;d+=(ad-d)*f
 cam.position.setFromSphericalCoords(d,Math.PI/2-pitch,yaw).add(target);cam.lookAt(target)
 if(face&&!$('dialog').open){
 if(started&&!document.hidden)seconds+=elapsedFrame
 if(strip){
  $('#hint').textContent='Nose strip · Lifting plugs'
  if(strip.step(dt,complete)){strip=null;$('#hint').textContent='Strip removed'}
 }
 if(hold){
 stroke(hover,dt)
 for(let [i,j] of jaws.entries())j.rotation.y=(i?-1:1)*.0114*(1-Math.min(1,hold.t*9))
 }else jaws.forEach((j,i)=>j.rotation.y=(i?-1:1)*.0114)
 if(grip)animateGrip(dt)
 else if(active===1&&hover?.s?.pulling&&hover.s.k>=5){
  const item=hover.s.hair||hover.s.pearl
  if(item){
   const offset=item.position.clone().applyQuaternion(hover.s.g.quaternion)
   tool.position.copy(hover.p).add(offset).applyMatrix4(head.matrixWorld)
   for(let j of jaws)j.rotation.y=0
  }
 }else if(active===1&&hover)tool.position.copy(hover.p).applyMatrix4(head.matrixWorld)
 deform(dt);Object.values(fluids).forEach(f=>f.flow(dt))
 for(const spot of spots)if(spot.pulling){
  if(spot.k<2){
   const elapsed=(performance.now()-spot.started)/1000
   advance(spot,spot.returning?dt:Math.max(0,elapsed-spot.age),complete)
   if(hold?.vacuum===spot){
    $('#hint').textContent=spot.age>=1?'Extracted':kinds[spot.k]+' · Hold '+(1-spot.age).toFixed(1)+' s'
    if(!spot.pulling)hold.vacuum=null
   }
  }
  else advanceRelease(spot,dt,fluids,complete)
 }
 if(pain>0){pain-=dt*1.4;update()}
 }
 if(face&&dirty){surfaceMap.paint(spots,scars);dirty=false}
 renderer.render(scene,cam)
})
load()
