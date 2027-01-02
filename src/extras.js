import * as T from 'three'
import {DecalGeometry} from 'three/addons/geometries/DecalGeometry.js'
export function populate(monster,add,random=Math.random){
 const mult=monster?4:1
 for(let k of [4,3,2,5,6,0,1]){
  const count=[8,12,10,9,5,6,10][k]*mult
  for(let i=0;i<count;i++){
   for(let j=0;j<450;j++){
    let x,y,t=random()
    if(k<2&&j<12){x=random()*29-14.5;y=random()*17-6}
    else if(t<.31){x=random()*79-39.5;y=44+random()*27}
    else if(t<.43){x=random()*47-23.5;y=-46-random()*14}
    else{x=(random()<.5?-1:1)*(18+random()*34);y=12-random()*49}
    if(add(x,y,k, false,monster&&k===4&&i%2===0))break
   }
  }
 }
}
export function stamps(head,face){
 let lipstick
 function kiss(p,n){
  if(!lipstick){
   const c=document.createElement('canvas');c.width=512;c.height=256
   const ctx=c.getContext('2d')
   ctx.fillStyle='#bb103e'
   ctx.fill(new Path2D('M15 118 Q90 105 164 40 Q207 8 256 50 Q301 6 357 42 Q435 105 497 118 Q372 101 256 119 Q152 99 15 118 M24 131 Q251 158 488 131 Q363 245 256 229 Q139 244 24 131'))
   ctx.globalCompositeOperation='destination-out'
   for(let i=0;i<210;i++){
    const x=Math.random()*512;ctx.globalAlpha=Math.random()*.68
    ctx.beginPath();ctx.moveTo(x,127);ctx.lineTo(x+(x-256)*.12,127+(Math.random()-.5)*265);ctx.lineWidth=1+Math.random()*3;ctx.stroke()
   }
   lipstick=new T.CanvasTexture(c);lipstick.colorSpace=T.SRGBColorSpace
  }
  const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n.clone().transformDirection(head.matrixWorld))
  orient.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.random()*.7-.35))
  const geo=new DecalGeometry(face,head.localToWorld(p.clone()),new T.Euler().setFromQuaternion(orient),new T.Vector3(23,11.5,8))
  geo.applyMatrix4(head.matrixWorld.clone().invert())
  const mark=new T.Mesh(geo,new T.MeshStandardMaterial({map:lipstick,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,roughness:.39,opacity:.88}))
  mark.renderOrder=6;head.add(mark);return mark
 }
 return kiss
}
export function mask(){
 const c=document.createElement('canvas');c.width=c.height=2048
 const ctx=c.getContext('2d'),texture=new T.CanvasTexture(c)
 texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 function paint(spots,scars){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='black';ctx.fillRect(0,0,2048,2048)
  ctx.setTransform(12,0,0,-12,1024,1024);ctx.globalCompositeOperation='lighter'
  function spot(x,y,r,color){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#000000')
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  for(const a of scars)spot(a.p.x,a.p.y,a.r*(a.ret?.68:1),'rgb(0,0,'+(a.zinc?105:255)+')')
  for(const {g,k,r,state,hole,deep} of spots){
   let {x,y}=g.userData.base||g.position
   if(state!==4&&(state>=2||[3,4,5].includes(k)))spot(x,y,Math.max(k<2?2.3:4.5,r*3),k<2||state===3?'#006000':deep?'#00ff00':'#00c000')
   if(hole){
    const normal=new T.Vector3(0,0,1).applyQuaternion(g.quaternion)
    ctx.beginPath();ctx.ellipse(x,y,hole*Math.max(.25,normal.z),hole,Math.atan2(normal.y,normal.x),0,2*Math.PI);ctx.fillStyle='red';ctx.fill()
   }
  }
  ctx.globalCompositeOperation='source-over';texture.needsUpdate=true
 }
 return {texture,paint}
}
