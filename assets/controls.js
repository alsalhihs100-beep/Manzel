{
 const rail=document.querySelector('nav')
 const make=(id,label,path)=>{
  const b=typeof id==='string'?document.createElement('button'):id
  if(typeof id==='string')b.id=id
  b.setAttribute('aria-label',label)
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
  rail.append(b)
  return b
 }
 const smart=make("smartRoom","الذكاء الاصطناعي","M10 3Q10 11 2 12Q10 12 10 21Q11 12 19 12Q11 11 10 3ZM19 2v6M16 5h6M19 16v5M16.5 18.5h5")
 smart.title="الذكاء الاصطناعي";smart.onclick=()=>{endTouch();roomLabel.value=typeof suggestName==="function"?suggestName():"";roomPrompt.showModal();roomLabel.focus()}
 const rewind=make("rewindRoom","تراجع","M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12");rewind.onclick=()=>{endTouch();undo.click()}
 make(front,'الواجهة',icons.cube)
 make(model,'كشف السقف','M3 10 12 4l9 6v10H3zM9 20v-7h6v7M2 6l10-5 10 5')
 make(walk,'التجول',icons.foot)
 make(angle,'تغيير المسافة',icons.full)
 const room=make('nextRoom','الغرفة التالية','M3 21h18M6 21V3h12v18M10 12h.1M13 10l3 2-3 2')
 room.onclick=()=>{places.selectedIndex=(places.selectedIndex+1)%places.options.length;reset()}
 make(design,'التصميم','M3 19l1-5L16 2l5 5L9 19l-6 1zM13 5l5 5')
 make(fabric,'الخامات','M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5')
 const sunButton=make('sunButton','تغيير الإضاءة','M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1')
 sunButton.onclick=()=>save(()=>state.light=(state.light+1)%3)
 make(home,'استعادة الزاوية',icons.reset)
 make(config,'المقاسات',icons.settings)
 make(upload,'استيراد صورة',icons.up)
 const stick=document.createElement('div')
 stick.id='stick';stick.setAttribute('aria-label','عصا التحكم بالحركة')
 stick.innerHTML='<svg viewBox="0 0 100 100"><path d="M45 13l5-5 5 5M45 87l5 5 5-5M13 45l-5 5 5 5M87 45l5 5-5 5"/></svg><i></i>'
 document.body.append(stick)
 let pid=null,dx=0,dy=0,last=0,frameId
 function update(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const radius=r.width*.31,len=Math.max(radius,Math.hypot(x,y))
  dx=x/len;dy=y/len
  stick.lastChild.style.transform='translate('+dx*radius+'px,'+dy*radius+'px)'
 }
 let vx=0,vy=0
 function tick(now){
  if(pid===null)return
  const dt=Math.max(0,Math.min(.055,(now-last)/1000));last=now
  if(Math.hypot(dx,dy)>.09){
   if(mode===walk){
    const blend=1-Math.exp(-dt*21),gain=Math.pow(Math.hypot(dx,dy),.45)
    vx+=(dx*gain-vx)*blend;vy+=(dy*gain-vy)*blend
    move(vx*dt*speed,-vy*dt*speed)
   }
   else{
    yaw+=dx*dt*1.65
    
    tilt=Math.max(exterior?-.025:.08,Math.min(1.49,tilt-dy*dt*1.1))
    draw()
   }
  }
  frameId=requestAnimationFrame(tick)
 }
 function stop(e){
  if(e?.pointerId!=null&&pid!==e.pointerId)return
  cancelAnimationFrame(frameId);pid=null;vx=vy=dx=dy=0;stick.lastChild.style.transform=''
 }
 stick.onpointerdown=e=>{
  if(pid!==null)return
  pid=e.pointerId;stick.setPointerCapture(pid);update(e);last=performance.now();frameId=requestAnimationFrame(tick)
 }
 stick.onpointermove=e=>{if(pid===e.pointerId)update(e)}
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=stop
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop)
 rail.addEventListener('click',stop,true)
}
radialActions()
