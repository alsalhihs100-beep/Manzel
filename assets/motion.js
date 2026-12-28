// Keep the point under the fingers fixed on the orbit target plane.
let panX=0,panY=0,anchor=null
function applyPan(w,h){
 if(mode===walk)return
 panX=Math.max(-w*.95,Math.min(w*.95,panX));panY=Math.max(-h*.95,Math.min(h*.95,panY))
 camera.setViewOffset(w,h,(!exterior&&!isStack()?shift():0)-panX,-panY,w,h)
}
function zoomBy(k,x,y,dx=0,dy=0){
 const r=view.getBoundingClientRect(),old=zoom
 zoom=Math.max(mode===walk?.68:.48,Math.min(mode===walk?3.5:7,zoom*k))
 const factor=zoom/old
 if(mode===walk){
  const unit=2*Math.tan(77*Math.PI/360)/r.height
  if(x!=null){
   const turn=(v,d)=>Math.atan(v*unit/old)-Math.atan((v+d)*unit/zoom)
   yaw+=turn(x-r.left-r.width/2,dx)
   tilt=Math.max(-1.38,Math.min(1.38,tilt-turn(y-r.top-r.height/2,dy)))
  }
 }else{
  const sx=(!exterior&&!isStack()?shift():0)
  const ox=(x??r.left+r.width/2)-r.left-r.width/2+sx,oy=(y??r.top+r.height/2)-r.top-r.height/2
  panX+=dx+(1-factor)*(ox-panX);panY+=dy+(1-factor)*(oy-panY)
 }
 requestDraw()
}
function pair(){
 const [a,b]=pts.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
}
function trackDown(e){
 view.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)
 if(pts.size===2)anchor=pair()
}
function trackMove(e){
 let prev=pts.get(e.pointerId);if(!prev)return
 pts.set(e.pointerId,e)
 if(pts.size>2)return
 if(pts.size===2){
  let p=pair()
  if(anchor)zoomBy(p.d/anchor.d,anchor.x,anchor.y,p.x-anchor.x,p.y-anchor.y)
  anchor=p;return
 }
 const dx=e.x-prev.x,dy=e.y-prev.y
 if(mode!==walk&&(e.buttons&6||e.shiftKey)){panX+=dx;panY+=dy}
 else{
  const rate=mode===walk?2.1/zoom/Math.max(1,view.clientHeight):.0068/Math.max(1,Math.sqrt(zoom))
  yaw-=dx*rate;tilt=Math.max(mode===walk?-1.38:exterior?-.04:.09,Math.min(1.52,tilt+dy*rate))
 }
 requestDraw()
}
function trackUp(e){pts.delete(e.pointerId);anchor=pts.size===2?pair():null}
view.onlostpointercapture=e=>{if(pts.has(e.pointerId))view.onpointercancel({type:'pointercancel',pointerId:e.pointerId})}
view.oncontextmenu=e=>e.preventDefault()
view.addEventListener('wheel',e=>{
 if(!plan)return
 e.preventDefault()
 const n=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1)
 zoomBy(Math.exp(-Math.max(-240,Math.min(240,n))*(e.ctrlKey?.006:.0016)),e.clientX,e.clientY)
},{passive:false})

// Separate controls for a flat plan or a finished render.
function inspectImage(canvas){
 const frame=document.createElement('div'),touches=new Map()
 frame.className='zoomFrame';canvas.before(frame);frame.append(canvas)
 let x=0,y=0,z=1
 function apply(){
  const bound=(n,size)=>Math.max(-size*(z-1)/2,Math.min(size*(z-1)/2,n))
  x=bound(x,frame.clientWidth);y=bound(y,frame.clientHeight)
  canvas.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
 }
 function point(){
  let [a,b=a]=touches.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function magnify(a,b){
  const r=frame.getBoundingClientRect(),v=z
  z=Math.max(1,Math.min(8,z*b.d/a.d))
  x+=b.x-a.x+(1-z/v)*(a.x-r.left-r.width/2-x)
  y+=b.y-a.y+(1-z/v)*(a.y-r.top-r.height/2-y);apply()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
 canvas.onpointermove=e=>{if(!touches.has(e.pointerId))return;const a=point();touches.set(e.pointerId,e);magnify(a,point())}
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId)
 canvas.onwheel=e=>{e.preventDefault();magnify({x:e.x,y:e.y,d:1},{x:e.x,y:e.y,d:Math.exp(-e.deltaY*.002)})}
 function resetImage(){touches.clear();z=1;x=y=0;apply()}
 canvas.ondblclick=resetImage
 frame.closest('dialog').addEventListener('close',resetImage)
}
window.addEventListener('DOMContentLoaded',()=>{inspectImage(still);inspectImage(overlay)})
