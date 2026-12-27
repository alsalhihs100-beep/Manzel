let exterior=false
function facadeMode(on){
 exterior=on
 document.querySelector('main').classList.toggle('outside',on)
 shellView.classList.toggle('active',on)
 shellView.textContent=on?'كشف السقف':'الواجهة'
}
function addStairs(){
 for(let {box:[a,b,c,d],count:n} of plan.stairs||[]){
  let step=(c-a)*scale/n,depth=(d-b)*scale,up=Math.min(.175,Number(heightM.value)*.83/n)
  for(let i=0;i<n;i++){
   let x=c*scale-(i+.5)*step,y=(i+1)*up,z=(b+d)*scale/2
   box(x,y/2,z,step+.003,y,depth,stone)
   box(x,y,z,step+.02,.04,depth,surface('#b39979',0))
   box(x+step/2,y-.016,z,.018,.03,depth,surface('#725b40'))
  }
 }
}
function facade(shape,w,d,h){
 let frame=surface('#433529'),ivory=surface('#f7f0de'),plinth=surface('#ad9982',3),oak=surface('#9e6947',0),gold=surface('#c69a5a'),pane=surface('#455e65'),warm=surface('#ffde99')
 gold.metalness=.62;gold.roughness=.29;warm.emissive.set('#ffdba0');warm.emissiveIntensity=1.3
 function roofLayer(y,height,m,pad){
  let g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:pad>0,bevelSegments:1,bevelSize:pad,bevelThickness:.012})
  let r=mesh(g,m,0,y,0);r.rotation.x=-Math.PI/2
 }
 roofLayer(h,.09,frame,.085);roofLayer(h+.09,.32,ivory,.14);roofLayer(h+.41,.06,plinth,.16)
 function along(seg,sign){
  let [x,z,u,v]=seg.map(j=>j*scale),L=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x),dx=(u-x)/L,dz=(v-z)/L
  return {L,slab:(at,y,out,W,H,D,m)=>box(x+at*dx+sign*dz*out,y,z+at*dz-sign*dx*out,W,H,D,m,a)}
 }
 const gap=(plan.thick||.2)*scale/2
 plan.walls.forEach((l,i)=>{
  let sign=plan.facades?.[i]||0;if(!sign)return
  let {L,slab}=along(l,sign)
  slab(L/2,.027,gap+.01,L,.31,.045,plinth)
  slab(L/2,h-.095,gap+.015,L,.035,.035,frame)
  slab(L/2,h-.14,gap+.016,L,.022,.03,oak)
  if(L>1.1){
   slab(L/2,h+.06,gap+.13,L,.14,.34,plinth)
   slab(L/2,h-.019,gap+.23,L,.018,.06,warm)
  }
  if(L>1.4){
   slab(L/2,h+.32,gap+.045,L,.48,.12,cutStone('#eedbbd',L,.48))
   slab(L/2,h+.585,gap+.02,L+.035,.063,.24,ivory)
   slab(L/2,h+.16,gap+.115,L,.026,.028,frame)
  }
  let frames=state.windows.filter(o=>o.i===i)
  for(let o of frames){
   let W=Math.min(o.w,L-.12),pos=Math.max(.06+W/2,Math.min(L-.06-W/2,o.pos*L)),lo=o.type===3?.15:Math.min(o.sill,h-1),H=Math.min(o.h,h-.23-lo)
   if(W<=0)continue
   for(let side of [-1,1])slab(pos+side*(W/2-.02),lo+H/2,gap*.5,.052,H+.045,gap+.04,frame)
   slab(pos,lo-.035,gap+.048,W+.28,.07,.21,plinth)
   slab(pos,lo+H+.016,gap+.145,W+.12,.014,.025,warm)
   if(W>1.5)for(let j=1;j<Math.ceil(W/1.12);j++)slab(pos-W/2+j*W/Math.ceil(W/1.12),lo+H/2,gap+.006,.034,H,.055,frame)
   slab(pos,lo+H+.07,gap+.05,W+.25,.09,.27,frame)
   for(let side of [-1,1])slab(pos+side*(W/2+.07),lo+H/2,gap+.022,.116,H+.2,.105,plinth)
   if(W>1.25&&H>1){
    const width=Math.min(.64,W*.24),p=pos-W/2+width/2
    if(renderer.isWebGLRenderer)slab(p,lo+H/2,gap+.21,width,H,.025,roshan())
    for(let s of [-1,1]){
     slab(p+s*width/2,lo+H/2,gap+.21,.038,H+.06,.09,oak)
     slab(p,lo+H/2+s*H/2,gap+.21,width,.043,.09,oak)
    }
   }
  }
  if(L>2.8)for(let p of [.34,L-.34]){
   if(frames.some(o=>Math.abs(o.pos*L-p)<o.w/2+.22))continue
   slab(p,1.84,gap+.06,.13,.39,.1,frame)
   for(let y of [1.64,2.04])slab(p,y,gap+.06,.12,.034,.09,warm)
  }
 })
 plan.doors.forEach((seg,i)=>{
  let sign=plan.entrances?.[i];if(!sign)return
  let {L,slab}=along(seg,sign),m=L/2
  const portalH=Math.max(2.83,h+.3)
  const sandstone=cutStone('#ebd3af',.32,portalH)
  for(let s of [-1,1]){
   const p=m+s*(m+.175)
   slab(p,portalH/2,.27,.29,portalH,.63,sandstone)
   slab(p-s*.15,1.23,.38,.022,2.42,.064,warm)
   slab(p,1.42,.604,.08,.66,.055,frame)
   slab(p,1.42,.638,.046,.56,.014,warm)
  }
  slab(m,portalH-.15,.28,L+.66,.32,.68,cutStone('#eedabc',L+.66,.32))
  slab(m,2.28,.035,L,.21,.06,frame)
  if(renderer.isWebGLRenderer)slab(m,2.28,.079,L,.21,.02,roshan())
  slab(m,1.08,0,L,2.16,.092,oak)
  for(let j=0;j<10;j++)slab((j+.5)*L/10,1.08,.055,L/10-.008,2.12,.02,surface(j%3===0?'#966440':'#895632',0))
  slab(m,2.405,.92,L+.26,.015,.026,warm)
  slab(m,2.62,.52,L+.74,.055,1.38,plinth)
  for(let j=0;j<3;j++)slab(m,-.102-.079*j,.735+j*.38,L+.44+j*.18,.012,.012,warm)
  for(let j=1;j<10;j++)slab(j*L/10,1.08,.05,.009,2.12,.012,frame)
  for(let side of [-1,1]){
   slab(m+side*(m+.145),1.21,.08,.22,2.52,.34,plinth)
   slab(m+side*.09,1.08,.132,.032,.84,.045,gold)
  }
  slab(m,2.52,.48,L+.68,.16,1.29,frame)
  slab(m,2.428,.55,L+.44,.034,1.02,oak)
  for(let j=0;j<3;j++)slab(m,-.052-.079*j,.36+j*.38,L+.52+j*.18,.102,.75,plinth)
  for(let j=0;j<5;j++)slab(m,-.228,1.85+j*.57,L+.26,.062,.55,ivory)
 })
 let pad=2.2
 box(w/2,-.34,d/2,w+2*pad,.18,d+2*pad,paving(false))
 box(w/2,-.46,d/2,w+2*pad+.08,.08,d+2*pad+.08,frame)
 for(let i of [-1,1]){
  let X=i<0?-.92:w+.92
  box(X,-.18,d/2,1.32,.18,d+1.5,ivory)
  box(X,-.082,d/2,1.17,.036,d+1.38,surface('#787949'))
  for(let j=0;j<9;j++){
   let z=d*j/8,a=.52+.25*Math.cos(j*3.4)
   let crown=mesh(ball,surface(['#72804e','#586c40','#89965e'][j%3]),X,.14,z);crown.scale.set(.85,a,.83)
   crown.scale.y*=.58
  }
 }
}
function roshan(){
 const key='walnutScreen'
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas');c.width=256;c.height=1024
 const g=c.getContext('2d')
 g.strokeStyle='#865437';g.lineWidth=12
 for(let j=0;j<=8;j++)for(let i=0;i<=2;i++){
  g.save();g.translate(i*128,j*128)
  for(let t=0;t<2;t++){g.strokeRect(-45,-45,90,90);g.rotate(Math.PI/4)}
  g.restore()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.MeshStandardMaterial({map,alphaTest:.48,side:T.DoubleSide,roughness:.69})
 m.userData.fixed=true;cache.set(key,m);return m
}
