export function gestures(canvas,rotate,panZoom,stop){
 const fingers=new Map(),button=document.querySelector('#move')
 let moving=false,gesture=false,pending,timer
 const down=canvas.onpointerdown,move=canvas.onpointermove,up=canvas.onpointerup
 function clear(){clearTimeout(timer);pending=null}
 function reset(){clear();fingers.clear();gesture=false;stop()}
 button.onclick=()=>{reset();moving=!moving;button.classList.toggle('active',moving);button.textContent=moving?'Treat':'Move';document.querySelector('#hint').textContent=moving?'Drag to orbit · Pinch or slide two fingers':'Touch skin to treat'}
 document.querySelector('#tools').addEventListener('click',()=>{moving=false;button.classList.remove('active');button.textContent='Move'})
 function pair(){
  const [a,b]=fingers.values()
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(8,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function start(){if(pending){const e=pending;clear();down(e)}}
 canvas.onpointerdown=e=>{
  if(e.pointerType!=='touch')return down(e)
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)
  if(fingers.size>1){clear();stop();gesture=true;return}
  gesture=moving
  if(!gesture){pending=e;timer=setTimeout(start,115)}
 }
 canvas.onpointermove=e=>{
  if(e.pointerType!=='touch')return move(e)
  const old=fingers.get(e.pointerId);if(!old)return
  const before=fingers.size===2&&pair();fingers.set(e.pointerId,e)
  if(before)return panZoom(before,pair())
  if(gesture){if(moving&&fingers.size===1)rotate(e.clientX-old.clientX,e.clientY-old.clientY);return}
  if(pending&&Math.hypot(pending.clientX-e.clientX,pending.clientY-e.clientY)<6)return
  start();move(e)
 }
 canvas.onpointerup=e=>{
  if(e.pointerType!=='touch')return up(e)
  if(!gesture&&fingers.has(e.pointerId)){start();up(e)}
  fingers.delete(e.pointerId);if(!fingers.size)gesture=false
 }
 canvas.onpointercancel=reset
 window.addEventListener('blur',reset)
}
