// Reproducible terrain and spreading, multi-stem arak crowns.
function localTexture(key,paint,alpha=false){
 if(cache.has(key))return cache.get(key)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768
 let seed=73+key.charCodeAt(key.length-1)
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 paint(canvas.getContext('2d'),rnd)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,roughness:1,alphaTest:alpha?.42:0,side:alpha?T.DoubleSide:T.FrontSide})
 m.userData.fixed=true;cache.set(key,m);return m
}
function arakTexture(k){
 return localTexture('arak'+k,(g,r)=>{
  const tips=[]
  function twig(x,y,a,len,n){
   const u=x+Math.sin(a)*len,v=y-Math.cos(a)*len
   g.lineWidth=n*n*.58+1;g.strokeStyle=n>3?'#644831':'#57472f';g.lineCap='round'
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(u-x)*.36,y+(v-y)*.6,u,v);g.stroke()
   if(!n){tips.push([u,v]);return}
   for(let s of [-1,1])twig(u,v,a*.78+s*(.22+r()*.58),len*(.66+r()*.17),n-1)
  }
  for(let j=-4;j<=4;j++)twig(384+j*5,756,j*.31,128+r()*27,5)
  tips.sort((a,b)=>a[1]-b[1])
  for(let [u,v] of tips){
   const tone=r()*26
   for(let j=0;j<115;j++){
    let a=r()*6.28,t=Math.sqrt(r()),x=u+Math.sin(a)*t*53,y=v+Math.cos(a)*t*48
    let l=13+tone+12*r()+(v-y)*.22
    g.fillStyle='hsl('+(77+r()*25)+',36%,'+l+'%)'
    g.beginPath();g.ellipse(x,y,3+r()*5,2+r()*2,r()*3,0,6.29);g.fill()
   }
  }
 },true)
}
function village(w,d){
 const earth=localTexture('earth',(g,r)=>{
  g.fillStyle='#c29f76';g.fillRect(0,0,768,768)
  for(let i=0;i<55000;i++){
   const a=i<700?24:1.8
   g.fillStyle=r()<.5?'#61402725':'#ffefc72b'
   g.beginPath();g.ellipse(r()*768,r()*768,.5+r()*a,.5+r()*a*.58,r(),0,6.29);g.fill()
  }
 })
 earth.map.repeat.set(31,31)
 box(w/2,-.36,d/2,240,.22,240,earth)
 box(w/2,-.25,d/2,w+2,.08,d+2,paving(false))
 box(w/2,-.264,d+7,195,.055,4.9,paving(true))
 box(w/2,-.27,-6,180,.058,3.8,surface('#cdb48f'))
 const radius=Math.max(90,Math.hypot(w,d)+45)
 if(panorama.naturalWidth){
  const t=new T.Texture(panorama);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
  t.offset.y=.68;t.repeat.y=.31;t.wrapS=T.MirroredRepeatWrapping;t.repeat.x=2
  const sky=mesh(new T.CylinderGeometry(radius,radius,radius*1.8,64,1,true),new T.MeshBasicMaterial({map:t,side:T.BackSide,color:[0xfff9ea,0xffbb8b,0x243450][state.light]}),w/2,0,d/2)
  sky.castShadow=sky.receiveShadow=false
 }
 const trim=surface('#e6d8bd'),shade=surface('#45433a')
 for(const [x,z,j] of [[-14,-14,0],[w*.6,-19,1],[w+18,-8,2],[-19,d*.6,1],[w+16,d+14,0],[w*.38,d+22,2],[-13,d+15,1]]){
  const m=surface(['#ba916c','#dfc6a5','#efe3cd'][j]),h=3.1+j*.36
  box(x,h/2-.25,z,9,h,7,m)
  box(x,h-.21,z,9.24,.18,7.22,trim)
  box(x+2,h+.25,z+.54,3,.95,2.8,m)
  for(let s of [-1,1]){
   for(let u of [-2.7,0,2.7])box(x+u,1.6,z+s*3.51,1.1,1.2,.045,shade)
   box(x+s*4.51,1.6,z, .05,1.1,1.45,shade)
   box(x+s*6,.51,z,.16,1.52,10,m)
   box(x,.51,z+s*5,12,1.52,.16,m)
   box(x+2,.55,z+s*5.02,2.4,1.6,.18,shade)
  }
 }
 let k=0
 for(const [x,z,h] of [[-4,1,3],[w+4,d*.65,3.3],[2,-3.6,3.2],[w*.82,-4,2.5],[w*.6,d+3.3,2.6],[-4,d+3,3],[w+4,-9,3.7],[-5,d+12,2.6],[w*.22,d+13,3.6]]){
  for(let a of [.28,1.85]){
   let tree=mesh(new T.PlaneGeometry(h*1.32,h),arakTexture(k++%3),x,h/2-.29,z)
   tree.rotation.y=a+Math.floor((k-1)/2)*.37;tree.userData.arak=true
  }
 }
}
const splitId=types.length
const additions=[
 ['مكيف سبليت',1.12,.24,.34,8],['مكيف دولابي',.52,.4,1.84,14],['غسالة',.62,.63,.86,14],['نشافة',.62,.62,.86,14],['فرن غاز',.86,.65,.91,7],['غسالة صحون',.61,.61,.86,14],['برادة ماء',.37,.36,1.32,14],['جلسة أرضية',1.95,.84,.72,0],['مسند مجلس',.65,.28,.46,6],['طاولة ضيافة',.87,.53,.34,2],['ركن بخور',.44,.44,.78,2],['جزيرة مطبخ',1.86,.86,.92,7],['خزانة أحذية بمقعد',1.33,.46,.56,4],['مقعد بار',.44,.44,.82,6],['رف حديد',.94,.36,1.82,4]]
for(const [name,w,d,h,base] of additions){
 types.push(name);sizes.push([w,d,h]);paths.push(paths[base]);searchTerms.push(name);category.add(new Option(name,types.length-1))
}
function extraPiece(o,b,cloth,wood,metal,stone,black){
 const k=o.t-splitId,[w,d,h]=sizes[o.t],body=surface(o.c),steel=surface('#858989'),glass=surface('#233138')
 steel.metalness=.72;steel.roughness=.3
 const part=(x,y,z,W,H,D,m=body,g=softEdge)=>b(x,y,z,W,H,D,m,g)
 const face=(y,W,H,m,x=0)=>part(x,y,d/2,W,H,.025,m)
 const legs=(y)=>{for(let x of [-1,1])for(let z of [-1,1])part(x*(w/2-.04),y/2,z*(d/2-.04),.044,y,.044,black)}
 if(k===0||k===1){
  const y=k?0:Math.min(state.h-.41,o.level??state.h-.58)
  part(0,y+h/2,0,w,h,d,body,roundGeo)
  face(y+(k?1.46:.069),w*.91,k?.58:.068,black)
  for(let j=0;j<(k?11:2);j++)face(y+(k?1.215+j*.05:.052+j*.033),w*.87,.014,steel)
  face(y+(k?.97:.182),.086,.042,glass,k?0:.39)
  if(o.running!==false)face(y+(k?.97:.182),.051,.009,surface('#b0ffee'),k?0:.39)
 }else if(k<=5){
  part(0,h/2,0,w,h,d,body)
  face(h-.094,w*.97,.115,steel);face(h-.09,.18,.073,glass,.09)
  if(k<=3){
   for(let j=0;j<3;j++)part(0,.385,d/2+.014*j,.455-.05*j,.044,.455-.05*j,[steel,black,k===2?glass:body][j],tube).rotateX(Math.PI/2)
  }else{
   face(.38,w*.91,.56,k===4?glass:body);part(0,.637,d/2+.03,w*.75,.038,.065,black)
   if(k===4)for(let x of [-.23,.23])for(let z of [-.15,.15])part(x,h,z,.21,.04,.21,black,tube)
  }
 }else if(k===6){
  part(0,.47,0,w,.94,d);face(.68,.3,.33,glass)
  for(let i of [-1,1])part(i*.068,.78,.19,.062,.06,.054,surface(i<0?'#aa483a':'#557799'))
  part(0,1.115,0,.31,.37,.31,surface('#91b7cd'),tube)
 }else if(k===7||k===8){
  if(k===7)part(0,.105,0,w,.21,d,cloth,cloud)
  part(0,k===7?.44:.23,-d/2+.14,w,.46,.28,cloth,cloud)
  for(let s of [-1,1])part(s*(w/2-.122),k===7?.44:.23,-d/2+.272,.044,.38,.014,metal)
 }else if(k===9||k===13){
  legs(h-.06);part(0,h-.042,0,w,.084,d,k===9?stone:cloth,k===9?softEdge:tube)
  part(0,.14,0,w-.05,.03,d-.05,wood)
 }else if(k===10){
  part(0,.25,0,.24,.5,.24,wood);part(0,.52,0,w,.064,d,stone)
  part(0,.63,0,.13,.17,.13,metal,tube);part(0,.73,0,.23,.079,.23,metal,tube)
 }else if(k===14){
  legs(h);for(let j=0;j<5;j++)part(0,.1+.42*j,0,w,.04,d,wood)
 }else{
  part(0,h/2-.03,0,w-.08,h-.06,d-.06,wood)
  for(let j=-1;j<=1;j++)part(j*(w-.08)/3,h/2,-.018+d/2,(w-.1)/3,h-.12,.028,body)
  part(0,h-.04,0,w,.08,d,k===11?stone:cloth)
 }
}
function mountSplit(only=-1){
 if(mode!==walk)change(walk)
 let best,score=Infinity
 allWalls().forEach(([a,b,c,d],i)=>{
  if(only>=0&&i!==only)return
  const L=Math.hypot(c-a,d-b),dx=(c-a)/L,dz=(d-b)/L
  for(let u=.68;u<=L*scale-.68;u+=.16){
   if(state.windows.some(f=>f.i===i&&Math.abs(f.pos*L*scale-u)<f.w/2+.64))continue
   const x=a+dx*u/scale,z=b+dz*u/scale
   const sign=Math.sign((pz-z)*dx-(px-x)*dz)||1,gap=(plan.thick||.2)/2+.124/scale
   const X=x-sign*dz*gap,Z=z+sign*dx*gap
   if(!validSpot(X,Z)||state.items.some(o=>o.t===splitId&&Math.hypot(o.x-X,o.z-Z)*scale<1.2))continue
   const line=new T.Raycaster(new T.Vector3((px-plan.w/2)*scale,1.58,(pz-plan.d/2)*scale),new T.Vector3(X-px,0,Z-pz).normalize(),0,Math.hypot(px-X,pz-Z)*scale)
   if(line.intersectObjects(world.children.filter(m=>m.userData.wall!=null&&m.userData.wall!==i),false).length)continue
   const cost=Math.hypot(X-px,Z-pz)*scale+Math.abs(u-L*scale/2)*.3
   if(cost<score){score=cost;best=item(splitId,X,Z,Math.atan2(-sign*dz,sign*dx)*180/Math.PI,'#fafafa',1/scale)}
  }
 })
 if(!best)return say('ما لقيت مساحة خالية بعرض ١٫٣٦ م. اختر جدارًا آخر')
 dismissTools();endTouch()
 save(()=>{state.show=true;state.items.push(best)})
 yaw=Math.atan2(best.x-px,pz-best.z);tilt=.24;draw()
 inspectHit({target:'item:'+(state.items.length-1)})
}
