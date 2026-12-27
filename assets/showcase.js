let deck=[],previewKey='',detailOpen=false
function isStack(){return mode===model&&!exterior&&panel.hidden}
function radial(){return (mode===walk||!panel.hidden)&&tabN===0&&selected>=0&&!!state.items[selected]&&!detailOpen}
function deckGap(){return +lift.value/100*Math.max(3.8,Math.max(plan.w,plan.d)*scale*.55)}
function makeDeck(shape,w,d,h){
 const start=world.children.length
 const tile=mesh(new T.ExtrudeGeometry(shape,{depth:.14,bevelEnabled:false}),paving(false),0,h+.025,0)
 tile.rotation.x=-Math.PI/2
 const brass=surface('#bc8c50'),edgeLight=surface('#ffd491')
 edgeLight.emissive.set('#ffa258')
 plan.floor.forEach(([x,z],i)=>{
  let [u,v]=plan.floor[(i+1)%plan.floor.length],len=Math.hypot(u-x,v-z)*scale
  if(len<.02)return
  for(let [y,H,m] of [[.21,.13,brass],[.012,.033,edgeLight]])box((x+u)*scale/2,h+y,(v+z)*scale/2,len,H,.07,m,Math.atan2(z-v,u-x))
 })
 if(plan===samplePlan){
  piece(item(0,3,2),-10);piece(item(2,3,3.4),-11)
  for(let x of [1,5,8,10])piece(item(5,x,1),-12)
  for(let [x,z] of [[.6,.6],[5.5,.6],[.6,4],[5.5,4]])box(x*scale,1.16,z*scale,.09,2.32,.09,brass)
  for(let i=0;i<15;i++)box((.6+i*.35)*scale,2.34,2.3*scale,.14,.1,3.7*scale,wood)
 }
 deck=world.children.slice(start)
 deck.forEach((o,i)=>{o.userData.baseY=o.position.y+(i>plan.floor.length*2?h+.165:0)})
 positionDeck()
}
function positionDeck(){for(const o of deck){o.position.y=o.userData.baseY+deckGap();o.visible=+lift.value>1;o.castShadow=+lift.value<10}}
lift.oninput=()=>{positionDeck();draw()}
function syncLayout(){
 document.body.classList.toggle('stack',isStack())
 document.body.classList.toggle('radial',radial());document.body.classList.toggle('placing',mode===walk&&add>=0)
 lift.hidden=!isStack();orbit.hidden=doneItem.hidden=!radial()
 shots.hidden=!exterior;dial.hidden=mode===walk||!panel.hidden||isStack()
 dial.style.setProperty('--time',[-62,0,62][state.light]+'deg')
}
function updateShowcase(){
 if(radial()){
  const o=state.items[selected],p=new T.Vector3((o.x-plan.w/2)*scale,.5,(o.z-plan.d/2)*scale).project(camera)
  orbit.style.left=Math.min(view.clientWidth-132,Math.max(132,(p.x+1)*view.clientWidth/2))+'px'
  orbit.style.top=Math.max(168,Math.min(view.clientHeight-76,(1-p.y)*view.clientHeight/2))+'px'
 }
 if(panel.hidden&&refreshThumb){
  refreshThumb=false
  const c=exterior?entryShot:mode===walk?roomShot:houseShot
  const sw=Math.min(view.width,view.height*1.25),sh=sw*.8
  if(sw>0)c.getContext('2d').drawImage(view,(view.width-sw)/2,(view.height-sh)/2,sw,sh,0,0,120,96)
 }
 if(exterior&&previewKey!==key){
  previewKey=key
  requestAnimationFrame(()=>{
   if(!exterior||previewKey!==key)return
   const saved=[yaw,tilt,zoom]
   change(walk);change(model);change(model,true)
   ;[yaw,tilt,zoom]=saved;draw()
  })
 }
}
let dialStart=null
dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);dialStart=e.clientX}
dial.onpointerup=e=>{
 if(dialStart==null)return
 const b=dial.getBoundingClientRect(),x=(e.clientX-b.left)/b.width
 const n=Math.abs(e.clientX-dialStart)<5?(state.light+1)%3:Math.max(0,Math.min(2,Math.floor(x*3)))
 dialStart=null;save(()=>state.light=n)
}
doneItem.onclick=()=>mode===walk?endTouch():selectTab(0)
function radialActions(){
 const actions=[
 ['تدوير',icons.reset,()=>modify('r',(state.items[selected].r+45)%360)],
 ['تحريك','M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3',()=>say('اسحب القطعة أو المس موقعها الجديد')],
 ['نسخ','M8 8h13v13H8zM5 16H3V3h13v2',copyItem],
 ['اللون والحجم',icons.settings,()=>{if(mode===walk){showColors();return}detailOpen=true;ui();panel.scrollTop=0;draw()}],
 ['حذف','M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',()=>{tray.hidden=true;removeItem()}]]
 actions.forEach(([label,path,fn],i)=>{
  let b=document.createElement('button'),a=(i-2)*.56
  b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
  b.style.left=114*Math.sin(a)+'px';b.style.top=-114*Math.cos(a)+'px';b.onclick=fn;orbit.append(b)
 })
}
