let exterior=false
const skins=new Image()
skins.onload=()=>{if(exterior)build(true)}
skins.src='skins.webp'
function skin(kind,color){
 if(!skins.naturalWidth)return surface(color)
 const key='skin-'+kind+'-'+color
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas');c.width=c.height=512
 let g=c.getContext('2d'),w=skins.naturalWidth/2,h=skins.naturalHeight/2
 g.drawImage(skins,w*(kind%2)+7,h*(kind>>1)+7,w-14,h-14,0,0,512,512)
 let m=mat(color);m.userData.fixed=true;m.userData.skin=true
 if(!renderer.isWebGLRenderer)m.userData.swatch=g.getImageData(0,0,512,512).data
 m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=8
 m.roughness=kind===2?.23:.78
 if(kind===2){m.emissiveMap=m.map;m.emissive.set('#ffd9ab');m.emissiveIntensity=.26}
 if(kind<2){m.bumpMap=m.map;m.bumpScale=.008}
 cache.set(key,m);return m
}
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
 let style=state.skin||0
 const limestone=skin(0,['#fffaf1','#f3e1c9','#737578'][style]), timber=skin(1,'#ffefe1'),glazing=skin(2,'#fafafa'),hedge=skin(3,'#bbc99b')

 let frame=surface('#36383b'),ivory=surface('#f7f0de'),plinth=surface('#ad9982',3),oak=surface('#9e6947',0),gold=surface('#ce9a55'),pane=surface('#455e65'),warm=surface('#ffde99')
 warm.emissive.set('#ffdba0');warm.emissiveIntensity=1.3
 function roofLayer(y,height,m,pad){
  let g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:pad>0,bevelSegments:1,bevelSize:pad,bevelThickness:.012})
  let r=mesh(g,m,0,y,0);r.rotation.x=-Math.PI/2
 }
 roofLayer(h,.13,frame,.095);roofLayer(h+.13,.28,style===2?frame:ivory,.19);roofLayer(h+.41,.045,surface('#dfd7ca'),.205)
 const capH=[.72,.38,.55][style]
 function along(seg,sign){
  let [x,z,u,v]=seg.map(j=>j*scale),L=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x),dx=(u-x)/L,dz=(v-z)/L
  return {L,slab:(at,y,out,W,H,D,m)=>box(x+at*dx+sign*dz*out,y,z+at*dz-sign*dx*out,W,H,D,m,a)}
 }
 const gap=(plan.thick||.2)*scale/2
 plan.walls.forEach((l,i)=>{
  let sign=plan.facades?.[i]||0;if(!sign)return
  let {L,slab}=along(l,sign)
  slab(L/2,-.08,gap+.015,L,.31,.045,plinth)
  if(L>1){
   let height=L>5?capH:.26
   slab(L/2,h+.41+height/2,-.016,L,height,.22,style===2?frame:ivory)
   slab(L/2,h+.41+height,-.016,L+.04,.054,.285,style===1?oak:frame)
  }
  let frames=state.windows.filter(o=>o.i===i)
  let cursor=0
  const clad=(a,b)=>{
   if(b-a<.035)return
   let mid=(a+b)/2
   slab(mid,h/2,gap+.022,b-a,h,.042,style===1&&b-a<1.7?timber:limestone)
  }
  for(let o of frames.sort((a,b)=>a.pos-b.pos)){
   let W=Math.min(o.w,L-.12),pos=Math.max(.06+W/2,Math.min(L-.06-W/2,o.pos*L)),lo=o.type===3?.15:Math.min(o.sill,h-1),H=Math.min(o.h,h-.23-lo)
   if(W<=0)continue
   clad(cursor,pos-W/2-.06);cursor=pos+W/2+.06
   if(lo>.2)slab(pos,lo/2,gap+.022,W+.12,lo-.02,.042,limestone)
   if(h>lo+H+.1)slab(pos,(h+lo+H)/2,gap+.022,W+.12,h-lo-H,.042,limestone)
   slab(pos,lo+H/2,-.06,W,H,.012,glazing)
   slab(pos,lo+H+.07,gap+.05,W+.25,.09,.27,frame)
   for(let side of [-1,1])slab(pos+side*(W/2+.07),lo+H/2,gap+.022,.116,H+.2,.105,plinth)
   if(W>1.15){
    let extra=Math.min(.62,pos-W/2-.16,L-pos-W/2-.16)
    let reach=style===0?.26:style===1?.49:.32
    if(extra>.17){
     let X=pos-W/2-extra/2-.12
     slab(X,h/2,gap+.08,extra,h,.11,timber)
     for(let j=0;j<Math.floor(extra/.095);j++)slab(X-extra/2+.055+j*.095,h/2,gap+.164,.042,h,.08,oak)
    }
    let tone=style===2?frame:ivory,wide=W+.36
    slab(pos,h+.12,gap+reach/2,wide,.31,reach+.2,tone)
    slab(pos,h-.05,gap+reach*.82,wide-.15,.022,.035,warm)
    if(W>2){
     for(let dir of [-1,1])slab(pos+dir*(W/2+.19),h/2,gap+reach/2,.19,h,reach+.2,tone)
     slab(pos,.15,gap+.25,W+.16,.4,.48,limestone)
     slab(pos,.42,gap+.27,W,.27,.4,hedge)
    }
   }
  }
  clad(cursor,L)
  if(L>2.8)for(let p of [.34,L-.34]){
   if(frames.some(o=>Math.abs(o.pos*L-p)<o.w/2+.22))continue
   slab(p,1.84,gap+.13,.115,.34,.115,frame)
   for(let y of [1.64,2.04])slab(p,y,gap+.13,.12,.034,.09,warm)
  }
 })
 plan.doors.forEach((seg,i)=>{
  let sign=plan.entrances?.[i];if(!sign||state.closed?.[i])return
  let {L,slab}=along(seg,sign),m=L/2
  slab(m,1.08,0,L,2.16,.092,timber)
  slab(m,2.73,.06,L+.52,1.1,.28,style===2?limestone:timber)
  slab(m,3.33,.08,L+.67,.16,.4,ivory)
  for(let j=1;j<10;j++)slab(j*L/10,1.08,.05,.009,2.12,.012,frame)
  for(let side of [-1,1]){
   slab(m+side*(m+.145),1.21,.08,.22,2.52,.34,plinth)
   slab(m+side*.09,1.08,.11,.024,.64,.045,gold)
  }
  slab(m,2.52,.48,L+.86,.21,1.58,frame)
  slab(m,2.428,.55,L+.68,.034,1.36,oak)
  for(let j=0;j<3;j++)slab(m,-.052-.079*j,.36+j*.38,L+.52+j*.18,.102,.75,plinth)
  for(let j=0;j<5;j++)slab(m,-.228,1.85+j*.57,L+.26,.062,.55,ivory)
 })
 let pad=2.2
 box(w/2,-.34,d/2,w+2*pad,.18,d+2*pad,skin(0,'#d3c3ad'))
 for(let z=-pad+.85;z<d+pad;z+=.85)box(w/2,-.249,z,w+2*pad,.002,.008,surface('#ac9d86'))
 for(let x=-pad+1.7;x<w+pad;x+=1.7)box(x,-.249,d/2,.008,.002,d+2*pad,surface('#ac9d86'))
 box(w/2,-.46,d/2,w+2*pad+.08,.08,d+2*pad+.08,frame)
 for(let i of [-1,1]){
  let X=i<0?-.92:w+.92
  box(X,-.18,d/2,1.32,.18,d+1.5,ivory)
  box(X,-.082,d/2,1.17,.036,d+1.38,surface('#787949'))
  for(let j=0;j<9;j++){
   let z=d*j/8,a=.52+.25*Math.cos(j*3.4)
   let crown=mesh(ball,hedge,X,.14,z);crown.scale.set(.85,a,.83)
   if(j%4===0){
    let trunk=mesh(tube,oak,X,.86,z);trunk.scale.set(.11,1.78,.11)
    for(let q=0;q<9;q++){
     let leaf=mesh(ball,hedge,X+.38*Math.sin(q*2.4),1.58+.15*q,z+.31*Math.cos(q*2.4));leaf.scale.set(.87,1.18,.82)
    }
   }
  }
 }
}