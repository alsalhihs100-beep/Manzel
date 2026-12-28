function endTouch(){movingItem=-1;lastTap=null;
 tray.hidden=true;selected=add=-1;detailOpen=false;build(true)
}
function trayButton(label,html,action){
 const b=document.createElement('button')
 b.setAttribute('aria-label',label);b.innerHTML=html;b.onclick=action;tray.append(b)
}
function toggleTray(){
 if(!tray.hidden){endTouch();return}
 selected=add=-1;tray.innerHTML='';tray.hidden=false
 types.forEach((label,i)=>trayButton(label,'<svg viewBox="0 0 44 34"><path d="'+paths[i]+'"/></svg>',()=>{
  tray.hidden=true;add=i;draw()
 }))
 trayButton('إلغاء','×',endTouch);build(true)
}
function showColors(){
 tray.innerHTML='';tray.hidden=false
 for(let c of palette)trayButton('لون '+c,'<i style="background:'+c+'"></i>',()=>partColor(c))
 for(let d of [-1,1])trayButton(d<0?'تصغير':'تكبير',d<0?'−':'+',()=>modify('size',Math.max(.4,Math.min(2,state.items[selected].size+d*.1))))
 trayButton('إغلاق','×',()=>tray.hidden=true)
}
function validSpot(x,z){
 if(!Number.isFinite(x+z)||!inside(x,z))return false
 return !allWalls().some(([a,b,c,d])=>{
  const X=c-a,Z=d-b,t=Math.max(0,Math.min(1,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1)))
  return Math.hypot(x-a-X*t,z-b-Z*t)<(plan.thick||.2)/2+.08/scale
 })
}
function walkTap(e){
 const h=hit(e);tray.hidden=true
 if(add<0&&h.part!=null){
  inspectHit(h);return
 }
 if(selected<0&&add<0)return
 if(!validSpot(h.x,h.z)||h.w&&h.w.distance<ray.ray.origin.distanceTo(new T.Vector3((h.x-plan.w/2)*scale,0,(h.z-plan.d/2)*scale))-.01)return
 save(()=>{
  if(add>=0){state.show=true;state.items.push(item(add,h.x,h.z));selected=state.items.length-1;add=-1}
  else Object.assign(state.items[selected],{x:h.x,z:h.z})
 })
 inspectHit({target:"item:"+selected})
}
{
 const start=view.onpointerdown,movePointer=view.onpointermove,finish=view.onpointerup
 let hold=null
 view.onpointerdown=e=>{
  if(hold?.active&&pts.size){state=JSON.parse(hold.before);hold=null;build(true)}
  if(draft||cinema){lastTap=null;down(e);press=null;hold=null;return}
  start(e)
  if(mode!==walk||pts.size!==1||add>=0||movingItem<0){hold=null;return}
  const {part}=hit(e)
  if(part==null||part!==selected)return
  let o=state.items[part]
  hold={meshes:world.children.filter(m=>m.userData.item===part),id:part,x:e.clientX,y:e.clientY,ox:o.x,oz:o.z,dist:Math.max(.5,Math.hypot(px-o.x,pz-o.z)),before:JSON.stringify(state)}
 }
 view.onpointermove=e=>{
  if(!hold||mode!==walk)return movePointer(e)
  const dx=e.clientX-hold.x,dy=e.clientY-hold.y
  if(!hold.active&&Math.hypot(dx,dy)<6)return
  press=null;hold.active=true;selected=hold.id;tray.hidden=true
  let factor=2*Math.tan(camera.fov*Math.PI/360)*hold.dist/view.clientHeight
  let x=hold.ox+factor*(dx*Math.cos(yaw)-dy*Math.sin(yaw)),z=hold.oz+factor*(dx*Math.sin(yaw)+dy*Math.cos(yaw))
  if(!validSpot(x,z))return
  let o=state.items[selected]
  for(const m of hold.meshes){m.position.x+=(x-o.x)*scale;m.position.z+=(z-o.z)*scale}
  Object.assign(o,{x,z});requestDraw()
 }
 view.onpointerup=view.onpointercancel=e=>{
  if(hold?.active){
   if(e.type==='pointercancel')state=JSON.parse(hold.before)
   else{historyBack.push(hold.before);forward=[];persist()}
   build(true)
  }
  if(hold?.active&&movingItem>=0){movingItem=-1;inspectHit({target:"item:"+hold.id})}
  hold=null;finish(e)
 }
}

