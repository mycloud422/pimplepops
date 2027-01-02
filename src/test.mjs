import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('./main.js',import.meta.url),'utf8')
const rules=src.slice(src.indexOf('function needed'),src.indexOf('let pull='))
const simulate=Function('s','steps',`
let fluids={3:{bleed(){}}},begin=s=>{s.state=2;done++},tool,head,extract=s=>{s.state=2;done++},hold=null,add=()=>{},blood={bleed(){}},rand=()=>1,active,score=80,pain=0,clean=0,done=0,injuries=0
const draw=()=>{},fx=()=>{},react=()=>injuries++,$=()=>({}),update=()=>{},kinds=[],names=[]
${rules}
for(const n of steps){active=n;s.g={position:{}};operate({s,p:{}},false)}
return [s.state,done,clean,injuries]`)
for(let [k,path] of [[0],[0],[2],[3,2],[4],[1],[3,1]].entries())
 assert.deepEqual(simulate({state:0,k},[...path,6,7]),[4,1,1,0])
assert.deepEqual(simulate({state:0,k:7},[1]),[2,1,0,1])
assert.deepEqual(simulate({state:0,k:3},[4]),[0,0,0,1])
import * as T from 'three'
import {surface} from './surface.js'
import {liquid} from './blood.js'
const group=new T.Group(),sample=surface(new T.PlaneGeometry(100,100,10,10))
assert.equal(sample(0,0).normal.z,1)
const blood=liquid(group,sample),p=new T.Vector3()
blood.bleed(p)
blood.flow(.016)
const mat=new T.Matrix4()
group.children[0].getMatrixAt(0,mat)
const start=mat.elements[0]
for(let i=0;i<150;i++)blood.flow(1/60)
group.children[0].getMatrixAt(0,mat)
assert(mat.elements[0]>start&&mat.elements[13]<-7)
blood.wipe(p,new T.Vector3(1,0,0),.016)
blood.flow(.016)
assert(group.children[1].count>0&&group.children[0].count>0)
blood.reset();blood.flow(.016)
assert(group.children.every(b=>!b.count))
import {plug,extract,advance,cancel} from './extraction.js'
const vacuum=new T.Group(),head=new T.Group()
for(const k of [0,1]){
 const s={k,g:new T.Group(),id:k,state:0}
 head.add(s.g)
 plug(s)
 const pos=s.plug.geometry.attributes.position
 const height=()=>pos.getZ(pos.count-1)
 assert(height()<.25&&pos.getZ(0)<0)
 const run=Function('s','extract','tool','head',`
 const active=0,blood={bleed(){throw Error('Unexpected bleeding')}},react=()=>{throw Error('Injury')}
 ${rules}
 operate({s})
 `)
 run(s,extract,vacuum,head)
 assert(s.pulling)
 let count=0
 for(const seconds of [.04,.5,.99]){
  advance(s,seconds,()=>count++)
  assert(pos.getZ(0)<0)
  cancel(s)
  for(let i=0;i<30;i++)advance(s,1/60,()=>count++)
  assert(!s.pulling&&count===0&&height()<.25)
  run(s,extract,vacuum,head)
 }
 for(let frame=1;frame<=205;frame++){
  if(s.pulling)advance(s,1/60,()=>count++)
  if(frame===59)assert(height()>2&&pos.getZ(0)<0&&count===0)
  if(frame===75)assert(pos.getZ(0)>2&&height()>5)
  assert(pos.array.every(Number.isFinite))
 }
 assert.equal(count,1)
}
import {begin,expose,advanceRelease} from './release.js'
for(let k=2;k<=7;k++){
 const s={k,g:new T.Group(),dome:new T.Group(),id:k,r:1}
 if(k===5||k===7)s.hair=new T.Group()
 if(k===3||k===6)expose(s)
 let events=0,completed=0
 const skin=new T.Group(),fluid=liquid(skin,sample,k<=4?k:0)
 begin(s)
 for(let frame=1;frame<=180;frame++){
  if(s.pulling)advanceRelease(s,1/60,{[k]:{bleed(p,r){events++;fluid.bleed(p,r)}}},()=>completed++)
  fluid.flow(1/60)
  if(frame===26){
   if(k<=4){
    const pos=s.stream.geometry.attributes.position
    assert(pos.array.every(Number.isFinite))
    assert(s.stream.visible)
   }else assert((s.hair||s.pearl).position.z>1)
  }
 }
 assert.equal(events,[0,0,1,2,3,0,0,0][k])
 assert.equal(completed,1)
 assert(s.dome.scale.z<.1)
 if(k<=4){
  assert(skin.children[0].count>0)
  for(let i=0;i<120;i++)fluid.wipe(p,new T.Vector3(),1/60)
  fluid.flow(.016)
  assert(skin.children.every(b=>b.count===0))
 }
}
import {jaw,catchPoint,tension} from './tweezers.js'
for(const sign of [-1,1]){
 const geo=jaw(sign)
 assert(geo.attributes.normal.array.every(Number.isFinite))
 geo.computeBoundingBox()
 assert.equal(geo.boundingBox.max.z-geo.boundingBox.min.z,72)
}
assert(tension(.05,0)<.1)
assert.equal(tension(.2,26),1)
assert.equal(tension(1.36,0),1)
const target={g:new T.Group(),k:7,state:0}
target.hair=new T.Mesh(new T.TubeGeometry(new T.LineCurve3(p,new T.Vector3(0,-4,2)),12,.066,6))
target.g.add(target.hair)
const aim=(x,y)=>new T.Ray(new T.Vector3(x,y,20),new T.Vector3(0,0,-1))
assert(catchPoint(aim(0,-3),[target],20,.03).offset.y< -2.9)
assert(!catchPoint(aim(1,-3),[target],20,.03))
assert(!catchPoint(aim(0,-3),[target],15,.03))
const blackhead={g:new T.Group(),k:0,state:0,id:0}
plug(blackhead)
assert.equal(catchPoint(aim(0,0),[blackhead],20,.03).item,blackhead.plug)
blackhead.state=2
assert(!catchPoint(aim(0,0),[blackhead],20,.03))
import {mound,suitable} from './skin.js'
const patch=new T.PlaneGeometry(12,12,12,12)
const skinPos=patch.attributes.position
for(let i=0;i<skinPos.count;i++){
 const x=skinPos.getX(i)
 skinPos.setZ(i,-x*x*.035)
}
patch.computeVertexNormals()
patch.setAttribute('originalP',skinPos.clone())
const sampleSkin=surface(patch)
assert(suitable(sampleSkin,sampleSkin(0,0),1.15))
assert(!suitable(sampleSkin,sampleSkin(5,0),1.15))
const cliff=(x,y)=>{
 const hit=sampleSkin(x,y)
 if(hit&&x>1)hit.point.z-=25
 return hit
}
assert(!suitable(cliff,cliff(0,0),1.15))
const lesion={g:new T.Group(),k:3,r:1.65}
const dome=mound(patch,lesion)
assert(lesion.g.children.length===1)
const verts=lesion.g.children[0].geometry.attributes.position
assert(verts.count>100)
dome.scale.z=0
for(let i=0;i<verts.count;i++){
 const x=verts.getX(i),y=verts.getY(i)
 assert(Math.abs(verts.getZ(i)-sampleSkin(x,y).point.z)<1e-5)
}
for(let i=0;i<skinPos.count;i++)skinPos.setZ(i,skinPos.getZ(i)+1)
lesion.g.position.z=1;dome.sync()
for(let i=0;i<verts.count;i++){
 assert(Math.abs(verts.getZ(i)-sampleSkin(verts.getX(i),verts.getY(i)).point.z)<1e-5)
}
import {rating,satisfaction,noseStrip,nasalPair} from './care.js'
assert.equal(rating(0,50,0,0),0)
assert.equal(rating(10,10,0,0),100)
assert(rating(5,10,50,20)<rating(5,10,0,20))
assert(rating(5,10,0,100)<rating(5,10,0,20))
assert(satisfaction(5,50)<satisfaction(5,0))
const trial=[0,1,2,0].map((k,i)=>{let g=new T.Group();g.position.set(i===3?30:i,1,92);return {g,state:0,k}})
const holder=new T.Group()
const strip=noseStrip(holder,(x,y)=>({point:new T.Vector3(x,y,92)}),trial)
assert.equal(strip.targets.length,2)
for(let i=0;i<150;i++)if(strip.step(1/60,s=>s.state=2))break
assert.deepEqual(trial.map(s=>s.state),[2,2,0,0])
assert.equal(holder.children.length,0)
// A smooth head alone must never create a pair of hairs.
const nose=new T.Mesh(new T.SphereGeometry(17,64,32).translate(0,0,83))
assert.equal(nasalPair(nose).length,0)
for(const scale of [.5,1]){
 const plane=new T.PlaneGeometry(50,60,100,120)
 const pos=plane.attributes.position
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i)
  pos.setZ(i,-5*Math.exp(-((y+26)**2)/3))
 }
 const make=()=>{
  const g=plane.clone().rotateX(.82).scale(scale,scale,scale).translate(0,0,100)
  g.computeBoundingBox()
  g.attributes.position.setY(0,122*scale)
  return new T.Mesh(g)
 }
 assert.equal(nasalPair(make()).length,0)
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i)
  pos.setZ(i,pos.getZ(i)-2*Math.exp(-((Math.abs(x)-8)**2+(y+10)**2)/4))
 }
 const pair=nasalPair(make())
 assert.equal(pair.length,2)
 for(const h of pair)assert(Math.abs(h.y+10)<1&&Math.abs(Math.abs(h.x)-8)<1)
}
import {populate} from './extras.js'
import {gestures} from './mobile.js'
for(const monster of [true,false]){
 const types=Array(7).fill(0)
 populate(monster,(x,y,k)=>++types[k])
 assert.deepEqual(types,[8,12,10,9,5,6,10].map(n=>n*(monster?4:1)))
}
let turns=0,pinches=0,contacts=0
const button={classList:{toggle(){},remove(){}},addEventListener(){}}
globalThis.document={querySelector:()=>button}
globalThis.window={addEventListener(){}}
const canvas={onpointerdown:()=>contacts++,onpointerup(){},onpointermove(){},setPointerCapture(){}}
gestures(canvas,()=>turns++,()=>pinches++,()=>{})
const finger=(pointerId,clientX)=>({pointerId,clientX,clientY:50,pointerType:'touch'})
canvas.onpointerdown(finger(1,10));canvas.onpointerdown(finger(2,80));canvas.onpointermove(finger(2,100))
canvas.onpointerup(finger(2,100));canvas.onpointerup(finger(1,10))
assert.equal(contacts,0);assert.equal(pinches,1)
button.onclick();canvas.onpointerdown(finger(1,10));canvas.onpointermove(finger(1,28));canvas.onpointerup(finger(1,28))
assert.equal(turns,1);assert.equal(contacts,0)
button.onclick();canvas.onpointerdown(finger(1,10));canvas.onpointerup(finger(1,10))
assert.equal(contacts,1)
