themes.push({name:'جوز وكتان',accent:'#805942',cloth:'#e4d5be',wood:'#98684b'},{name:'زيتوني هادئ',accent:'#647251',cloth:'#c6c7ad',wood:'#be9873'},{name:'حجر وفحم',accent:'#344345',cloth:'#d8d5cf',wood:'#66594e'})
function tailored(list,style,area){
 if(style<3)return list
 const small=area<16
 switch(list[0]){
 case 0:return [small?15:style===4?19:15,style===5?8:37,small?22:23,16,small?17:36,5,38]
 case 1:return [small?29:30,27,4,small?17:28,32,38]
 case 9:return [9,16,33,22,5,38]
 case 13:return [25,6,6,6,6,36,5]
 case 7:return [7,14,26,36,10]
 default:return list
 }
}
const guide=document.createElement('button'),sheetGuide=document.createElement('dialog')
guide.id='guide';guide.setAttribute('aria-label','راسم، مساعد التصميم')
guide.innerHTML=`<svg viewBox="0 0 100 110" aria-hidden="true" style="width:100%;height:100%;stroke:none;fill:none">
<circle cx="50" cy="58" r="45" fill="#165447"/>
<path d="M19 91Q20 65 50 65T81 91Q52 116 19 91" fill="#edf6f4"/>
<path d="M28 98V71L39 66L50 92L61 66L72 71V98Q50 109 28 98" fill="#ffad20"/>
<path d="M34 70V100M66 70V100" stroke="#fff8ce" stroke-width="5"/>
<g class="nod"><rect x="22" y="20" width="56" height="52" rx="24" fill="#df9a62"/>
<path d="M23 49Q23 76 50 75Q78 75 77 49L66 59Q49 51 34 59" fill="#392e28"/>
<path d="M44 62Q50 68 56 62" stroke="white" stroke-width="3"/>
<g fill="#212927" class="eyes"><circle cx="38" cy="45" r="3.5"/><circle cx="62" cy="45" r="3.5"/></g>
<path d="M19 33Q19 6 50 6Q81 6 81 33" fill="#ffbc28"/><rect x="44" y="3" width="12" height="28" rx="5" fill="#ffdc63"/><rect x="14" y="28" width="72" height="9" rx="4" fill="#ffce40"/></g>
<g class="wave"><path d="M73 85L87 65" stroke="#fafafa" stroke-width="13"/><path d="M86 68L85 56M88 65L94 54M87 65L99 60" stroke="#e6a472" stroke-width="6" stroke-linecap="round"/></g>
<path d="M13 81L50 93" stroke="#a8ddec" stroke-width="12"/><path d="M16 81L48 91" stroke="white" stroke-width="2"/></svg><span>راسم</span>`
sheetGuide.id='sheetGuide';document.body.append(guide,sheetGuide)
let roomChoice='صالة',lookChoice=3
function guidePanel(lib=false){
 sheetGuide.innerHTML='<div class="title"><strong>'+(lib?'مكتبة الأثاث · '+types.length:'راسم · مهندس الديكور')+'</strong><button onclick="sheetGuide.close()">×</button></div>'
 const group=()=>{const el=document.createElement('div');el.className='options';sheetGuide.append(el);return el}
 function choice(el,text,action,on=false){let b=document.createElement('button');b.textContent=text;b.onclick=action;b.classList.toggle('picked',on);el.append(b);return b}
 function label(t){let h=document.createElement('h4');h.textContent=t;sheetGuide.append(h)}
 if(lib){
  let input=document.createElement('input');input.placeholder='ابحث عن قطعة';sheetGuide.append(input)
  const el=group()
  types.forEach((s,i)=>choice(el,s,()=>{sheetGuide.close();if(mode!==walk)change(walk);endTouch();add=i;say('انقر مرتين على الأرض لوضع القطعة')}))
  input.oninput=()=>{for(let b of el.children)b.hidden=!b.textContent.includes(input.value.trim())}
 }else{
  label('وش نجهّز؟')
  let rooms=group()
  for(let n of ['صالة','مجلس','غرفة نوم','مكتب','غرفة طعام','مطبخ'])choice(rooms,n,()=>{roomChoice=n;guidePanel()},roomChoice===n)
  label('اختر طابع الغرفة')
  let looks=group()
  for(let i of [3,4,5,0,1,2]){
   let s=themes[i],b=choice(looks,s.name,()=>{lookChoice=i;guidePanel()},lookChoice===i)
   let chip=document.createElement('i');chip.style.background='linear-gradient(90deg,'+s.wood+' 33%,'+s.cloth+' 33% 66%,'+s.accent+' 66%)';b.prepend(chip)
  }
  const buttons=group()
  choice(buttons,'عاين الاقتراح',()=>{sheetGuide.close();if(mode!==walk)change(walk);endTouch();beginPreview(roomChoice,lookChoice)},true)
  choice(buttons,'تصفّح الأثاث',()=>guidePanel(true))
 }
 if(!sheetGuide.open)sheetGuide.showModal()
}
guide.onclick=()=>{
 const label=plan.rooms[+places.value||0]?.[0]||''
 roomChoice=['مجلس','غرفة نوم','مطبخ','مكتب','صالة'].find(n=>label.includes(n)||n==='غرفة نوم'&&label.includes('نوم'))||'صالة'
 guidePanel()
}
