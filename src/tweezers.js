import * as T from 'three'
const V=(...v)=>new T.Vector3(...v)
export function jaw(sign){
 // Six-sided ground steel section, curving inward to a flat gripping face.
 const rings=[[0,.018,.018,.052],[.38,.052,.052,.105],[2,.24,.104,.19],[5,.74,.17,.33],[11,1.26,.25,.7],[21,1.38,.32,1.21],[38,1.03,.35,1.48],[64,.36,.36,1.45],[72,.29,.29,1.24]]
 const xyz=[],index=[]
 for(const [z,x,w,h] of rings){
  for(const [u,v] of [[-1,-1],[.5,-1],[1,-.58],[1,.58],[.5,1],[-1,1]])xyz.push(sign*(x+w*u),v*h,z-72)
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++){
  let a=i*6+j,b=i*6+(j+1)%6
  index.push(a,b,b+6,a,b+6,a+6)
 }
 for(let i=1;i<5;i++)index.push(0,i+1,i,48,48+i,49+i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setIndex(sign===1?index:index.reverse());geo.computeVertexNormals()
 return flat(geo)
}
function flat(geo){const g=geo.toNonIndexed();g.computeVertexNormals();return g}
export function catchPoint(ray,spots,depth,px){
 let best=Infinity,result
 const near=V(),hit=V()
 for(const s of spots){
  if(s.pulling||s.state!==0&&!(s.k===6&&s.state===1))continue
  const item=s.hair||s.pearl||s.plug
  if(!item||![0,5,6,7].includes(s.k))continue
  const curve=s.hair?.geometry.parameters.path
  const pts=curve?curve.getPoints(16):[V(0,0,s.k===0?.16:.42)]
  for(let i=0;i<pts.length;i++){
   const a=s.g.localToWorld(pts[i].clone()),b=s.g.localToWorld((pts[i+1]||pts[i]).clone())
   if(!curve)b.z+=.001
   const dist=Math.sqrt(ray.distanceSqToSegment(a,b,near,hit))
   const limit=Math.max(curve?.18:.45,Math.min(1.85,px*8))
   if(dist>limit||dist>=best||ray.origin.distanceTo(near)>depth+.35)continue
   best=dist;result={s,item,offset:s.g.worldToLocal(hit.clone())}
  }
 }
 return result
}
export function tension(seconds,pixels){
 const clamp=T.MathUtils.smoothstep(seconds,0,.115)
 return clamp*Math.min(1,Math.max(pixels/26,seconds/1.35))
}
