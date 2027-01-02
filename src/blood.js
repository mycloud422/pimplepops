import * as T from 'three'
export function liquid(parent,sample,kind=0){
 const speed=[1,1,.12,.52,.27][kind],color=[0,0,0xffebbd,0xffe79f,0xeac482][kind]
 const geometry=new T.SphereGeometry(1,16,10)
 const batches=[1,.32,.13].map((opacity,i)=>{
  const mat=new T.MeshPhysicalMaterial({color:color||(i?0x911c17:0x850408),roughness:.19+i*.11,clearcoat:1,clearcoatRoughness:.09,transparent:i>0,opacity,depthWrite:i===0})
  const batch=new T.InstancedMesh(geometry,mat,4096)
  batch.count=0;batch.frustumCulled=false;batch.renderOrder=3+i;parent.add(batch);return batch
 })
 let particles=[],sources=[],dirty=false
 const temp=new T.Object3D(),z=new T.Vector3(0,0,1),down=new T.Vector3(0,-1,0)
 function bead(p,r){
  const a={p:p.clone(),r,amount:0,n:sample(p.x,p.y)?.normal||z}
  particles.push(a);dirty=true;return a
 }
 function bleed(p,size=1){
  let drop=bead(p,.92*size)
  sources.push({drop,age:0,size,speed:0,origin:p.clone(),last:p.clone()})
 }
 function flow(dt){
  sources=sources.filter(s=>{
   let {drop:a,size}=s
   s.age+=dt;dirty=true
   a.amount=1-Math.exp(-s.age*3.3)
   if(s.age<.55)return true
   const tangent=down.clone().projectOnPlane(a.n)
   s.speed=Math.min(6*speed*size,s.speed+dt*6*speed)
   let next=a.p.clone().addScaledVector(tangent,dt*s.speed)
   let hit=sample(next.x,next.y)
   if(!hit||hit.point.distanceTo(next)>1.1||s.age>(kind===2?1.62:kind===3?2.75:kind===4?3.55:2.2+size*1.65))return false
   a.p.copy(hit.point);a.n=hit.normal
   if(a.p.distanceTo(s.last)>.15*size){
    let trail=bead(s.last,size*(.39+.35*Math.exp(-s.age+0.55)))
    trail.amount=.83;trail.flat=true;s.last.copy(a.p)
   }
   return true
  })
  if(!dirty)return
  if(particles.length>4096)particles=particles.slice(-4096)
  for(let b of batches)b.count=0
  for(let a of particles){
   let b=batches[a.tinted?(a.amount>.28?1:2):0]
   let r=a.r*Math.sqrt(a.amount)
   temp.position.copy(a.p).addScaledVector(a.n,.018)
   temp.quaternion.setFromUnitVectors(z,a.n)
   temp.scale.set(r,r*1.08,r*(a.tinted?.055:a.flat?.22:kind===2?.92:.65))
   temp.updateMatrix();b.setMatrixAt(b.count++,temp.matrix)
  }
  for(let b of batches)b.instanceMatrix.needsUpdate=true
  dirty=false
 }
 function wipe(p,delta,dt){
  sources=sources.filter(s=>s.drop.p.distanceTo(p)>6&&s.origin.distanceTo(p)>6)
  let length=delta.length(),extra=[]
  particles=particles.filter(a=>{
   let dist=p.distanceTo(a.p)
   if(dist>7)return true
   dirty=true
   let pressure=Math.min(1,(7-dist)/2)
   if(length>.01){
    let q=a.p.clone().addScaledVector(delta,.72*pressure),hit=sample(q.x,q.y)
    if(hit&&hit.point.distanceTo(q)<2){
     if(!a.tinted)extra.push({...a,p:a.p.clone(),amount:a.amount*.42,tinted:true})
     a.p.copy(hit.point);a.n=hit.normal;a.tinted=true
     a.r=Math.min(1.4,a.r+length*.15)
    }
   }
   a.amount*=Math.exp(-pressure*(dt*5+length*.17))
   return a.amount>.035
  }).concat(extra)
 }
 return {flow,bleed,wipe,reset(){particles=[];sources=[];dirty=true}}
}
