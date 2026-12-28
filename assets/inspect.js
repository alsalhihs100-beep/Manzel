let copiedFinish=null
// Resolve the closest visible object, including the glass and the ceiling.
function inspectKey(mesh){
 if(!mesh)return ''
 const d=mesh.userData
 for(const k of ['item','windowId','door','baseboard','wall'])if(d[k]!=null&&d[k]>=0)return k+':'+d[k]
 for(const k of ['lamp','stairs','floor','ceiling'])if(d[k])return k+':0'
 return ''
}
let inspected=null
function dismissTools(){
 if(!inspected)return
 inspected=null;inspector.hidden=true;document.body.classList.remove('inspecting')
 selected=currentWin=side=-1;detailOpen=focusWall=false;lastTap=null
 requestDraw()
}
function inspectHit(h){
 movingItem=-1
 if(!h.target||draft||cinema)return
 dismissTools()
 const [kind,id]=h.target.split(':')
 inspected={kind,i:Number(id),all:false}
 samples.hidden=tray.hidden=true
 document.body.classList.add('inspecting');inspector.hidden=false
 objectTools.scrollTop=0
 showInspector();requestDraw()
}
objectDone.onclick=dismissTools
objectUndo.onclick=()=>{
 if(!inspected||!historyBack.length)return
 const {kind,i}=inspected
 undo.click()
 if((kind==='item'&&(!state.show||!state.items[i]))||(kind==='windowId'&&!state.windows[i]))return dismissTools()
 showInspector()
}
function showInspector(){
 if(!inspected)return
 const {kind,i,all}=inspected
 selected=kind==='item'?i:-1;detailOpen=true
 const titles={baseboard:'وزرة الأرضية',wall:'الجدار',floor:'الأرضية',door:'الباب',lamp:'الإنارة',stairs:'الدرج',ceiling:'السقف',windowId:'النافذة',item:types[state.items[i]?.t]||'الأثاث'}
 objectName.textContent=titles[kind]
 objectUndo.disabled=!historyBack.length
 let scrolls=Array.from(objectTools.children,e=>e.scrollLeft)
 objectTools.replaceChildren()
 function row(className=''){
  const div=document.createElement('div');div.className='strip '+className;objectTools.append(div);return div
 }
 function option(group,text,action,active=false){
  const b=document.createElement('button');b.textContent=text;b.type='button'
  b.classList.toggle('chosen',active);b.setAttribute('aria-pressed',String(active))
  b.onclick=()=>{action();showInspector()};group.append(b);return b
 }
 function choose(group,labels,active,change){
  labels.forEach((t,j)=>option(group,t,()=>save(()=>change(j)),active===j))
 }
 function swatch(group,v,name,action,active){
  const b=option(group,name,()=>save(action),active),pic=document.createElement('i')
  if(v<0)pic.style.background='#fff'
  else{
   const [j,q]=swatches[v]
   pic.style.background='url('+['slabs','tiles','skins'][j]+'.webp) '+(q%2?100:0)+'% '+(q>1?100:0)+'% / 204% 204%'
  }
  b.prepend(pic)
 }
 function paint(value,set){
  const group=row('inks')
  for(const [n,c] of [['أبيض','#ffffff'],['عاجي','#f7f3ea'],['رملي','#dac5aa'],['جوز','#815135'],['زيتوني','#7a886c'],['أزرق','#536d80'],['رمادي','#afb6bd'],['فحمي','#2b3034'],['جبس','#f3f2ed'],['كتان','#ebe1cf'],['طحيني','#b9a689'],['مشمي','#e6af87'],['طيني','#a95638'],['عنابي','#753843'],['وردي','#d8aba6'],['سماوي','#b6d8de'],['بحري','#274962'],['كحلي','#19283c'],['مريمي','#aab29b'],['أراك','#425a3b'],['فيروزي','#21746e'],['خردلي','#bf903d'],['بني','#49352d'],['أسود','#171918']]){
   const b=option(group,'',()=>save(()=>set(c)),c===value)
   b.style.backgroundColor=c;b.setAttribute('aria-label',n)
  }
  const custom=document.createElement('input');custom.type='color';custom.value=value||'#ffffff';custom.setAttribute('aria-label','لون مخصص')
  custom.title='اختيار لون';custom.onchange=()=>{save(()=>set(custom.value));showInspector()};group.append(custom)
 }
 function slider(name,value,min,max,action){
  const group=row('meter'),label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
  label.textContent=name;input.type='range';input.min=min;input.max=max;input.step=.05;input.value=value;input.setAttribute('aria-label',name)
  input.oninput=()=>out.textContent=Number(input.value).toFixed(2)
  input.oninput();input.onchange=()=>{action(+input.value);showInspector()};group.append(label,input,out)
 }
 function lightOptions(){
  const g=row()
  ;['نهار','غروب','ليل'].forEach((t,j)=>option(g,t,()=>save(()=>{state.light=j;state.dark=false}),!state.dark&&state.light===j))
  option(g,state.dark?'تشغيل':'إطفاء',()=>save(()=>state.dark=!state.dark))
  if(!state.dark)slider('شدة الإضاءة',state.brightness??1,.25,2,v=>save(()=>state.brightness=v))
 }
 if(kind==='wall'){
  const g=row()
  objectName.textContent='الجدار · '+(wallGroups[i]||[i]).reduce((n,k)=>n+wallsMeasure(k),0).toFixed(2)+' م تقريبًا'
  option(g,'هذا الجدار',()=>inspected.all=false,!all)
  option(g,'كل الجدران',()=>inspected.all=true,all)
  function wallFinish(id,color){
   if(all){state.finishes={};state.cladding=id;state.paint={};if(color)state.base=color}
   else finishSpan(i,id,color)
  }
  const active=all?state.cladding:cladding(i),color=all?state.base:state.paint[i]||state.base
  option(g,'أبيض نقي',()=>save(()=>wallFinish(-1,'#ffffff')),active<0&&color==='#ffffff')
  const tab=inspected.page??(active<0?0:1),nav=row('sections')
  ;['دهان','كسوة'].forEach((n,j)=>option(nav,n,()=>inspected.page=j,tab===j))
  if(!tab)paint(active<0?color:null,c=>wallFinish(-1,c))
  else{
  const mats=row('mats')
  finishesList.forEach((n,j)=>swatch(mats,j,n,()=>wallFinish(j),active===j))
  }
  const actions=row()
  if(mode===walk)option(actions,'تركيب سبليت',()=>{dismissTools();mountSplit(i)})
  option(actions,'نسخ التشطيب',()=>{copiedFinish={id:active,color};say('اختر الجدار الآخر ثم الصق التشطيب')})
  if(copiedFinish)option(actions,'لصق التشطيب',()=>save(()=>wallFinish(copiedFinish.id,copiedFinish.id<0?copiedFinish.color:null)))
 }else if(kind==='floor'){
  const mats=row('mats')
  swatch(mats,-1,'أبيض',()=>state.f=13,state.f===13)
  ;[4,0,2,6,3,7,1].forEach((id,j)=>swatch(mats,id,fNames[j+6],()=>state.f=j+6,state.f===j+6))
  if(state.f!==13){
   const g=row()
   choose(g,['مطفي','مصقول'],+!!state.gloss,j=>state.gloss=!!j)
   if(![1,4,12].includes(state.f))choose(row(),['60×60','60×120','120×120','120×240'],state.format,j=>state.format=j)
  }
 }else if(kind==='windowId'){
  currentWin=i
  const win=state.windows[i]
  if(!win)return dismissTools()
  const page=inspected.page||0,nav=row('sections')
  ;['المظهر','المقاسات','الزجاج والستائر'].forEach((label,j)=>option(nav,label,()=>{inspected.page=j;objectTools.scrollTop=0},page===j))
  if(page===0){
  choose(row(),winNames,win.type,v=>win.type=v)
  paint(win.c,c=>win.c=c)
  option(row(),'إزالة النافذة',()=>{save(()=>state.windows.splice(i,1));dismissTools()})
  }else if(page===1){
  const L=wallsMeasure(win.i),margin=win.w/2+.06
  if(L>margin*2+.05)slider('المركز (م)',win.pos*L,margin,L-margin,v=>updateWin('pos',v/L))
  slider('العرض بالمتر',win.w,.45,Math.min(4,wallsMeasure(win.i)-.14),v=>updateWin('w',v))
  slider('الارتفاع',win.h,.5,state.h-.15-.23,v=>updateWin('h',v))
  if(win.type!==3)slider('الجلسة',win.sill,.15,state.h-.8,v=>updateWin('sill',v))
  }else{
   choose(row(),['شفاف','دخاني','حليبي'],win.tint||0,j=>win.tint=j)
   if(plan.facades?.[win.i])choose(row(),['بلا ستارة','أبيض','كتان'],win.drapes??(state.show&&state.items.length&&win.w>1.15?1:0),j=>win.drapes=j)
  }
 }else if(kind==='door'){
  const style=state.jambs?.[i]||{}
  function jamb(k,v){state.jambs??={};state.jambs[i]={...style,[k]:v}}
  choose(row(),['إطار فقط','سحّاب مفتوح','سحّاب مغلق'],style.leaf||0,j=>jamb('leaf',j))
  choose(row(),['دهان','خشب'],+!!style.wood,j=>jamb('wood',!!j))
  paint(style.color||state.trim,c=>jamb('color',c))
  choose(row(),['رفيع','متوسط','عريض'],[.05,.075,.12].indexOf(style.width||.075),j=>jamb('width',[.05,.075,.12][j]))
 }else if(kind==='ceiling'||kind==='lamp'){
  lightOptions()
  paint(state.ceilingColor||'#ffffff',c=>state.ceilingColor=c)
  if(kind==='ceiling')slider('ارتفاع السقف',state.h,2.3,6,v=>save(()=>state.h=v))
 }else if(kind==='baseboard'){
  paint(state.skirting||'#f6f7f8',c=>state.skirting=c)
  slider('ارتفاع الوزرة',state.plinth||.1,.05,.25,v=>save(()=>state.plinth=v))
 }else if(kind==='stairs'){
  choose(row(),['حجر','خشب'],+!!state.stepWood,j=>state.stepWood=!!j)
  paint(state.stepColor||'#ffffff',c=>state.stepColor=c)
 }else if(kind==='item'){
  const o=state.items[i]
  if(!o)return dismissTools()
  const g=row()
  if(o.t===splitId){
   slider('ارتفاع التركيب (م)',Math.min(o.level??state.h-.58,state.h-.41),1.55,state.h-.41,v=>modify('level',v))
  }else{
  option(g,'تدوير ٤٥°',()=>modify('r',(o.r+45)%360))
  option(g,'تحريك',()=>{dismissTools();selected=i;detailOpen=true;add=-1;say('اسحب القطعة أو انقر مرتين على الأرض لوضعها');movingItem=i})
  }
  if(o.t===splitId||o.t===splitId+1)option(g,o.running===false?'إضاءة المؤشر':'إطفاء المؤشر',()=>modify('running',o.running===false))
  option(g,'حذف',()=>{save(()=>state.items.splice(i,1));dismissTools()})
  paint(o.c,c=>o.c=c)
  if(o.t!==splitId)slider('الحجم',o.size,.4,2,v=>modify('size',v))
 }
 Array.from(objectTools.children).forEach((e,i)=>e.scrollLeft=scrolls[i]||0)
}
let movingItem=-1
function placePicked(e){
 const h=hit(e)
 if(h.target==='floor:0'&&validSpot(h.x,h.z)&&state.items[movingItem]){
  const id=movingItem
  save(()=>Object.assign(state.items[id],{x:h.x,z:h.z}))
  movingItem=-1;inspectHit({target:'item:'+id})
 }else{movingItem=-1;selected=-1;inspectHit(h)}
}

// The door opening is measured between wall centre lines. Keep the jamb selectable when open.
function fitDoor(style,band,length,x,z,angle,finish){
 const width=length-band-.016,top=2.15-band/2-.008
 if(width<.25)return
 const ca=Math.cos(angle),sa=Math.sin(angle)
 function part(u,y,v,w,h,d,mat){
  return box(x+u*ca+v*sa,y,z-u*sa+v*ca,w,h,d,mat,angle)
 }
 const shade=surface('#696c6c'),handle=surface('#77664d')
 handle.metalness=.6;handle.roughness=.29
 if(style.leaf===2){
  for(const s of [-1,1])part(s*(width/2+.003),top/2,0,.006,top,.04,shade)
  part(0,top/2+.006,0,width,top-.012,.047,finish)
  for(const s of [-1,1]){
   for(const u of [-width/2+.06,width/2-.06])part(u,top/2,.024*s,.005,top-.02,.002,shade)
   const u=width/2-.11
   part(u,1.02,.03*s,.045,.16,.014,handle)
   part(u,1.055,.057*s,.022,.023,.062,handle)
   part(u-.05,1.055,.09*s,.13,.022,.026,handle)
  }
 }else if(style.leaf===1){
  part(-width/2+.012,top/2,0,.035,top,.052,finish)
  part(-width/2+.032,1.04,0,.012,.17,.028,handle)
  part(0,.003,0,width,.006,.022,shade)
 }
}
