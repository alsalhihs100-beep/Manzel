const $=id=>document.getElementById(id),floorColors=[0xe0d4bf,0xc59666,0xb0b1af,0xf4efe7,0x845638,0xd9cbb9],palette=['#f8f3e9','#d7c4aa','#a78468','#94543b','#738476','#375954','#617384','#303638'],fNames=['حجر','بلوط','إسمنت','رخام','جوز','تيرازو','بورسلان رملي','كالاكاتا','بيترا داكن','حجر جيري','ميكروسمنت','زليج','باركيه جوز','أبيض'],types=['كنبة','سرير','طاولة','سجادة','دولاب','نبتة','كرسي','مطبخ','تلفزيون','مكتب','مغسلة','مرحاض','أباجورة','طاولة طعام','ثلاجة'],winNames=['مفرد','سحّاب','شبكي','بانوراما']
let state,wallIndex,key,historyBack=[],forward=[],selected=-1,side=-1,tabN=0,add=-1,first=null,timer,cache=new Map(),ready=false,activePiece=-1
const pictures=new Image();pictures.onload=()=>{ready=true;for(let m of cache.values()){m.map?.dispose();m.dispose()}cache.clear();if(state)build(true)};pictures.src='atlas.webp'
const item=(t,x,z,r=0,c='#c2aa91',size=1)=>({t,x,z,r,c,size})
function furnish(){return [item(1,8,1.7),item(4,10.35,2),item(5,6.7,1),item(7,8.8,7.45),item(2,8.4,5.9),item(6,8.4,5.1),item(6,8.4,6.7,180),item(5,10.3,5),item(0,3,.85),item(3,3,2.4),item(2,3,2.36),item(5,.67,.67),item(6,4.85,2.2,270),item(8,.55,2.9,90)]}
function defaults(){return {items:[],windows:plan.windows?JSON.parse(JSON.stringify(plan.windows)):[],paint:{},extra:[],base:'#ffffff',trim:'#ffffff',light:0,f:13,format:1,gloss:false,cladding:-1,w:plan.w,h:3,show:true}}
function fingerprint(a){let n=7;for(let v of a)n=(n*31+v)>>>0;return n}
function activate(id){previewKey="";resultNote.textContent="";key=(plan.facades?'manzel-v5-':'maskan-v4-')+id;state=defaults();try{state={...state,...JSON.parse(localStorage.getItem(key))}}catch{}historyBack=[];forward=[];selected=side=add=-1;first=null;syncInputs()}
function syncInputs(){widthM.value=state.w;heightM.value=state.h;finish.selectedIndex=state.f}
function recordSettings(){save(()=>{if(state.w!==+widthM.value)state.calibrated=false;state.w=+widthM.value;state.h=+heightM.value;state.f=finish.selectedIndex},false)}
function persist(){try{localStorage.setItem(key,JSON.stringify(state))}catch{say('الحفظ غير متاح في هذا المتصفح')}undo.disabled=!historyBack.length;redo.disabled=!forward.length}
function save(fn,render=true){historyBack.push(JSON.stringify(state));if(historyBack.length>45)historyBack.shift();forward=[];fn();persist();if(render){syncInputs();build(true);ui()}}
function back(a,b){if(!a.length)return;b.push(JSON.stringify(state));state=JSON.parse(a.pop());selected=side=add=-1;first=null;syncInputs();persist();build(true);ui()}
undo.onclick=()=>back(historyBack,forward);redo.onclick=()=>back(forward,historyBack)
function say(t){clearTimeout(timer);toast.textContent=t;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,2800)}
function shift(){return !radial()&&!panel.hidden&&innerWidth>900?165:0}
function switchMode(){lastTap=null;tabN=0;detailOpen=false;panel.hidden=true;document.body.classList.remove('edit');document.querySelector('main').classList.toggle('tour',mode===walk);tools.hidden=mode!==model;selected=side=add=-1;first=null;persist()}
function allWalls(){return plan.walls.concat(state.extra)}
function inside(x,z){let yes=false;plan.floor.forEach(([u,v],i)=>{let [a,b]=plan.floor[(i+1)%plan.floor.length];if((v>z)!=(b>z)&&x<(a-u)*(z-v)/(b-v)+u)yes=!yes});return yes}
function lighting(){return [1,.92,.71][state.light]}
function startScene(){
 daylightReflections()
 const n=state.dark&&mode===walk?2:state.light;wood.color.set(state.trim);wall.color.set(state.base)
 scene.children[1].groundColor.set(0xf0f2f4);sun.position.set(...[[-8,11,7],[11,6,8],[3,14,3]][n]);sun.color.set([0xfff2db,0xffc080,0xffdeb2][n]);sun.intensity=[2.1,1.85,.25][n]
 scene.children[1].intensity=(reflection?[1.12,.94,.55]:[1.73,1.4,.93])[n];scene.children[1].color.set([0xffffff,0xffe9db,0xa7bcd9][n])
 if(n===0&&!exterior){
  scene.children[1].intensity=mode===walk?2.12:1.98
  sun.color.set(0xfffdf9)
  scene.children[1].groundColor.set(0xffffff)
 }
 if(mode===walk&&!state.dark)scene.children[1].intensity*=.55+.45*(state.brightness??1)
}
function surface(c,kind=-1){
 let k=c+":"+kind;if(cache.has(k))return cache.get(k)
 let m=mat(c);m.userData.fixed=true;m.roughness=kind===1?.24:kind===0?.46:.84
 if(kind>=0&&ready){
 let can=document.createElement('canvas');can.width=can.height=512;let ct=can.getContext('2d'),a=pictures.width/2,b=pictures.height/2
 ct.drawImage(pictures,(kind%2)*a+6,Math.floor((kind%4)/2)*b+6,a-12,b-12,0,0,512,512)
 if(kind>=4&&kind!==4){ct.strokeStyle='#725d463d';ct.lineWidth=1.2;for(let j=0;j<=512;j+=256)for(let i=0;i<=512;i+=256)ct.strokeRect(i,j,256,256)}
 if(kind===7)for(let i=0;i<3500;i++){ct.fillStyle=['#665a4a80','#fdf9e5','#a1796050'][i%3];ct.fillRect(Math.random()*512,Math.random()*512,Math.random()*5,Math.random()*4)}
 if(!renderer.isWebGLRenderer&&kind<4)m.userData.raw=ct.getImageData(0,0,512,512).data;let map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=8;if(kind>=4)map.repeat.set(.45,.45);if(kind===2)map.repeat.set(1.65,1.65)
 m.map=map;m.bumpMap=map;m.bumpScale=kind===2?.0015:.001
 }
 cache.set(k,m);return m
}
function tile(){let i=+state.f;return ready?surface(['#fffaf3','#ffffff','#c7ccd0','#ffffff','#9a6852','#f6f0ec'][i],[11,4,5,5,4,7][i]):surface(floorColors[i])}
function plaster(c){
 if(!renderer.isWebGLRenderer)return surface(c)
 let key='plaster'+c+(mode===walk&&!state.dark?'lit':'');if(cache.has(key))return cache.get(key)
 let can=document.createElement('canvas');can.width=can.height=256;let ct=can.getContext('2d')
 let grad=ct.createLinearGradient(0,0,0,256)
 for(let [p,col] of [[0,'#dcdcdc'],[.045,'#fafafa'],[.18,'#ffffff'],[.76,'#fdfdfd'],[.95,'#ededed'],[1,'#c2c2c2']])grad.addColorStop(p,col)
 ct.fillStyle=grad;ct.fillRect(0,0,256,256);softenWall(ct)
 if(mode===walk&&!state.dark){let wash=ct.createLinearGradient(0,0,0,85);wash.addColorStop(0,'#66666625');wash.addColorStop(.18,'#ffffff75');wash.addColorStop(.56,'#ffffff10');wash.addColorStop(1,'#ffffff00');ct.fillStyle=wash;ct.fillRect(0,0,256,85)}
 for(let i=0;i<24000;i++){ct.fillStyle='#40404003';ct.fillRect(Math.random()*256,Math.random()*256,1,1)}
 let m=mat(c);m.envMapIntensity=.035;m.roughness=.93;m.userData.fixed=true;m.map=new T.CanvasTexture(can);m.map.colorSpace=T.SRGBColorSpace;m.bumpMap=m.map;m.bumpScale=.00055;cache.set(key,m);return m
}
function construct([x,z,u,v],h,d){
 let dx=u-x,dz=v-z,L=Math.hypot(dx,dz),l=L*scale,a=Math.atan2(-dz,dx),i=wallIndex,c=plaster(state.paint[i]||state.base),cap=mode===walk?c:!panel.hidden&&i===side?surface('#19a884'):edge
 function block(p,y,w,H,D,m,offset=0){if(w<=0||H<=0)return;let b=box(x*scale+p*dx/L-offset*dz/L,y,z*scale+p*dz/L+offset*dx/L,w,H,D,m,a);b.userData.wall=i;return b}
 function face(width,height){const id=cladding(i);return id>=0&&!exterior?fittedWall(id,width,height,state.base):c}
 function baseboard(p,w){
  const H=state.plinth||.1
  block(p,H/2,w,H,d+.028,surface(state.skirting||'#f6f7f8')).userData.baseboard=0
  block(p,H+.004,w,.008,d+.025,surface('#8a9094')).userData.baseboard=0
 }
 function part(p,q){let w=q-p;if(w<=0)return;let t=(p+q)/2;block(t,h/2,w+.002,h,d,exterior&&plan.facades?.[i]?cutStone(state.paint[i]||state.base,w,h):face(w,h));block(t,h,w+.004,.022,d+.004,cap);baseboard(t,w);block(t,h-.085,w,.09,d+.032,c);if(mode===walk){block(t,h-.146,w,.025,d+.092,state.dark?c:glow());block(t,h-.184,w,.052,d+.116,c)}}
 let at=0
 for(let f of state.windows.filter(f=>f.i===i).sort((a,b)=>a.pos-b.pos)){
 let w=Math.min(f.w,l-.12),p=Math.min(l-.06-w/2,Math.max(.06+w/2,f.pos*l)),left=p-w/2,right=p+w/2,low=f.type===3?.15:Math.min(f.sill,h-1),top=Math.min(h-.23,low+f.h)
 if(left<at||w<.3)continue
 part(at,left);at=right;let frame=surface(f.c),mid=(low+top)/2,H=top-low
 block(p,low/2,w,low,d,face(w,low));baseboard(p,w);block(p,(top+h)/2,w,h-top,d,face(w,h-top));block(p,h,w,.022,d+.004,cap)
 if(mode===walk){
  block(p,h-.085,w,.09,d+.032,c)
  block(p,h-.146,w,.025,d+.092,state.dark?c:glow())
  block(p,h-.184,w,.052,d+.116,c)
 }
 const windowStart=world.children.length
 block(p,low-.03,w+.13,.06,d+.13,surface('#ded6c3',1))
 for(let y of [low,top])block(p,y,w,.06,.11,frame)
 for(let j of [left,right])block(j,mid,.055,H,.11,frame)
 let n=[1,2,3,4][f.type];for(let j=1;j<n;j++)block(left+j*w/n,mid,.038,H,.082,frame)
 if(f.type===2)for(let y of [low+H/3,low+H*2/3])block(p,y,w,.032,.066,frame)
 if(mode===walk&&plan.facades?.[i]&&(f.drapes??(state.show&&state.items.length&&w>1.15))){
   const offset=plan.facades[i]*(d/2+.195)
   for(const axis of [left+.08,right-.08])drape(x*scale+(axis*dx-offset*dz)/L,h/2,z*scale+(axis*dz+offset*dx)/L,Math.min(.53,w*.21),h-.09,a,f.drapes===2)
 }
 const tint=f.tint||0
 let glass=surface(['#fafbfc','#645e59','#f5f6f4'][tint]);glass.transparent=true;glass.opacity=[.055,.33,.9][tint];glass.depthWrite=false;if(exterior&&state.rural===false&&renderer.isWebGLRenderer&&panorama.naturalWidth){glass=glazing();glass.uniforms.lightFactor.value=[1,.76,.18][state.light]}let pane=block(p,mid,w,H,.012,glass);pane.castShadow=pane.receiveShadow=false;for(let k=windowStart;k<world.children.length;k++)world.children[k].userData.windowId=state.windows.indexOf(f)
 if(mode===walk&&state.light!==0){let lamp=new T.PointLight(0xffd6a0,2.8,4);lamp.position.copy(pane.position);if(world.children.filter(o=>o.isLight).length<3)world.add(lamp)}
 }
 part(at,l)
}
const roundGeo=new T.BoxGeometry(1,1,1,4,4,4),ball=new T.SphereGeometry(.5,24,16),tube=new T.CylinderGeometry(.49,.5,1,40)
for(let g of [ball,tube,roundGeo])g.userData.fixed=true
for(let j=0;j<roundGeo.attributes.position.count;j++){
 let p=new T.Vector3().fromBufferAttribute(roundGeo.attributes.position,j),q=p.clone().clampScalar(-.4,.4),n=p.sub(q).normalize()
 roundGeo.attributes.normal.setXYZ(j,n.x,n.y,n.z);q.addScaledVector(n,.1);roundGeo.attributes.position.setXYZ(j,q.x,q.y,q.z)
}
function decorate(h,w,d){
 if(state.show&&!isStack())state.items.forEach((o,id)=>piece(o,id))
 if(mode===walk){
 let light=surface('#fffbe0');light.emissive.set('#ffefd4');light.emissiveIntensity=1
 if(fine&&renderer.isWebGLRenderer&&!state.dark){
  const room=plan.rooms[+places.value||0]||plan.rooms[0]
  const x=room[1]*scale,z=room[2]*scale
  const light=new T.SpotLight(0xffffff,9*(state.brightness??1),7,1.22,.86,2);light.userData.keyLight=true
  light.position.set(x+.9,h-.21,z-.6)
  light.target.position.set(x,.1,z)
  light.castShadow=true;light.shadow.mapSize.set(1024,1024)
  light.shadow.camera.near=.24;light.shadow.bias=-.00065;light.shadow.normalBias=.022
  world.add(light,light.target)
 }
 const lightStart=world.children.length;if(state.show)roomLighting(h)
 if(!state.show||!state.ceiling?.length)addLuminaires(h)
 for(let k=lightStart;k<world.children.length;k++)if(world.children[k].isMesh)world.children[k].userData.lamp=true
 const l=new T.PointLight(state.light===0?0xffffff:0xffdfb2,state.dark?.12:state.light===2?4:.75,8);world.add(l);l.userData.follow=true;if(!state.dark)l.intensity*=state.brightness??1
 }
}
function piece(o,id){
 if(id>=0&&typeof importedPiece==="function"&&importedPiece(o,id))return
 const {x,z,t,c}=o,r=o.r*Math.PI/180,s=o.size*scale,C=Math.cos(r),S=Math.sin(r),fabric=t===3?textile(c):surface(c,2),oak=surface(c,0),dark=surface('#44362a'),linen=surface('#fffaf2',2),brass=surface('#9a7952'),white=surface('#f9f6ed'),black=surface('#25292c')
 function b(X,Y,Z,W,H,D,M,G=boxGeo,R=0){let obj=mesh(G,M,(x*scale+(X*C+Z*S)*s),Y*s,z*scale+(Z*C-X*S)*s);obj.scale.set(W*s,H*s,D*s);obj.rotation.y=r+R;obj.userData.item=id;return obj}
 function legs(w,d,h){for(let X of [-w,w])for(let Z of [-d,d])b(X,h/2,Z,.055,h,.055,dark,tube)}
 function cushion(...args){return b(...args,roundGeo)}
 const walnut=surface('#b99d88',0),stoneTop=surface('#fff7ed',1)
 brass.metalness=.42;brass.roughness=.35
 if(t>=splitId)extraPiece(o,b,fabric,oak,brass,stoneTop,black);else if(t>=15)crafted(t,b,fabric,oak,dark,linen,brass,stoneTop,black);else if(t===0||t===6){
  const W=t===0?2.39:.89,count=t===0?2:1
  b(0,.071,0,W-.22,.115,.68,dark,softEdge)
  for(let j=0;j<count;j++){
   const X=(j-(count-1)/2)*W/count
   b(X,.248,0,W/count-.012,.31,.94,fabric,cloud)
   b(X,.405,.052,W/count-.018,.156,.84,fabric,cloud)
   b(X,.402,.471,W/count*.75,.005,.005,fabric,softEdge)
   b(X,.621,-.314,W/count-.018,.585,.297,fabric,cloud).rotateX(-.16)
  }
  for(let k of [-1,1]){
   b(k*(W/2-.113),.523,-.086,.237,.424,.762,fabric,pill,k*.09).rotateZ(-k*.14)
   if(t===0)b(k*.72,.678,-.065,.444,.447,.228,k<0?linen:surface(themes[o.style||0].accent,2),cloud,k*.21).rotateX(-.31).rotateZ(k*.22)
  }
 }else if(t===1){
  b(0,.122,0,1.61,.232,1.9,dark,softEdge)
  b(0,.267,0,1.98,.26,2.08,fabric,softEdge)
  for(let j=-3;j<=3;j++)b(j*.398,.59,-.994,.396,1.15,.15,fabric,softEdge)
  b(0,.473,.05,1.89,.264,1.94,linen,cloud)
  b(0,.614,.286,1.94,.187,1.54,linen,softEdge)
  b(0,.71,.684,1.967,.067,.536,surface(themes[o.style||0].accent,2),softEdge)
  for(let k of [-1,1]){
   b(k*.46,.795,-.707,.825,.46,.24,linen,cloud).rotateX(-.33)
   b(k*.4,.757,-.484,.59,.301,.208,fabric,cloud).rotateX(-.17)
   b(k*1.215,.34,-.699,.416,.243,.422,walnut,softEdge)
   b(k*1.215,.545,-.7,.114,.182,.114,brass,tube)
   b(k*1.215,.738,-.7,.242,.24,.242,state.dark?white:glow(),ball)
  }
 }else if(t===2){
  b(-.155,.19,.006,.57,.38,.52,walnut,pedestal)
  b(-.155,.405,.006,.887,.068,.743,stoneTop,tube)
  b(.396,.133,.018,.308,.266,.32,brass,tube)
  b(.396,.285,.018,.414,.052,.425,walnut,tube)
  b(-.262,.457,.027,.215,.031,.16,dark,softEdge,.15)
  b(-.27,.482,.02,.195,.022,.141,linen,softEdge,-.04)
 }
 else if(t===3){b(0,.016,0,2.92,.024,1.98,fabric);b(0,.031,0,2.79,.01,1.85,linen);b(0,.04,0,2.73,.01,1.79,fabric)}
 else if(t===4){b(0,1.14,0,2,2.28,.55,oak);for(let j=0;j<4;j++){b((j-1.5)*.5,1.15,.28,.49,2.22,.04,oak);b((j-1.5)*.5+.16,1.14,.318,.021,.49,.025,brass)}}
 else if(t===5){b(0,.21,0,.43,.42,.43,oak,tube);for(let j=0;j<15;j++){let A=j*2.4,Y=.52+j*.063;b(0,Y/2,0,.025,Y,.025,dark,tube);b(.18*Math.cos(A),Y,.18*Math.sin(A),.16,.48,.115,surface(['#456347','#6e844b','#304c34'][j%3]),ball,-A).rotateZ(-1)}}
 else if(t===7||t===10){let W=t===7?2.8:1.1,n=t===7?6:2;b(0,.42,0,W,.84,.57,oak);b(0,.88,0,W+.04,.07,.63,surface('#f9f4ec',1));for(let j=0;j<n;j++){let X=(j+.5-n/2)*W/n;b(X,.45,.29,W/n-.015,.76,.03,oak);b(X,.807,.314,W/n-.016,.019,.01,dark);if(t===7){b(X,1.98,-.115,W/n-.009,.76,.36,walnut);b(X,1.588,.025,W/n,.02,.04,state.dark?dark:glow())}}
 if(t===7)b(0,1.23,-.291,2.8,.701,.032,stoneTop);b(0,.93,.04,.64,.04,.38,t===7?black:white,tube);b(0,1.03,-.18,.032,.28,.032,brass,tube);b(0,1.17,-.1,.034,.03,.2,brass);if(t===10)b(0,1.65,-.26,.76,.82,.04,surface('#adbdc4'),roundGeo)}
 else if(t===8){b(0,.08,0,1.8,.15,.32,dark);for(let j=-1;j<=1;j++)b(.72*j,.293,0,.713,.307,.397,walnut,softEdge);b(0,.46,0,2.17,.035,.41,stoneTop);b(0,1.25,-.1,1.81,1.03,.07,black);b(0,1.25,-.059,1.76,.98,.016,surface('#344146'))}
 else if(t===9){legs(.68,.27,.72);b(0,.75,0,1.5,.07,.68,oak);b(0,.81,0,.53,.03,.29,black);b(0,1,-.14,.53,.36,.023,black)}
 else if(t===12){
  b(0,.04,0,.46,.07,.46,brass,tube);b(0,.78,0,.037,1.55,.037,brass,tube)
  b(0,1.5,0,.51,.36,.51,state.dark?linen:glow(),tube)
  for(let y of [1.32,1.68])b(0,y,0,.53,.018,.53,brass,tube)
 }else if(t===13){
  b(0,.368,0,.74,.728,.508,walnut,pedestal);b(0,.76,0,1.35,.08,.91,stoneTop,tube)
  for(let x of [-.38,.38])for(let z of [-.24,.24])b(x,.81,z,.25,.02,.25,linen,tube)
 }else if(t===14){
  b(0,.94,0,.86,1.86,.73,white,roundGeo)
  for(let x of [-.21,.21]){b(x,1.22,.37,.41,1.24,.055,linen);b(x*.23,1.17,.418,.02,.63,.02,dark)}
  b(0,.3,.37,.84,.55,.06,linen)
 }else {cushion(0,.5,-.27,.45,.91,.21,white);b(0,.24,0,.4,.42,.64,white,tube);b(0,.46,.03,.44,.065,.61,white,tube)}
 if(o.autoRoom){
  const accent=t===3?textile(themes[o.style||0].accent):surface(themes[o.style||0].accent,2)
  if(t===6)b(0,.578,.082,.5,.21,.18,accent,pill)
  if(t===3){for(let j of [-1,1]){b(0,.043,.84*j,2.68,.006,.068,accent);b(1.29*j,.043,0,.068,.006,1.68,accent)}}
  if(t===2||t===13){
   const y=t===2?.441:.812,ceramic=surface('#ad9981',3)
   b(0,y+.083,0,.162,.162,.162,ceramic,ball)
   b(0,y+.163,0,.064,.083,.064,ceramic,tube)
   b(0,y+.207,0,.072,.009,.072,ceramic,tube)
   b(0,y+.212,0,.055,.003,.055,dark,tube)
   for(let j=-1;j<=1;j++){
    const height=.28+.055*Math.cos(j*4),leaf=surface(['#425c3d','#617951','#758164'][j+1])
    b(j*.052,y+.2+height/2,0,.004,height,.004,leaf,tube).rotateZ(-j*.41)
    for(let k=0;k<5;k++){
     const u=k/5,sign=k%2?1:-1
     b(j*(.046+.058*u)+sign*.027,y+.32+u*(height-.08),.022*Math.sin(k+j),.039,.098,.011,leaf,ball,k*.56).rotateZ(-sign*.85)
    }
   }
  }
 }
 if(id===selected&&!inspected){let m=surface('#0aaf89');for(let i of [-1,1]){b(i*.35,.073,0,.025,.016,.71,m);b(0,.073,i*.35,.71,.016,.025,m)}}
}
const paths=['M3 17V9Q3 5 8 5H36Q41 5 41 9V17H36V12H8V17ZM2 15H8V21H36V15H42V30H2ZM22 12V21','M4 29V5H40V29ZM7 9H20V15H7ZM24 9H37V15H24ZM4 17H40V26H4Z','M4 12H40V18H4ZM10 18V30M34 18V30','M2 26L11 6H34L42 26ZM9 22L14 10H31L35 22Z','M7 3H37V31H7ZM22 3V31M18 14V20M26 14V20','M16 21H29L27 31H18ZM22 21Q3 18 6 5Q19 7 22 21Q20 4 34 3Q38 15 22 21Z','M9 16V5H35V16ZM6 14H12V20H32V14H38V26H6ZM10 26V31M34 26V31','M3 4H41V14H3ZM3 19H41V31H3ZM15 4V14M28 4V14M15 19V31M28 19V31','M2 4H42V25H2ZM22 25V30M12 30H32','M2 13H42V17H2ZM5 17V31M39 17V31M29 18H39V25H29Z','M7 16H37Q37 24 22 24Q7 24 7 16ZM22 16V7H27V10M19 24V31H25V24','M9 4H17V15H36Q36 23 26 24V30H14L16 21H9Z']
const presets=()=>[0,2].map(i=>({i,pos:.5,w:1.65,h:1.35,sill:1.05,type:1,c:'#303638'}))
let currentWin=-1,focusWall=false,placingWindow=false,windowType=1,frameColor='#303638'
const button=(label,action,on=false)=>'<button class="'+(on?'active':'')+'" onclick="'+action+'">'+label+'</button>'
function colors(c,fn){return '<div class="palette">'+palette.map(v=>'<button aria-label="'+v+'" style="background:'+v+'" class="'+(v===c?'active':'')+'" onclick="'+fn+'(\''+v+'\')"></button>').join('')+'<input aria-label="لون مخصص" type="color" value="'+c+'" onchange="'+fn+'(this.value)"></div>'}
function range(name,v,min,max,action){return '<label class="line">'+name+'<input type="range" min="'+min+'" max="'+max+'" step=".05" value="'+v+'" oninput="this.nextSibling.textContent=(+this.value).toFixed(2)" onchange="'+action+'"><span>'+v.toFixed(2)+'</span></label>'}
function selectTab(i){detailOpen=false;tabN=i;selected=side=add=currentWin=-1;first=null;placingWindow=false;ui();build(true)}
function paintColor(v){save(()=>{if(focusWall&&side>=0)finishSpan(side,-1,v);else {state.base=v;state.paint={};state.finishes={};state.cladding=-1}})}
function frame(v){frameColor=v;if(state.windows[currentWin])updateWin('c',v);else ui()}
function updateWin(k,v){
 let f=state.windows[currentWin],l=wallsMeasure(f.i)
 const center=k==='pos'?v:k==='w'?Math.max((v/2+.06)/l,Math.min(1-(v/2+.06)/l,f.pos)):f.pos
 if((k==='pos'||k==='w')&&state.windows.some(q=>q!==f&&q.i===f.i&&Math.abs(q.pos-center)*l<(q.w+(k==='w'?v:f.w))/2+.04)){ui();return say('يتعارض العرض مع طاقة مجاورة')}
 save(()=>{f[k]=v;if(k==='w')f.pos=Math.max((v/2+.06)/l,Math.min(1-(v/2+.06)/l,f.pos));if(k==='sill')f.h=Math.min(f.h,state.h-v-.23);if(k==='h')f.sill=Math.min(f.sill,state.h-v-.23)})
}
function modify(k,v){save(()=>state.items[selected][k]=v)}
function partColor(v){modify('c',v)}
function wallsMeasure(i){let [x,z,u,v]=allWalls()[i];return Math.hypot(u-x,v-z)*scale}
function ui(){
 if(panel.hidden)return
 tabs.innerHTML=['الفرش','النوافذ','التشطيب','البناء'].map((v,i)=>button(v,'selectTab('+i+')',tabN===i)).join('')
 let h='',o=state.items[selected],f=state.windows[currentWin]
 if(tabN===0){
 h='<div class="choose">'+(plan===samplePlan?button('تأثيث مقترح','stage()'):'')+button(state.show?'إخفاء الفرش':'إظهار الفرش','save(()=>state.show=!state.show)')+button('إفراغ','emptyRoom()')+'</div>'
 if(o){
 h+='<b>'+types[o.t]+' · اسحب القطعة أو المس مكانها الجديد</b>'+colors(o.c,'partColor')+range('الحجم',o.size,.4,2,"modify('size',+this.value)")+'<div class="choose">'+button('تدوير ٤٥°',"modify('r',("+o.r+"+45)%360)")+button('نسخ','copyItem()')+button('حذف','removeItem()')+button('تم','selectTab(0)')+'</div>'
 }else h+='<p>'+(add<0?'اختر قطعة ثم المس الأرضية لوضعها. المس أي قطعة لتعديلها.':'المس المكان المطلوب لإضافة '+types[add])+'</p>'
 h+='<div class="cards">'+types.map((t,i)=>button('<svg viewBox="0 0 44 34"><path d="'+paths[i]+'"/></svg>'+t,'pickType('+i+')',i===add)).join('')+'</div>'
 }else if(tabN===1){
 h+='<p>اختر نمطًا والمس الجدار عند موضع الطاقه. المس إطارًا لتعديل مقاسه بالمتر.</p>'
 h+='<div class="cards">'+winNames.map((t,i)=>button('<svg viewBox="0 0 44 34"><path style="fill:#deebea" d="M4 3H40V31H4Z'+['','M22 3V31','M16 3V31M28 3V31M4 13H40M4 22H40','M13 3V31M22 3V31M31 3V31'][i]+'"/></svg>'+t,'winType('+i+')',(f?.type??windowType)===i)).join('')+'</div>لون الإطار'+colors(f?.c||frameColor,'frame')
 if(f){
 h+=range('العرض',f.w,.45,Math.min(4,wallsMeasure(f.i)-.12),"updateWin('w',+this.value)")+range('الارتفاع',f.h,.55,state.h-.42,"updateWin('h',+this.value)")+range('الجلسة',f.sill,.15,state.h-.9,"updateWin('sill',+this.value)")+'<div class="choose">'+button('حذف','removeWin()')+button('تم','selectTab(1)')+'</div>'
 }else h+='<div class="choose">'+(plan===samplePlan||plan.windows?button('توزيع مقترح','save(()=>state.windows=plan.windows?JSON.parse(JSON.stringify(plan.windows)):presets())'):'')+button('إزالة النوافذ','save(()=>state.windows=[])')+'</div>'
 h+='<p>النوافذ اختيارات تصميمية. لم تظهر مواقعها في الصورة الأصلية.</p>'
 }else if(tabN===2){
 h+='<div class="choose">'+button('كل الجدران','focusWall=false;side=-1;ui();build(true)',!focusWall)+button('جدار واحد','focusWall=true;ui()',focusWall)+'</div>'+finishControls()+(focusWall&&side<0?'<p>المس الجدار أولًا</p>':colors(state.paint[side]||state.base,'paintColor'))+'<b>الأرضية</b><div class="cards">'+fNames.slice(0,6).map((t,i)=>button('<i style="background:linear-gradient(135deg,#ffffff31,#0001),#'+floorColors[i].toString(16)+'"></i>'+t,'save(()=>state.f='+i+')',i===state.f)).join('')+'</div>'+tileControls()+button('أبيض سادة','save(()=>state.f=13)',state.f===13)+'<b>الإضاءة</b><div class="choose">'+['نهار','غروب','ليل'].map((v,i)=>button(v,'save(()=>state.light='+i+')',state.light===i)).join('')+'</div>لون إطارات الأبواب'+colors(state.trim,'setTrim')
 }else{
 h+='<p>المس نقطتين على الأرضية لبناء جدار. المس جدارًا لتعرف طوله أو تحذفه إذا كان مضافًا.</p>'
 if(first)h+=button('إلغاء نقطة البداية','selectTab(3)')
 if(side>=0)h+='<div class="line">طول الجدار '+wallsMeasure(side).toFixed(2)+' م'+(side>=plan.walls.length?button('حذف','deleteWall()'):'')+'</div>'
 h+=range('ارتفاع الجدران',state.h,2.3,5,'save(()=>state.h=+this.value)')+'<div class="choose">'+button('المقاسات','config.click()')+(plan===samplePlan?'':button('مقارنة بالصورة','comparePlan()'))+'</div><p>القياسات تقريبية. عرض البيت يضبط مقياس المخطط كله. تُحفظ اختياراتك في هذا المتصفح.</p>'
 }
 catalog.innerHTML=h
}
function stage(){save(()=>{state.items=furnish();state.show=true;selected=add=-1});say('تأثيث مقترح · تقدر تتراجع بالسهم')}
function emptyRoom(){save(()=>{state.items=[];selected=add=-1})}
function setTrim(v){save(()=>state.trim=v)}
function pickType(i){add=i;selected=-1;ui();build(true);say('المس الأرضية لوضع القطعة')}
function copyItem(){save(()=>{let o=state.items[selected];state.items.push({...o,x:o.x+.18,z:o.z+.18});selected=state.items.length-1})}
function removeItem(){save(()=>{state.items.splice(selected,1);selected=-1})}
function winType(i){windowType=i;placingWindow=true;if(state.windows[currentWin])updateWin('type',i);else{ui();say('المس الجدار لوضع الطاقه')}}
function removeWin(){save(()=>{state.windows.splice(currentWin,1);currentWin=side=-1})}
function deleteWall(){save(()=>{state.extra.splice(side-plan.walls.length,1);state.windows=state.windows.filter(f=>f.i!==side);for(let f of state.windows)if(f.i>side)f.i--;if(state.finishes){delete state.finishes[side];for(let i=side+1;i<=allWalls().length;i++)if(i in state.finishes){state.finishes[i-1]=state.finishes[i];delete state.finishes[i]}}delete state.paint[side];for(let i=side+1;i<=allWalls().length;i++){if(state.paint[i]){state.paint[i-1]=state.paint[i];delete state.paint[i]}}side=-1})}
design.onclick=()=>{samples.hidden=true;if(mode===walk){toggleTray();return}if(mode!==model)change(model);if(!panel.hidden)return closePanel.onclick();facadeMode(false);panel.hidden=false;document.body.classList.add('edit');yaw=.14;tilt=1.0;zoom=innerWidth<=900?1:Math.min(1,(innerWidth-365)/view.clientHeight);selectTab(0)}
closePanel.onclick=()=>{switchMode();build()}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
function hit(e){
 camera.updateMatrixWorld();world.updateMatrixWorld(true);let rect=view.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
 let hits=ray.intersectObjects(world.children.filter(o=>o.visible&&o.isMesh&&inspectKey(o)),false)
 const target=inspectKey(hits[0]?.object)
 let p=ray.ray.intersectPlane(plane,new T.Vector3())
 if(!p)return {target,part:hits[0]?.object.userData.item}
 let x=p.x/scale+plan.w/2,z=p.z/scale+plan.d/2
 return {target,x,z,ok:inside(x,z),part:hits[0]?.object.userData.item,w:hits.find(o=>o.object.userData.wall!=null)}
}
function tap(e){
 let {x,z,ok,part,w}=hit(e)
 if(tabN===0){
 if(add<0&&part!=null){detailOpen=false;selected=part;ui();build(true);panel.scrollTop=0;return}
 if(!ok)return say('اختر مكانًا داخل البيت')
 if(add>=0)save(()=>{state.show=true;state.items.push(item(add,x,z));selected=state.items.length-1;add=-1})
 else if(selected>=0)save(()=>Object.assign(state.items[selected],{x,z}))
 }else if(tabN===1){
 if(!w)return say('المس سطح الجدار')
 let i=w.object.userData.wall,[a,b,u,v]=allWalls()[i],L=wallsMeasure(i)
 if(L<.65)return say('الجدار قصير جدًا')
 let pos=((w.point.x/scale+plan.w/2-a)*(u-a)+(w.point.z/scale+plan.d/2-b)*(v-b))/((u-a)**2+(v-b)**2)
 let index=state.windows.findIndex(f=>f.i===i&&Math.abs(f.pos-pos)*L<f.w/2+.1);side=i
 if(index>=0){currentWin=index;if(placingWindow)updateWin('type',windowType);else{ui();build(true)}}
 else{let W=Math.min(L-.14,windowType===3?2.6:1.45);pos=Math.max((W/2+.06)/L,Math.min(1-(W/2+.06)/L,pos))
 if(state.windows.some(f=>f.i===i&&Math.abs(pos-f.pos)*L<(W+f.w)/2+.05))return say('المكان قريب من طاقة ثانية')
 save(()=>{state.windows.push({i,pos,type:windowType,w:W,h:windowType===3?2.35:1.5,sill:.85,c:frameColor});currentWin=state.windows.length-1})}
 placingWindow=false;panel.scrollTop=panel.scrollHeight
 }else if(tabN===2&&w){side=w.object.userData.wall;focusWall=true;ui();build(true)}
 else if(tabN===3){
 if(!first&&w){side=w.object.userData.wall;ui();build(true);return}
 if(!ok)return say('حدد نقطة داخل البيت')
 if(!first){first=[x,z];ui();say('المس نقطة نهاية الجدار');return}
 if(Math.hypot(first[0]-x,first[1]-z)<.25)return say('اختر نقطة أبعد')
 if(Math.abs(first[0]-x)<.13)x=first[0];if(Math.abs(first[1]-z)<.13)z=first[1]
 save(()=>{state.extra.push([...first,x,z]);side=allWalls().length-1;first=null})
 }
}
let press=null,drag=null,down=view.onpointerdown,moving=view.onpointermove,up=view.onpointerup
view.onpointerdown=e=>{down(e);if(panel.hidden&&mode!==walk&&exterior)return
 if(pts.size>1){press=drag=lastTap=null;return}
 tapStart=performance.now()
 press=[e.x,e.y];if(panel.hidden)return;let h=hit(e);if(!panel.hidden&&mode!==walk&&tabN===0&&add<0&&h.part!=null&&h.part===selected)drag={id:selected,start:JSON.stringify(state),x:h.x,z:h.z,o:{...state.items[selected]}}}
view.onpointermove=e=>{
 if(press&&Math.hypot(e.x-press[0],e.y-press[1])>7)press=lastTap=null
 if(drag&&press)return
 if(drag){let h=hit(e),x=drag.o.x+h.x-drag.x,z=drag.o.z+h.z-drag.z;if(inside(x,z)){let o=state.items[drag.id];for(let m of world.children)if(m.userData.item===drag.id){m.position.x+=(x-o.x)*scale;m.position.z+=(z-o.z)*scale}Object.assign(o,{x,z});draw()}return}
 if(!press)moving(e)
}
view.onpointerup=view.onpointercancel=e=>{up(e);if(e.type==='pointercancel')lastTap=null;if(press&&e.type==='pointerup'){if(pairedTap(e,hit(e))){if(panel.hidden&&movingItem>=0)placePicked(e);else if(panel.hidden&&add<0)inspectHit(hit(e));else if(mode===walk)walkTap(e);else tap(e)}}else if(drag){historyBack.push(drag.start);forward=[];persist();build(true)}press=drag=null}
function comparePlan(){
 let preview=$('overlay'),W=sheet.naturalWidth,H=sheet.naturalHeight
 preview.width=W;preview.height=H
 let g=preview.getContext('2d'),example=plan===samplePlan
 g.drawImage(sheet,0,0)
 if(example||plan.bounds){
 let [x,z,s]=example?[30,30,100]:plan.bounds
 g.translate(x,z);g.scale(s,s);g.lineWidth=.045
 allWalls().forEach(([a,b,c,d],j)=>{g.strokeStyle=j<plan.walls.length?'#ffb100':'#00ab83';g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()})
 }
 compare.showModal()
}

document.body.insertAdjacentHTML('beforeend','<dialog id="compare" class="large"><div class="title">مطابقة الجدران<button onclick="compare.close()">×</button></div><canvas id="overlay"></canvas><p>الأصفر محور الجدار في المجسّم، والأخضر إضافاتك. راجع الفتحات قبل اعتماد المقاسات.</p></dialog>')


function bakedFloor(w,d){
 const c=document.createElement('canvas'),N=renderer.isWebGLRenderer?(fine?2048:1024):768
 c.width=c.height=N;let g=c.getContext('2d'),sx=N/w,sy=N/d
 floorSurface(g,N,sx,sy)
 g.save();g.scale(sx,sy)
 for(let [blur,opacity,width] of [[.23,.29,.32],[.055,.42,.205]]){
 g.filter='blur('+Math.max(1,blur*sx)+'px)';g.strokeStyle='rgba(48,30,17,'+opacity+')';g.lineWidth=width*scale
 g.beginPath();for(let [x,z,u,v] of allWalls()){g.moveTo(x*scale,z*scale);g.lineTo(u*scale,v*scale)}g.stroke()
 }
 g.filter='blur('+Math.max(1,.09*sx)+'px)';g.fillStyle='rgba(37,26,18,.32)'
 if(state.show&&!exterior&&!isStack())for(let o of state.items){
 let [W,D]=sizes[o.t]
 g.save();g.translate(o.x*scale,o.z*scale);g.rotate(-o.r*Math.PI/180);g.scale(o.size*scale,o.size*scale);g.fillRect(-W/2,-D/2,W,D);g.restore()
 }
 g.restore()
 let m=mat(0xffffff),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;m.map=map;m.roughness=state.gloss?.19:.67;m.envMapIntensity=state.gloss?.32:.09;if(fine){m.bumpMap=map;m.bumpScale=.0007}
 if(!renderer.isWebGLRenderer)m.userData.pixels=g.getImageData(0,0,N,N).data
 return m
}


