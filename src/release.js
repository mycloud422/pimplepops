import * as T from 'three'
const V=(...args)=>new T.Vector3(...args),ease=T.MathUtils.smoothstep
const periods={2:1.26,3:1.46,4:2.58,5:1.05,6:.94,7:.82}
const pulses={
 2:[[.38,.82,.08]],
 3:[[.08,1.17,-.12],[.39,.91,.22]],
 4:[[.07,1.33,.12],[.32,1.55,-.29],[.61,1.2,.36]]
}
function body(s,geometry,color,roughness){
 const m=new T.Mesh(geometry,new T.MeshPhysicalMaterial({color,roughness,clearcoat:.19}))
 s.g.add(m);return m
}
export function expose(s){
 if(s.k===6){
  s.pearl=body(s,new T.SphereGeometry(.52,24,16),0xfff0c9,.47)
  s.pearl.scale.set(.92,.78,1.1);s.pearl.position.z=.27
 }
 if(s.k===3){
  const opening=body(s,new T.SphereGeometry(.32,20,10),0x8e3822,.39)
  opening.scale.set(1,.47,.3);opening.position.z=.56
 }
}
export function begin(s){
 s.pulling=true;s.age=0;s.pulse=0
 if(s.k===4)s.cut=true
 if(s.k<=4){
  s.stream=body(s,new T.SphereGeometry(1,20,28),[0,0,0xffebbb,0xffe698,0xeac27e][s.k],.24)
  s.stream.visible=false
  s.template=s.stream.geometry.attributes.position.array.slice()
 }else if(s.hair){
  s.root=body(s,new T.SphereGeometry(.12,12,10),0xe5bf95,.42)
  s.root.scale.set(.8,.8,1.65);s.root.visible=false
 }
}
// Compress the dome, then bend a continuous column of material towards the skin.
function drain(s,t,fluids){
 const k=s.k,slow=k===4,phase=slow?t*3%1:t
 const rise=ease(phase,0,.38),fold=ease(phase,.32,.96)
 const amount=rise*(1-ease(phase,.73,1))
 const h=(k===2?2.65:k===3?1.88:2.14)*amount
 const radius=(k===2?.46:k===3?.74:.95)*Math.sqrt(amount)
 const z=s.r*.66*s.dome.scale.z
 const m=s.stream,p=m.geometry.attributes.position
 m.visible=amount>.001
 for(let i=0;i<p.count;i++){
  const x=s.template[i*3],u=(s.template[i*3+1]+1)*.5,y=s.template[i*3+2]
  const r=radius*(1+.09*Math.sin(u*12+s.id))
  const bend=fold*u*u
  p.setXYZ(i,x*r+.31*Math.sin(4*u)*u*rise,-y*r-bend*2.2, z*.86+h*u*(1-.87*bend)+.19*fold*u)
 }
 p.needsUpdate=true;m.geometry.computeVertexNormals();m.frustumCulled=false
 const events=pulses[k]
 while(s.pulse<events.length&&t>=events[s.pulse][0]){
  const [,size,x]=events[s.pulse++]
  const origin=V(x,-.14,0).applyQuaternion(s.g.quaternion).add(s.g.position)
  fluids[k].bleed(origin,size*(s.deep?1.35:1))
 }
}
export function advanceRelease(s,dt,fluids,finish){
 s.age+=dt
 const t=Math.min(1,s.age/(periods[s.k]*(s.deep?1.6:1)))
 if(s.dome)s.dome.scale.z=(s.k===3?.55:s.k===6?.68:1)*(1-.95*ease(t,.03,.88))
 if(s.k<=4)drain(s,t,fluids)
 else{
  const item=s.pearl||s.hair
  const lift=ease(t,.12,.89),snap=ease(t,.28,.39)
  const height=lift*3.8+snap*.64
  item.position.set(height*.6,0,height+(s.pearl?.27:0))
  item.rotation.y=lift*.47
  item.scale.multiplyScalar(1-ease(t,.91,1))
  if(s.hair){
   s.hair.scale.y=(s.k===5?1-.65*lift:1)*(1-ease(t,.91,1))
   s.root.position.copy(item.position)
   s.root.visible=t>.29&&t<.96
  }
 }
 if(t===1){
  s.pulling=false
  s.hair=s.pearl=s.stream=s.template=s.root=null
  finish(s)
 }
}
