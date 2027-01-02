import {surface} from './surface.js'
import * as T from 'three'
export function rating(done,total,pain,seconds){
 if(!done)return 0
 const progress=Math.min(1,done/Math.max(1,total))
 return Math.round(50*progress+35*Math.exp(-pain/55)+15*Math.exp(-seconds/(35*done)))
}
export function satisfaction(done,pain){
 return Math.max(0,Math.round(90+Math.min(10,done*.45)-pain*.48))
}
// Inspect a depth map looking up under the nose. Coordinates here are
// relative to the tip, scaled by the tip-to-crown distance, not bust width.
export function nasalPair(face){
 const geo=face.geometry.clone()
 geo.computeBoundingBox()
 const scale=T.MathUtils.clamp(geo.boundingBox.max.y/122,.32,1.18)
 const tilt=.82
 geo.translate(0,0,-100).scale(1/scale,1/scale,1/scale).rotateX(-tilt)
 const sample=surface(geo)
 geo.dispose()
 const toLocal=p=>p.clone().applyAxisAngle(new T.Vector3(1,0,0),tilt).multiplyScalar(scale).add(new T.Vector3(0,0,100))
 function search(sign){
  const candidates=[]
  for(let u=4;u<=13;u+=.5)for(let y=-15;y<=-5;y+=.5){
   const x=u*sign,h=sample(x,y)
   if(!h)continue
   const p=toLocal(h.point)
   if(p.y>-.7*scale||p.y< -12*scale||p.z<100-17*scale)continue
   const rims=[[3.4,0],[-3.4,0],[0,2.6],[0,-2.6]].map(([dx,dy])=>sample(x+dx,y+dy))
   if(rims.some(r=>!r))continue
   const [a,b,c,d]=rims.map(r=>r.point.z-h.point.z)
   const across=(a+b)/2,along=(c+d)/2
   if(across<.13||along<.12||Math.min(a,b,c,d)<-1.8)continue
   const score=Math.min(3,across)+Math.min(3,along)-.11*Math.abs(u-8)-.09*Math.abs(y+10)
   candidates.push({x,y,score,point:p,scale})
  }
  return candidates
 }
 let best=-Infinity,pair=[],right=search(1)
 for(const a of search(-1)){
  for(const b of right){
   const mismatch=Math.abs(a.x+b.x)+Math.abs(a.y-b.y)
   if(mismatch>4)continue
   const rank=a.score+b.score-.55*mismatch
   if(rank>best){best=rank;pair=[a,b]}
  }
 }
 return pair
}
export function coating(){
 const c=document.createElement('canvas');c.width=c.height=768
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 let last=null
 function paint(p,mode){
  let x=384+4*p.x,y=384-4*p.y
  if(last&&last.mode===mode&&Math.hypot(x-last.x,y-last.y)<2)return
  let r=mode===8?38:mode===5?32:19
  ctx.globalCompositeOperation=mode===5?'destination-out':'source-over'
  let g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,mode===10?'#00ff0088':'#f00')
  g.addColorStop(.76,mode===10?'#00ff0044':'#f00')
  g.addColorStop(1,'#0000')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  map.needsUpdate=true;last={x,y,mode}
 }
 return {map,paint,reset(){ctx.clearRect(0,0,768,768);last=null;map.needsUpdate=true}}
}
export function noseStrip(parent,sample,spots){
 const plane=new T.PlaneGeometry(1,1,76,24),pos=plane.attributes.position
 const targets=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)*38,y=pos.getY(i)*(12-4*(x/19)**4)+2
  const h=sample(x,y)
  if(!h||h.point.z<66){plane.dispose();return}
  pos.setXYZ(i,x,y,h.point.z+.48)
 }
 const start=pos.array.slice()
 plane.computeVertexNormals()
 const pad=new T.Mesh(plane,new T.MeshPhysicalMaterial({color:0xfff6dc,roughness:.87,side:T.DoubleSide}))
 parent.add(pad)
 for(const s of spots){
  const {x,y,z}=s.g.position
  if(s.k>1||s.state||s.pulling||Math.abs(x)>18||Math.abs(y-2)>5.8-2*(x/19)**4||z<66)continue
  targets.push(s)
 }
 const lifted=[]
 let t=0
 function lift(x){return Math.max(0,(t-.92)*1.18-(x+19)/38)*16}
 function dispose(){
  pad.removeFromParent();plane.dispose();pad.material.dispose()
  for(const m of lifted){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 }
 return {dispose,targets,step(dt,complete){
  t+=dt
  for(let i=0;i<pos.count;i++){
   const x=start[3*i],h=lift(x)
   pos.setXYZ(i,x+.21*h,start[i*3+1]+.24*h,start[i*3+2]+h)
  }
  pos.needsUpdate=true;plane.computeVertexNormals()
  for(const s of targets){
   if(s.state||s.pulling||lift(s.g.position.x)<.24)continue
   const m=new T.Mesh(new T.ConeGeometry(.27,1.65,10),new T.MeshStandardMaterial({color:s.k===0?0x66472a:0xe8c590}))
   m.rotation.x=-Math.PI/2;m.userData.origin=s.g.position.clone()
   parent.add(m);lifted.push(m);complete(s)
  }
  for(const m of lifted){
   let p=m.userData.origin,h=lift(p.x)
   m.position.set(p.x+.21*h,p.y+.24*h,p.z+h-.34)
  }
  if(t>=2.35){dispose();return true}
  return false
 }}
}
