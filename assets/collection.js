const collection=[
 ['كنبة سحاب',2.15,1,.88,0],['كرسي بوكلية',.9,.88,.84,6],['بوف دائري',.68,.68,.45,6],['بنش مدخل',1.45,.48,.48,0],['أريكة زاوية',2.85,1.65,.91,0],['شيزلونج',.94,1.75,.85,6],
 ['طاولة قهوة بيضاوية',1.22,.68,.39,2],['طاولة جانبية',.48,.48,.55,2],['طاولات متداخلة',1.12,.72,.46,2],['كونسول رخامي',1.5,.42,.88,9],['سفرة دائرية',1.3,1.3,.79,13],['جزيرة مطبخ',2,.94,.94,7],
 ['كومود',.55,.46,.56,4],['تسريحة بمرآة',1.25,.5,1.77,9],['سرير مفرد',1.14,2.15,1.04,1],['سرير منخفض',1.94,2.24,.87,1],['خزانة أدراج',1.18,.5,1,4],['مرآة طولية',.76,.28,1.92,4],
 ['مكتبة مفتوحة',1.58,.37,2.08,4],['فاصل خشبي',1.68,.32,2.35,4],['دولاب أحذية',1,.36,1.16,4],['ركن قهوة',1.44,.56,1.65,7],['وحدة تلفاز منخفضة',2.15,.45,.58,8],['مصباح كروي',.46,.46,1.52,12]
]
collection.forEach(([name,w,d,h,base])=>{types.push(name);sizes.push([w,d,h]);paths.push(paths[base]);searchTerms.push(searchTerms[base]);category.add(new Option(name,types.length-1))})
function crafted(t,b,fabric,oak,dark,linen,brass,stone,black){
 const [W,D,H]=sizes[t],w=W-.04,d=D-.04,h=H-.02
 const part=(x,y,z,a,c,e,m,g=softEdge)=>b(x,y,z,a,c,e,m,g)
 const disk=(x,y,z,a,c,e,m)=>part(x,y,z,a,c,e,m,tube)
 const legs=(height)=>{for(let x of [-1,1])for(let z of [-1,1])disk(x*(w/2-.075),height/2,z*(d/2-.075),.048,height,.048,brass)}
 const books=(x,y,z)=>{for(let j=0;j<4;j++){let a=.16+(j%3)*.036;part(x+j*.042,y+a/2,z,.035,a,.13,[linen,dark,oak,brass][j])}}
 if(t<=20){
  if(t===17){disk(0,.06,0,w*.86,.12,d*.86,brass);part(0,.24,0,w,.37,d,fabric,cloud);return}
  if(t===18){legs(.29);part(0,.3,0,w,.06,d,oak);part(0,.39,0,w,.14,d,fabric,cloud);return}
  const n=t===19?3:t===15?2:1
  for(let j=0;j<n;j++){
   let a=w/n,x=-w/2+(j+.5)*a,l=t===19&&j!==0?.92:d,z=(l-d)/2
   part(x,.11,z,a-.05,.16,l-.08,dark)
   part(x,.31,z,a,.33,l,fabric,cloud)
   part(x,.59,-d/2+.16,a,.48,.33,fabric,cloud).rotateX(-.12)
   part(x,.61,-d/2+.36,a*.68,.37,.18,j%2?fabric:linen,pill).rotateX(-.23)
  }
  for(let s of [-1,1])part(s*(w/2-.084),.49,-d/2+.44,.17,.32,.77,fabric,cloud)
 }else if([21,22,23,25].includes(t)){
  function table(x,z,a,c,e){disk(x,e*.47,z,a*.46,e*.92,c*.46,oak);disk(x,.018,z,a*.53,.036,c*.53,brass);disk(x,e-.038,z,a,.064,c,stone);disk(x,e-.08,z,a*.94,.024,c*.94,brass)}
  if(t===23){table(-.18,0,.7,.66,h);table(.29,.08,.48,.48,.31)}else table(0,0,w,d,h)
 }else if(t===24){for(let j of [-1,1])part(j*w*.33,h/2,0,.16,h-.05,d*.87,oak);part(0,h-.04,0,w,.08,d,stone)}
 else if(t===29||t===30){
  part(0,.19,0,w,.29,d,oak);part(0,.4,.04,w-.1,.22,d-.19,linen,cloud)
  part(0,h/2,-d/2+.075,w,h,.15,fabric,cloud)
  for(const x of t===29?[0]:[-.44,.44])part(x,.59,-.66,.73,.2,.42,linen,pill)
  part(0,.525,.39,w-.04,.098,d*.57,fabric,cloud);part(0,.59,.77,w-.02,.048,.28,linen)
 }else if(t===32||t===38){
  disk(0,.035,0,w,.07,d,oak)
  if(t===38){disk(0,.65,0,.038,1.26,.038,brass);part(0,1.3,0,.4,.4,.4,state.dark?linen:glow(),ball)}
  else{part(0,.98,0,w,1.84,.07,brass,cloud);part(0,.98,.036,w-.06,1.78,.026,surface('#b8cacc'),cloud)}
 }else if(t===33||t===34){
  const n=t===34?16:3
  for(let j=0;j<n;j++)part((j/(n-1)-.5)*(w-.05),h/2,0,.048,h,d*.91,oak)
  for(let j=0;j<=5;j++){
   if(t===34&&j&&j!==5)continue
   part(0,.03+(h-.06)*j/5,0,w,.05,d,oak)
   if(t===33&&j<5)books(j%2?.16:-.55,.055+(h-.06)*j/5,0)
  }
 }else{
  const y=t===28?.78:t===36?.9:h
  if(t===28)legs(.55)
  const low=t===28?.55:.08
  part(0,(low+y)/2,-.024,w-.02,y-low,d-.06,oak)
  part(0,y-.024,0,w,.048,d,[26,28,36].includes(t)?stone:oak)
  const cols=t===27?1:t===37?4:2,rows=t===31||t===35?3:t===27?2:1
  for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
   const a=w/cols,c=(y-low-.05)/rows,x=(j+.5)*a-w/2
   part(x,low+(i+.5)*c,d/2-.036,a-.014,c-.015,.04,oak)
   part(x,low+(i+.77)*c,d/2-.008,.105,.011,.015,brass)
  }
  if(t===28){disk(0,1.27,-.17,.86,.052,.86,brass).rotateX(Math.PI/2);disk(0,1.27,-.14,.8,.03,.8,surface('#bac9cc')).rotateX(Math.PI/2)}
  if(t===36){for(let side of [-1,1])part(side*(w/2-.038),1.23,-.205,.045,.69,.08,brass);part(0,1.57,-.16,w,.05,.19,oak);books(-.46,1.595,-.16);part(-.35,1.11,0,.43,.4,.35,black);part(-.35,1.21,.18,.4,.1,.06,brass);for(let x of [.15,.33,.51])disk(x,.979,0,.117,.155,.117,linen)}
 }
}
