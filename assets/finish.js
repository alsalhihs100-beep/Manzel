// Join only collinear spans touching one another or the same opening.
let wallGroups=[],headers=[]
function connectWalls(){
 const walls=allWalls(),lines=walls.concat(plan.doors)
 const spans=lines.map(([x,y,u,v])=>({x,y,u,v,len:Math.hypot(u-x,v-y)}))
 const parent=spans.map((_,i)=>i)
 function root(i){while(parent[i]!==i)i=parent[i];return i}
 for(let i=0;i<spans.length;i++){
  let a=spans[i];if(!a.len)continue
  let dx=(a.u-a.x)/a.len,dy=(a.v-a.y)/a.len
  for(let j=0;j<i;j++){
   let b=spans[j]
   const offset=(x,y)=>Math.abs((x-a.x)*dy-(y-a.y)*dx)
   if(Math.max(offset(b.x,b.y),offset(b.u,b.v))>.065)continue
   const p=(b.x-a.x)*dx+(b.y-a.y)*dy,q=(b.u-a.x)*dx+(b.v-a.y)*dy
   if(Math.max(p,q)<-.13||Math.min(p,q)>a.len+.13)continue
   parent[root(i)]=root(j)
  }
 }
 const groups=new Map()
 wallGroups=walls.map((_,i)=>{
  let k=root(i);if(!groups.has(k))groups.set(k,[])
  const group=groups.get(k);group.push(i);return group
 })
 headers=plan.doors.map((_,j)=>groups.get(root(walls.length+j))?.[0])
}
function finishSpan(i,id,color){
 state.finishes??={}
 for(const k of wallGroups[i]||[i]){
  state.finishes[k]=id
  if(color)state.paint[k]=color
  else delete state.paint[k]
 }
}

const toolbox=document.createElement('dialog')
toolbox.id='toolbox'
document.body.append(toolbox)
const dock=document.createElement('div')
dock.id='compactDock'
document.body.append(dock)
function tool(parent,title,action){
 const button=document.createElement('button')
 button.textContent=title;button.onclick=()=>{toolbox.close();action()}
 parent.append(button)
}
function openTools(){
 toolbox.replaceChildren()
 const title=document.createElement('strong');title.textContent='أدوات المنزل';toolbox.append(title)
 tool(toolbox,'إغلاق',()=>{})
 const grid=document.createElement('div');toolbox.append(grid)
 const tabs=document.createElement('section');tabs.className='sections';grid.before(tabs)
 function show(j){
  grid.replaceChildren()
  Array.from(tabs.children).forEach((e,k)=>e.classList.toggle('chosen',k===j))
  function link(label,node){tool(grid,label,()=>node.click());grid.lastChild.disabled=node.disabled}
  if(j===0){
   tool(grid,'الأثاث',()=>guidePanel(true));link('التصميم',design)
   if(mode===walk){link('تأثيث ذكي',smartRoom);link('الإنارة',power)}
   link('تراجع',undo);link('إعادة',redo)
  }else if(j===1){
   if(window.SceneFile?.tour)tool(grid,'جولة Godot',()=>sendScene(true))
   link('الواجهة',front);link('استعادة الزاوية',home)
   if(mode===walk){link('الغرفة التالية',nextRoom);link('سرعة المشي',pace);link('لقطة عالية الدقة',beauty)}
   if(exterior)link('تغيير المسافة',angle)
   tool(grid,['نهار','غروب','ليل'][state.light]+' ↻',()=>save(()=>{state.light=(state.light+1)%3;state.dark=false}))
  }else{
   tool(grid,state.rural===false?'التحويل للقرية':'التحويل للحديقة',()=>save(()=>state.rural=state.rural===false))
   link('المقاسات والجودة',config);link('مخطط جديد',upload)
   if(plan.bounds)tool(grid,'مقارنة المخطط',comparePlan)
   tool(grid,'تصدير GLB',sendScene)
  }
 }
 ;['تعديل','عرض','المشروع'].forEach((name,j)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>show(j);tabs.append(b)})
 show(0)
 toolbox.showModal()
}
tool(dock,'الأدوات',openTools)
tool(dock,'تجوّل',()=>change(mode===walk?model:walk))
tool(dock,'الخامات',()=>fabric.click())
function syncDock(){dock.children[1].textContent=mode===walk?'المجسّم':'تجوّل'}
