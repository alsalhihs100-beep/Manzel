const skins=new Image();skins.onload=()=>{if(state)build(true)};skins.src='skins.webp'
const finishesList=['بديل رخام كالاكاتا','بديل خشب الجوز','رخام داكن','ميكروسمنت','ترافرتين','بلوط مخدّد','حجر رمادي','زليج أخضر','شرائح جوز']
const books=[new Image(),new Image()]
const swatches=[[0,0],[0,1],[0,2],[0,3],[1,0],[1,1],[1,2],[1,3],[2,1]]
let swatchCache=new Map()
for(let j of [0,1]){
 books[j].onload=()=>{if(typeof state==='object'&&state)build(true)}
 books[j].src=['slabs.webp','tiles.webp'][j]
}
function textureSample(id){
 if(swatchCache.has(id))return swatchCache.get(id)
 const [book,q]=swatches[id],pic=book===2?skins:books[book]
 if(!pic.naturalWidth)return
 let c=document.createElement('canvas');c.width=c.height=640
 let a=pic.naturalWidth/2,b=pic.naturalHeight/2
 c.getContext('2d').drawImage(pic,q%2*a+6,Math.floor(q/2)*b+6,a-12,b-12,0,0,640,640)
 swatchCache.set(id,c);return c
}
function swatchCard(id,txt,action,active){
 let [j,q]=swatches[id],file=['slabs','tiles','skins'][j]
 return button('<i style="background:url('+file+'.webp) '+(q%2?100:0)+'% '+(q>1?100:0)+'%/204% 204%"></i>'+txt,action,active)
}
function pickWall(i){
 if(focusWall&&side<0)return say('اختر جدارًا من المجسّم')
 save(()=>{
 if(focusWall){state.finishes=state.finishes||{};state.finishes[side]=i;delete state.paint[side]}
 else{state.cladding=i;state.finishes={};state.paint={}}
 })
}
function cladding(i){
 if(state.paint[i])return -1
 return state.finishes?.[i]??state.cladding??-1
}
function finishControls(){
 let chosen=focusWall?cladding(side):state.cladding??-1
 return '<h3>كسوة الجدران</h3><div class="cards">'+finishesList.map((s,i)=>swatchCard(i,s,'pickWall('+i+')',chosen===i)).join('')+button('دهان سادة','pickWall(-1)',chosen===-1)+'</div><b>لون الدهان</b>'
}
function tileControls(){
 return '<div class="cards">'+[4,0,2,6,3,7,1].map((v,j)=>swatchCard(v,fNames[j+6],'save(()=>state.f='+(j+6)+')',state.f===j+6)).join('')+'</div><b>مقاس البلاطة بالسنتيمتر</b><div class="choose">'+['٦٠ × ٦٠','٦٠ × ١٢٠','١٢٠ × ١٢٠','١٢٠ × ٢٤٠'].map((n,i)=>button(n,'save(()=>state.format='+i+')',(state.format??1)===i)).join('')+'</div><div class="choose">'+button('مطفي','save(()=>state.gloss=false)',!state.gloss)+button('مصقول','save(()=>state.gloss=true)',!!state.gloss)+'</div>'
}
function fittedWall(id,length,H,tint){
 const img=textureSample(id)
 if(!img)return plaster(tint)
 const c=document.createElement('canvas')
 c.width=Math.min(1408,Math.max(96,Math.round(length*220)))
 c.height=512
 let g=c.getContext('2d'),width=[1.22,.61,1.22,3,1.2,1.2,1.2,1.25,1.1][id],s=c.width*width/length
 for(let j=0;j*s<c.width&&j<180;j++){
  g.save();g.translate(j*s,0)
  if(j%2){g.translate(s,0);g.scale(-1,1)}
  g.drawImage(img,0,Math.max(0,1-H/state.h)*img.height,img.width,Math.min(1,H/state.h)*img.height,0,0,s+1,512);g.restore()
  if(id!==3&&id!==7){g.fillStyle='rgba(30,20,12,.58)';g.fillRect(j*s,0,1.05,512);g.fillStyle='#ffffff70';g.fillRect(j*s+1,0,.8,512)}
 }
 let grad=g.createLinearGradient(0,0,0,512)
 for(let [v,cl] of [[0,'#21190055'],[.028,'#ffd59211'],[.18,'#ffdea000'],[.76,'#321a0005'],[1,'#2619096e']])grad.addColorStop(v,cl)
 g.fillStyle=grad;g.fillRect(0,0,c.width,512)
 let m=mat('#ffffff');m.envMapIntensity=[.42,.17,.39,.05,.12,.09,.15,.32,.12][id];m.userData.finish=id
 m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=6
 m.roughness=[.24,.49,.24,.84,.61,.63,.67,.25,.5][id]
 m.bumpMap=m.map;m.bumpScale=[.0006,.001,.0006,.0025,.001,.008,.001,.005,.007][id]
 if(!renderer.isWebGLRenderer){let sc=document.createElement('canvas');sc.width=sc.height=512;let gc=sc.getContext('2d');gc.drawImage(c,0,0,512,512);m.userData.swatch=gc.getImageData(0,0,512,512).data}
 return m
}
function floorSurface(g,N,sx,sy){
 if(state.f===13){g.fillStyle='#f8f8f6';g.fillRect(0,0,N,N);return}
 let id=[4,0,2,6,3,7,1][state.f-6]
 let img=id==null?tile().map?.image:textureSample(id)
 g.fillStyle='#ded5c6';g.fillRect(0,0,N,N)
 if(!img)return
 let [tw,th]=[[.6,.6],[1.2,.6],[1.2,1.2],[2.4,1.2]][state.format??1]
 if([1,4,12].includes(state.f)){tw=1.8;th=.23}
 let px=tw*sx,py=th*sy,cols=Math.ceil(N/px)+1
 if(N/py*cols>18000){g.drawImage(img,0,0,N,N);return}
 g.fillStyle='#82786c';g.fillRect(0,0,N,N)
 for(let y=0,j=0;y<N;y+=py,j++){
  for(let i=0;i<cols;i++){
   let x=(i-(th<.3?j%3/3:0))*px
   let gap=Math.max(.75,sx*.003),hash=((j*317+i*223+1)%97)/97
   g.save();g.translate(x+px/2,y+py/2);g.scale(i%2?-1:1,j%2?-1:1)
   let a=px-gap,b=py-gap,A=img.width,H=img.height
   if(id===1){g.rotate(Math.PI/2);[a,b]=[b,a]}
   let sw=A*(.66+.27*hash),sh=H*(.8-.14*hash)
   if(a>b)sh=Math.min(H,sw*b/a);else sw=Math.min(A,sh*a/b)
   g.drawImage(img,(A-sw)*hash,(H-sh)*(1-hash),sw,sh,-a/2,-b/2,a,b)
   g.fillStyle='rgba(250,241,225,'+(.05*hash)+')';g.fillRect(-a/2,-b/2,a,b)
   g.fillStyle='#ffffff49';g.fillRect(-a/2,-b/2,a,.85)
   g.restore()
  }
 }
 if(id==null){g.globalCompositeOperation='multiply';g.fillStyle='#'+tile().color.getHexString();g.fillRect(0,0,N,N);g.globalCompositeOperation='source-over'}
}
function addLuminaires(h){
 let m=surface(state.dark?'#83868a':'#ffefd7');m.emissive.set(state.light===0?'#fffefa':'#ffe6c4');m.emissiveIntensity=state.dark?0:2*(state.brightness??1)
 let ring=surface('#4d443b')
 for(let [_,x,z] of plan.rooms){
  for(let a of [-.76,.76])for(let shift of [-.84,.84]){
   let u=x*scale+a,v=z*scale+shift
   if(!inside(u/scale,v/scale))continue
   if(allWalls().some(([x,y,c,d])=>{let k=Math.max(0,Math.min(1,((u/scale-x)*(c-x)+(v/scale-y)*(d-y))/((c-x)**2+(d-y)**2)));return Math.hypot(u/scale-x-k*(c-x),v/scale-y-k*(d-y))<.52/scale}))continue
   let b=mesh(tube,ring,u,h-.016,v);b.scale.set(.118,.032,.118)
   let bulb=mesh(tube,m,u,h-.034,v);bulb.scale.set(.087,.012,.087);bulb.userData.spot=true
  }
 }
}

let materialPage=0
function quickFinish(){
 const floors=[4,0,2,6,3,7,1]
 let cards=materialPage?finishesList.map((s,i)=>swatchCard(i,s,'focusWall=false;pickWall('+i+');quickFinish()',state.cladding===i)).join('')+button('دهان أبيض',"paintWhite()",state.cladding===-1&&state.base==='#ffffff'):
 floors.map((v,i)=>swatchCard(v,fNames[i+6],'save(()=>state.f='+(i+6)+');quickFinish()',state.f===i+6)).join('')+button('أبيض','save(()=>state.f=13);quickFinish()',state.f===13)
 samples.innerHTML='<div class="tabs">'+button('الأرضية','materialPage=0;quickFinish()',!materialPage)+button('كل الجدران','materialPage=1;quickFinish()',materialPage)+button('تم','samples.hidden=true')+'</div><div class="reel">'+cards+'</div>'+(materialPage?'':'<div class="tabs">'+['60×60','60×120','120×120','120×240'].map((s,i)=>button(s,'save(()=>state.format='+i+');quickFinish()',state.format===i)).join('')+button(state.gloss?'مصقول':'مطفي','save(()=>state.gloss=!state.gloss);quickFinish()',state.gloss)+'</div>')
}
function paintWhite(){focusWall=false;paintColor('#ffffff');quickFinish()}
blankRoom.onclick=()=>{
 plan=samplePlan;activate('blank');document.body.classList.remove('empty');lift.value=0;change(walk)
}
