// The workspace keeps the source image in memory only. Preferences use a device-local key.
function workspaceUI(){
 beauty.hidden=mode!==walk;let inPlan=mode===flat
 paper.hidden=checks.hidden=!inPlan
 paletteBar.hidden=!exterior
 historyTools.hidden=mode!==model
 document.querySelector('.zoom').hidden=mode===walk
 model.classList.toggle('on',mode===model&&!exterior)
 shellView.textContent='الواجهة'
 hint.textContent=exterior?'واجهة مقترحة · اسحب لتدوير المبنى':'اسحب للتدوير · قرّب بإصبعين'
 for(let b of paletteBar.children)b.classList.toggle('active',+b.dataset.skin===(state.skin||0))
 if(inPlan){paper.style.transform='';requestAnimationFrame(plotPlan)}
}
function openProject(){
 welcome.hidden=true
 resume.hidden=false
 workspaceUI();draw()
}
landing.onclick=()=>{welcome.hidden=false;resume.hidden=false}
resume.onclick=openProject
start.onclick=()=>file.click()
demo.onclick=()=>{sample.click();openProject()}
review.onclick=()=>change(flat)
for(let b of paletteBar.children)b.onclick=()=>save(()=>{state.skin=Number(b.dataset.skin)})
function resetPaper(){paper.style.transform='';paperX=paperY=0}
let paperX=0,paperY=0,touchMap=new Map()
let paperTap=null
paper.onpointerdown=e=>{paperTap=touchMap.size?null:[e.x,e.y];paper.setPointerCapture(e.pointerId);touchMap.set(e.pointerId,e)}
paper.onpointermove=e=>{
 let p=touchMap.get(e.pointerId);if(!p)return;if(paperTap&&Math.hypot(e.x-paperTap[0],e.y-paperTap[1])>6)paperTap=null
 if(touchMap.size===2){
  let other=Array.from(touchMap.values()).find(q=>q.pointerId!==e.pointerId)
  zoomBy(Math.hypot(e.x-other.x,e.y-other.y)/Math.max(1,Math.hypot(p.x-other.x,p.y-other.y)))
 }else{paperX+=e.x-p.x;paperY+=e.y-p.y}
 touchMap.set(e.pointerId,e);positionPaper()
}
function positionPaper(){
 let a=(zoom-1)*.5
 paperX=Math.max(-paper.clientWidth*a,Math.min(paperX,paper.clientWidth*a))
 paperY=Math.max(-paper.clientHeight*a,Math.min(paperY,paper.clientHeight*a))
 paper.style.transform='translate('+paperX+'px,'+paperY+'px) scale('+zoom+')'
}
paper.onpointerup=paper.onpointercancel=e=>{
 touchMap.delete(e.pointerId)
 if(!paperTap||overlay.hidden||e.type==='pointercancel')return
 paperTap=null
 let rect=paper.getBoundingClientRect(),{x,y,u,W,H}=projection(),k=Math.min(rect.width/W,rect.height/H)
 let px=((e.clientX-rect.left-(rect.width-W*k)/2)/k-x)/u,py=((e.clientY-rect.top-(rect.height-H*k)/2)/k-y)/u
 let best=15/(u*k),index=-1
 plan.doors.forEach(([a,b,c,d],i)=>{
  let dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((px-a)*dx+(py-b)*dy)/(dx*dx+dy*dy)))
  let v=Math.hypot(a+t*dx-px,b+t*dy-py)
  if(v<best){index=i;best=v}
 })
 if(index<0)return
 doorText.textContent=state.closed?.[index]?'هل تبي تعيد الفتحة في هذا الموقع؟':'هل تبي تسدّ هذه الفتحة بجدار؟ تقييم المساحات يبقى حسب القراءة الأولى.'
 doorToggle.textContent=state.closed?.[index]?'إعادة الفتحة':'سدّ الفتحة'
 doorToggle.onclick=()=>{doorDialog.close();save(()=>{state.closed=state.closed||{};state.closed[index]=!state.closed[index]})}
 doorDialog.showModal()
}
function projection(){
 let [x,y,u]=plan.bounds||[30,30,100]
 return {x,y,u,W:sheet.naturalWidth,H:sheet.naturalHeight}
}
function plotPlan(){
 if(mode!==flat)return
 let {x,y,u,W,H}=projection();if(!W||!H)return
 const a=paper.clientWidth,b=paper.clientHeight,k=Math.min(a/W,b/H),f=Math.min(devicePixelRatio,3)
 overlay.width=a*f;overlay.height=b*f
 let g=overlay.getContext('2d');g.scale(f,f);g.translate((a-W*k)/2+x*k,(b-H*k)/2+y*k);g.scale(u*k,u*k)
 g.lineWidth=2.35/(u*k);g.lineCap='round'
 function stroke(lines,c){g.strokeStyle=c;g.beginPath();for(let [a,b,c,d] of lines){g.moveTo(a,b);g.lineTo(c,d)}g.stroke()}
 stroke(allWalls(),'#00ac79');stroke(plan.doors.filter((_,i)=>!state.closed?.[i]),'#ed7a20')
 g.scale(1/(u*k),1/(u*k));g.textAlign='center';g.textBaseline='middle';g.font='bold 11px Arial'
 plan.rooms.forEach(([,a,b],i)=>{g.fillStyle='#0b3932';g.beginPath();g.arc(a*u*k,b*u*k-11,10,0,7);g.fill();g.fillStyle='white';g.fillText(i+1,a*u*k,b*u*k-11)})
 summary.textContent=plan.rooms.length+' مساحة · '+plan.doors.filter((_,i)=>!state.closed?.[i]).length+' فتحة'
}
sheet.onload=plotPlan
layer.onclick=()=>{overlay.hidden=!overlay.hidden;layer.textContent=overlay.hidden?'إظهار التتبّع':'إخفاء التتبّع'}
let marks=[]
function paintRuler(){
 let g=ruler.getContext('2d')
 g.drawImage(sheet,0,0,ruler.width,ruler.height)
 if(!marks.length)return
 g.lineWidth=5;g.strokeStyle='#ef652b';g.fillStyle='#0a5749'
 g.beginPath();for(let [x,y] of marks)g.lineTo(x,y);g.stroke()
 for(let [x,y] of marks){g.beginPath();g.arc(x,y,12,0,Math.PI*2);g.fill();g.stroke()}
}
measure.onclick=()=>{
 if(!sheet.naturalWidth)return
 marks=[];known.value='';calc.textContent='';ruler.width=1000;ruler.height=Math.min(2100,Math.round(1000*sheet.naturalHeight/sheet.naturalWidth))
 cal.showModal();paintRuler()
}
ruler.onpointerdown=e=>{
 if(marks.length===2)marks=[]
 let b=ruler.getBoundingClientRect()
 marks.push([(e.clientX-b.left)*ruler.width/b.width,(e.clientY-b.top)*ruler.height/b.height]);paintRuler();calculate()
}
function calculate(){
 if(marks.length!==2){calc.textContent='حدّد النقطة الثانية';return}
 let [[a,b],[c,d]]=marks,{W,H,u}=projection(),len=Math.hypot((a-c)*W/ruler.width,(b-d)*H/ruler.height)/u
 if(len<.2){calc.textContent='اختر نقطتين أبعد';return}
 let value=+(plan.w*Number(known.value)/len).toFixed(2)
 calc.textContent=value?'عرض البيت بعد الضبط '+value+' م':'أدخل الطول المعروف'
 return value
}
known.oninput=calculate
calibrate.onsubmit=e=>{e.preventDefault();let v=calculate();if(!(v>=3&&v<=100)){calc.textContent='حدّد نقطتين وطولًا يعطي عرضًا بين ٣ و١٠٠ م';return}
 cal.close();save(()=>{state.w=v;state.calibrated=true});change(model,!!plan.facades);say('تم ضبط المقياس')}
names.onclick=()=>{
 fields.replaceChildren()
 plan.rooms.forEach(([label],i)=>{let row=document.createElement('label'),input=document.createElement('input');row.className='row';row.textContent=i+1;input.maxLength=32;input.value=state.names?.[i]||label.split(' · ')[0];row.append(input);fields.append(row)})
 roomsDlg.showModal()
}
rename.onsubmit=e=>{e.preventDefault();save(()=>{state.names=Array.from(fields.querySelectorAll('input'),x=>x.value.trim())});roomsDlg.close()}
function roomLabel(label,i){
 let [name,area]=label.split(' · ')
 return (state.names?.[i]||name)+(area?' · '+(parseFloat(area)*scale*scale).toFixed(1)+' م²':'')
}
onresize=()=>{draw();plotPlan()}
window.backManzel=()=>{
 let dlg=document.querySelector('dialog[open]')
 if(dlg){dlg.close();return true}
 if(!welcome.hidden)return false
 if(!panel.hidden){closePanel.click();return true}
 if(mode!==model){change(model);return true}
 welcome.hidden=false;return true
}
activate('sample');change(model)
