{
 const ctx=paper.getContext('2d')
 let points=[],ratio,width
 function update(){
  const w=paper.width,h=paper.height
  ratio=Math.min(w/sheet.naturalWidth,h/sheet.naturalHeight)
  const a=sheet.naturalWidth*ratio,b=sheet.naturalHeight*ratio
  ctx.clearRect(0,0,w,h)
  ctx.drawImage(sheet,(w-a)/2,(h-b)/2,a,b)
  ctx.strokeStyle='#df4818';ctx.lineWidth=4
  ctx.beginPath()
  for(const [x,y] of points)ctx.lineTo(x,y)
  ctx.stroke()
  for(const [x,y] of points){
   ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke()
  }
  applyScale.disabled=true
  preview.textContent=points.length<2?'اختر نقطتين متباعدتين على نفس المخطط':'أدخل الطول أو اضغط لإعادة التحديد'
  if(points.length!==2||!(+lengthM.value>0))return
  const [[x,y],[u,v]]=points,dist=Math.hypot(x-u,y-v)
  width=+(plan.w*plan.bounds[2]*ratio*Number(lengthM.value)/dist).toFixed(2)
  if(dist<30||width<3||width>100){preview.textContent='راجع النقطتين والطول المدخل';return}
  preview.textContent='العرض '+width+' م · العمق '+(width*plan.d/plan.w).toFixed(2)+' م'
  applyScale.disabled=false
 }
 measure.onclick=async()=>{
  try{await sheet.decode()}catch{return fail('تعذّر فتح الصورة')}
  points=[];lengthM.value='';ruler.showModal()
  paper.width=paper.clientWidth*3;paper.height=paper.clientHeight*3;update()
 }
 paper.onclick=e=>{
  const r=paper.getBoundingClientRect(),x=(e.clientX-r.left)*paper.width/r.width,y=(e.clientY-r.top)*paper.height/r.height
  if(Math.abs(x-paper.width/2)>sheet.naturalWidth*ratio/2||Math.abs(y-paper.height/2)>sheet.naturalHeight*ratio/2)return
  if(points.length===2)points=[]
  points.push([x,y]);update()
 }
 lengthM.oninput=update
 applyScale.onclick=()=>{
  ruler.close();options.close()
  save(()=>{state.w=width;state.calibrated=true},false)
  syncInputs();change(model,exterior)
 }
}
