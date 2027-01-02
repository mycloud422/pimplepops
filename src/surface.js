import {Vector3} from 'three'
// Bin front-facing triangles once. Sample skin height without a full mesh raycast.
export function surface(geo){
 const {position:p,normal:n}=geo.attributes, idx=geo.index, bins=new Map()
 const vec=(a,i)=>new Vector3().fromBufferAttribute(a,idx?idx.getX(i):i)
 for(let i=0;i<(idx||p).count;i+=3){
  const a=vec(p,i),b=vec(p,i+1),c=vec(p,i+2)
  const u=b.clone().sub(a),v=c.clone().sub(a),det=u.x*v.y-u.y*v.x
  if(det<1e-7)continue
  const tri={i,a,u,v,det,na:vec(n,i),nb:vec(n,i+1),nc:vec(n,i+2)}
  for(let x=Math.floor(Math.min(a.x,b.x,c.x)/4);x<=Math.floor(Math.max(a.x,b.x,c.x)/4);x++)
  for(let y=Math.floor(Math.min(a.y,b.y,c.y)/4);y<=Math.floor(Math.max(a.y,b.y,c.y)/4);y++){
   let key=x+256*y
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(tri)
  }
 }
 return (x,y)=>{
  let best=-Infinity,normal,anchor
  for(const {i,a,u,v,det,na,nb,nc} of bins.get(Math.floor(x/4)+256*Math.floor(y/4))||[]){
   let dx=x-a.x,dy=y-a.y,b=(dx*v.y-dy*v.x)/det,c=(dy*u.x-dx*u.y)/det
   if(b<0||c<0||b+c>1.000001)continue
   let z=a.z+u.z*b+v.z*c
   if(z>best){best=z
    anchor=out=>out.fromBufferAttribute(p,idx?idx.getX(i):i).multiplyScalar(1-b-c).addScaledVector(vec(p,i+1),b).addScaledVector(vec(p,i+2),c)
    normal=na.clone().multiplyScalar(1-b-c).addScaledVector(nb,b).addScaledVector(nc,c).normalize()}
  }
  if(normal)return {point:new Vector3(x,y,best),normal,anchor}
 }
}
