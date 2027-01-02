import * as T from 'three'
const vec=()=>new T.Vector3()
export function suitable(sample,h,r){
 if(!h||h.normal.z<.42)return false
 for(let i=0;i<12;i++){
  const theta=i*Math.PI/6,span=Math.max(1.2,r*1.65)
  const q=sample(h.point.x+span*Math.cos(theta),h.point.y+span*Math.sin(theta))
  if(!q||q.normal.dot(h.normal)<.63||q.point.distanceTo(h.point)>span*2.35)return false
 }
 return true
}

// Subdivide only triangles directly under a bump. Keep the source triangle
// and barycentric weights so each point follows facial motion and suction.
export function mound(geo,s){
 const p=geo.attributes.originalP||geo.attributes.position,indices=geo.index
 const center=s.g.position.clone(),r=s.r,normal=new T.Vector3(0,0,1).applyQuaternion(s.g.quaternion)
 const inv=s.g.quaternion.clone().invert()
 const tri=new T.Triangle(),near=vec(),q=vec(),a=vec(),b=vec(),c=vec()
 const weights=[],xyz=[],colors=[],faces=[]
 const span=r*1.6
 const cap=new T.Color(({2:0xffedcc,3:0xffe6a1,4:0xc8705e,5:0xba6859,6:0xfff5db})[s.k])
 const edge=new T.Color([3,4,5].includes(s.k)?0xc96754:0xe2a181)
 for(let i=0;i<(indices||p).count;i+=3){
  const ia=indices?indices.getX(i):i,ib=indices?indices.getX(i+1):i+1,ic=indices?indices.getX(i+2):i+2
  tri.a.fromBufferAttribute(p,ia);tri.b.fromBufferAttribute(p,ib);tri.c.fromBufferAttribute(p,ic)
  if(tri.closestPointToPoint(center,near).distanceToSquared(center)>span*span||tri.getNormal(q).dot(normal)<.45)continue
  const steps=Math.min(36,Math.max(5,Math.ceil(Math.max(tri.a.distanceTo(tri.b),tri.b.distanceTo(tri.c),tri.a.distanceTo(tri.c))*6/r)))
  const rows=[]
  for(let j=0;j<=steps;j++){
   let row=[];rows.push(row)
   for(let l=0;l<=steps-j;l++){
    const u=j/steps,v=l/steps,w=1-u-v
    q.copy(tri.a).multiplyScalar(w).addScaledVector(tri.b,u).addScaledVector(tri.c,v)
    const t=q.distanceTo(center)/r
    const lift=r*.69*Math.exp(-1.6*t*t)*(1-T.MathUtils.smoothstep(t,1,1.6))
    const color=cap.clone().lerp(edge,T.MathUtils.smoothstep(t,.18,.73))
    row.push(xyz.length/3)
    xyz.push(0,0,0);colors.push(color.r,color.g,color.b,1-T.MathUtils.smoothstep(t,.34,1.6))
    weights.push(ia,ib,ic,w,u,v,lift)
   }
  }
  for(let j=0;j<steps;j++)for(let l=0;l<steps-j;l++){
   faces.push(rows[j][l],rows[j+1][l],rows[j][l+1])
   if(l<steps-j-1)faces.push(rows[j+1][l],rows[j+1][l+1],rows[j][l+1])
  }
 }
 const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(xyz,3)
 g.setIndex(faces);g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.58,polygonOffset:true,polygonOffsetFactor:-1}))
 s.g.add(mesh)
 let height=1
 function sync(){
  const live=geo.attributes.position
  for(let i=0;i<weights.length;i+=7){
   a.fromBufferAttribute(live,weights[i]);b.fromBufferAttribute(live,weights[i+1]);c.fromBufferAttribute(live,weights[i+2])
   q.copy(a).multiplyScalar(weights[i+3]).addScaledVector(b,weights[i+4]).addScaledVector(c,weights[i+5])
   q.sub(s.g.position).applyQuaternion(inv)
   pos.setXYZ(i/7,q.x,q.y,q.z+weights[i+6]*height)
  }
  pos.needsUpdate=true;g.computeVertexNormals()
 }
 sync()
 return {sync,scale:{get z(){return height},set z(value){height=value;sync()}}}
}
