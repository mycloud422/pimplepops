import * as T from 'three'
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const V=(...v)=>new T.Vector3(...v)
const rows=38,sides=14

// A continuous, tapered strand. The exposed end oxidizes while the root stays pale.
export function plug(s){
 const geom=new T.PlaneGeometry(1,1,sides,rows)
 const colors=[],tip=new T.Color(s.k===0?0x321e16:0xa57947)
 const wax=new T.Color(s.k===0?0xe1b47b:0xffe6ad)
 for(let j=0;j<=rows;j++){
  const u=j/rows
  const c=wax.clone().lerp(tip,ease(u,.78,.96)).multiplyScalar(.8+.2*u)
  for(let i=0;i<=sides;i++)colors.push(c.r,c.g,c.b)
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let m=new T.Mesh(geom,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.39,clearcoat:.17,side:T.DoubleSide}))
 m.frustumCulled=false
 s.g.add(m);s.plug=m
 shape(s,0,V(5.6,0,8.4))
}
function shape(s,t,end){
 const geo=s.plug.geometry,p=geo.attributes.position
 const release=ease(t,.53,.99),rise=ease(t,0,.68)
 const r=s.k===0?.345:.263
 const start=V(0,0,-r*1.65*(1-ease(t,.26,.62)))
 const peak=V(.94*rise,.12*rise,r*.56+rise*(s.k===0?2.85:4.2))
 peak.lerp(end,ease(t,.58,.94))
 start.lerp(end,release)
 const axis=peak.clone().sub(start).normalize()
 const x=V(0,1,0).cross(axis).normalize(),y=axis.clone().cross(x)
 for(let j=0;j<=rows;j++){
  let u=j/rows,phase=s.id*4.7+u*5.5
  let center=start.clone().lerp(peak,u)
  let curl=rise*(1-release)*Math.sin(Math.PI*u)
  center.addScaledVector(x,curl*((s.k===0?.12:.38)*Math.sin(phase)-.24))
  center.addScaledVector(y,curl*.17*Math.cos(phase))
  let radius=r*(.94-.38*rise*(1-u))*(1-.12*Math.sin(u*14))*(1-ease(t,.89,1))
  radius*=Math.sqrt(ease(u,0,.16)*(1-ease(u,.85,1)))
  for(let i=0;i<=sides;i++){
   let a=i*Math.PI*2/sides
   let v=center.clone().addScaledVector(x,radius*Math.cos(a)).addScaledVector(y,radius*.88*Math.sin(a))
   p.setXYZ(j*(sides+1)+i,v.x,v.y,v.z)
  }
 }
 p.needsUpdate=true;geo.computeVertexNormals()
}
export function extract(s,tool,head){
 const target=tool.localToWorld(V(5.56,0,8.31))
 s.end=head.worldToLocal(target)
 s.age=0;s.pulling=true;s.returning=false;s.started=performance.now()
}
export function cancel(s){
 if(s?.pulling&&s.age<1)s.returning=true
}
export function advance(s,dt,finish){
 if(!s.pulling)return
 if(s.returning)s.age=Math.max(0,s.age-dt*9)
 else s.age+=dt
 // Keep the root seated for the full hold, then let it snap into the nozzle.
 const t=s.age<1?.52*(s.soft?Math.sqrt(s.age):s.age):.52+.48*Math.min(1,(s.age-1)/.32)
 const end=s.end.clone().sub(s.g.position).applyQuaternion(s.g.quaternion.clone().invert())
 shape(s,t,end)
 if(s.returning&&s.age===0){s.pulling=false;s.returning=false}
 if(t>=1){s.pulling=false;s.plug=null;finish(s)}
}
