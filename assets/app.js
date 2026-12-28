const icons={cube:"M12 2 22 7.5V17L12 22 2 17V7.5ZM2 7.5 12 13 22 7.5M12 13V22",foot:"M14 4a1.6 1.6 0 1 0 .01 0M6 13l2-4 4-1 3 5 4 1M12 8l-2 7-5 6M10 15l5 2 1 5",plan:"M3 3H21V21H3ZM11 3V10M11 15V21M11 12H21M3 14H7",up:"M12 16V3M6 9l6-6 6 6M3 15v6h18v-6",plus:"M4 12H20M12 4V20",minus:"M4 12H20",reset:"M4 4V10H10M4 10a8 8 0 1 1 1 7",settings:"M3 7H8M12 7H21M3 17H13M17 17H21M8 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",full:"M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"}
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+icons[b.dataset.i]+'"/></svg>'))
const samplePlan={w:6,d:5,floor:[[0,0],[6,0],[6,5],[0,5]],walls:[[0,.1,6,.1],[.1,0,.1,5],[5.9,0,5.9,5],[0,4.9,2.5,4.9],[3.5,4.9,6,4.9]],doors:[[2.5,4.9,3.5,4.9]],rooms:[['فيلا تجريبية',3,4.45]]}
const T=THREE,renderer=view.getContext("webgl2",{alpha:true,antialias:true})?new T.WebGLRenderer({canvas:view,alpha:true,antialias:true}):software(),camera=new T.PerspectiveCamera(38,1,.025,600),scene=new T.Scene(),world=new T.Group()
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
scene.add(world,new T.HemisphereLight(0xfff9ee,0xe5dfd5,2.05))
const sun=new T.DirectionalLight(0xfff4db,2.15)
sun.position.set(-7,15,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:45});sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;scene.add(sun)
let plan=null,mode=model,yaw=.38,tilt=1.01,zoom=1,px,pz,scale=1,roof
function mat(color){return new T.MeshStandardMaterial({color,envMapIntensity:.32})}
const wall=mat(0xeeeae2),edge=mat(0x475552),wood=mat(0x95643f),trim=mat(0xb19b80),stone=mat(0xd5cab9),boxGeo=new T.BoxGeometry()
function mesh(g,m,x,y,z){let a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;world.add(a);return a}
function box(x,y,z,w,h,d,m,a=0){let b=mesh(boxGeo,m,x,y,z);b.scale.set(w,h,d);b.rotation.y=a;return b}
let pendingFrame=0,refreshThumb=true
function requestDraw(){
 if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{pendingFrame=0;draw()})
}
function build(keep=false){
 refreshThumb=true
 renderer.shadowMap.autoUpdate=mode!==walk
 renderer.shadowMap.needsUpdate=true
 connectWalls();syncDock();let room=places.value;startScene()
 for(let b of world.children){if(b.isSpotLight)b.shadow.dispose();if(!b.isMesh||b.userData.imported)continue;if(!b.geometry.userData.fixed&&b.geometry!==boxGeo)b.geometry.dispose();if(b.material.map&&!b.material.userData.fixed){b.material.map.dispose();b.material.dispose()}}
 deck=[];world.clear();scale=widthM.value/plan.w;let h=+heightM.value,w=plan.w*scale,d=plan.d*scale
 const reach=Math.max(8,Math.hypot(w,d)*.62+3);sun.position.normalize().multiplyScalar(reach*2);Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:reach*4});sun.shadow.camera.updateProjectionMatrix();document.querySelector("main").dataset.light=state.light
 world.position.set(-w/2,0,-d/2)
 let shape=new T.Shape(plan.floor.map(([x,z])=>new T.Vector2(x*scale,-z*scale)))
 let slab=mesh(new T.ExtrudeGeometry(shape,{depth:.19,bevelEnabled:false}),bakedFloor(w,d),0,-.19,0);let uv=slab.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/w,1+uv.getY(j)/d);slab.userData.floor=true;linkFloor(slab);slab.rotation.x=-Math.PI/2
 const ceilingMat=surface(state.ceilingColor||"#ffffff");ceilingMat.side=T.DoubleSide;roof=mesh(new T.ShapeGeometry(shape),ceilingMat,0,h,0);roof.rotation.x=-Math.PI/2;roof.userData.ceiling=true;roof.castShadow=true;wall.side=T.DoubleSide
 function segment([x,z,u,v],door){
 let a=Math.atan2(z-v,u-x),l=Math.hypot(u-x,v-z)*scale,x0=(x+u)*scale/2,z0=(z+v)*scale/2
 function strip(y,L,H,D,m){box(x0,y,z0,L,H,D,m,a)}
 let thick=(plan.thick||.2)*scale
 if(door!==false){
 const start=world.children.length,style=state.jambs?.[door]||{}
 const jamb=surface(style.color||state.trim,style.wood?0:-1),band=style.width||.075
 for(let [i,j] of [[x,z],[u,v]])box(i*scale,1.08,j*scale,band,2.16,thick+.045,jamb,a)
 strip(2.15,l+band,band,thick+.045,jamb)
 if(style.leaf)fitDoor(style,band,l,x0,z0,a,jamb)
 if(mode===walk||exterior){
  const wi=headers[door],color=state.paint[wi]||state.base
  const lintel=plaster(color),topStart=world.children.length
  let finish=cladding(wi)
  strip((h+2.18)/2,l,h-2.18,thick,mode===walk&&finish>=0?fittedWall(finish,l,h-2.18,color):lintel)
  if(mode===walk){
   strip(h-.085,l,.09,thick+.032,lintel)
   strip(h-.146,l,.025,thick+.092,state.dark?lintel:glow())
   strip(h-.184,l,.052,thick+.116,lintel)
  }
  if(wi!=null)for(let j=topStart;j<world.children.length;j++)world.children[j].userData.wall=wi
 }
 for(let j=start;j<world.children.length;j++)if(world.children[j].userData.wall==null)world.children[j].userData.door=door
 }else{construct([x,z,u,v],h,thick)}
 }
 allWalls().forEach((s,i)=>{wallIndex=i;segment(s,false)});plan.doors.forEach((s,i)=>segment(s,i))
 if(exterior){facade(shape,w,d,h)}else{
  const first=world.children.length;addStairs()
  for(let i=first;i<world.children.length;i++)world.children[i].userData.stairs=true
  decorate(h,w,d)
 }
 if((mode===walk||exterior)&&renderer.isWebGLRenderer){
  const start=world.children.length
  if(state.rural!==false)village(w,d)
  else{streetscape(w,d)
  const span=Math.hypot(w,d)+10,patio=paving(false)
  patio.map.repeat.set(span/4.8,span/4.8)
  box(w/2,-.33,d/2,span,.23,span,patio)}
  for(let i=start;i<world.children.length;i++)world.children[i].userData.backdrop=true
 }
 indoorShadows(h)
 if(isStack())makeDeck(shape,w,d,h);
 let ground=mesh(groundGeo,groundMat,0,exterior?-.26:-.205,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false
 sizeTag.textContent=w.toFixed(2)+' × '+d.toFixed(2)+' م  ·  ارتفاع '+h+' م'
 if(plan!==samplePlan){nameTag.textContent=exterior?'واجهة مقترحة':'توزيع المساحات';sizeTag.textContent+=state.calibrated?' · مقياس معاير':' · تقديري'}
 notice.textContent=plan===samplePlan?'فيلا تجريبية. ارفع صورة مخططك من جهازك لتبدأ تصميم بيتك.':'الأبعاد تقريبية. راجع العرض مع الصورة الأصلية. الواجهة والطوايق وارتفاع السقف مقترحات قابلة للتعديل. عدد المساحات المكتشفة '+plan.rooms.length
 places.innerHTML=plan.rooms.map(([label],i)=>'<option value="'+i+'">'+label.replace(/([0-9.]+) م²/,(_,a)=>(a*scale*scale).toFixed(1)+" م²")+'</option>').join('')
 daylight.value=state.light;if(plan===samplePlan)nameTag.textContent="فيلا النخيل";if(keep){places.value=room;draw()}else reset()
}
function draw(){
 if(!plan||!roof)return
 if(pendingFrame){cancelAnimationFrame(pendingFrame);pendingFrame=0}
 syncLayout();let w=view.clientWidth,h=view.clientHeight;if(!w||!h)return
 if(Math.abs(view.width-w*renderer.getPixelRatio())>1||Math.abs(view.height-h*renderer.getPixelRatio())>1)renderer.setSize(w,h,false)
 document.body.classList.toggle("walking",mode===walk);angle.hidden=!exterior;camera.aspect=w/h;roof.visible=mode===walk
 if(mode===walk){camera.near=.09;camera.clearViewOffset();camera.fov=2*Math.atan(Math.tan(77*Math.PI/360)/zoom)*180/Math.PI;camera.position.set((px-plan.w/2)*scale,1.58,(pz-plan.d/2)*scale);camera.rotation.order='YXZ';camera.rotation.set(tilt,-yaw,0)}
 else if(exterior){streetCamera();camera.clearViewOffset()}
 else if(isStack()){
  camera.fov=42
  const span=Math.max(plan.w,plan.d)*scale,r=Math.max(span*2.16,span*1.87/camera.aspect,12)/zoom
  const y=state.h*.6+deckGap()*.45
  camera.position.set(Math.sin(yaw)*Math.cos(tilt)*r,y+Math.sin(tilt)*r,Math.cos(yaw)*Math.cos(tilt)*r)
  camera.clearViewOffset();camera.lookAt(0,y,0)
 }
 else{camera.fov=36;let r=Math.max(plan.w,plan.d)*scale*(exterior?(camera.aspect>1.25?1.82:1.98):2.08)*Math.max(1.09,1.01/camera.aspect)/zoom
 camera.position.set(Math.sin(yaw)*Math.cos(tilt)*r,1+Math.sin(tilt)*r,Math.cos(yaw)*Math.cos(tilt)*r);camera.lookAt(0,1,0);camera.setViewOffset(w,h,shift(),0,w,h)}
 for(let o of world.children)if(o.userData.palm)o.rotation.y=Math.atan2(camera.position.x-world.position.x-o.position.x,camera.position.z-world.position.z-o.position.z)
 applyPan(w,h);for(let obj of world.children)if(obj.userData.follow)obj.position.set(px*scale,2.55,pz*scale);camera.updateProjectionMatrix();reflectTiles();renderer.render(scene,camera);contactShadows();updateShowcase();if(mode===walk)drawMap()
}
function reset(){panX=panY=0;angle.hidden=!exterior;angle.setAttribute("aria-label",nearDoor?"عرض كامل":"عند المدخل");zoom=1;camera.clearViewOffset();yaw=exterior?-.19:.49;tilt=exterior?(nearDoor?-.025:.32):isStack()?.43:1.12;if(mode===walk){[,px,pz]=plan.rooms[+places.value];yaw=roomBearing(px,pz);tilt=-.065;refreshLights()}draw()}
shellView.onclick=()=>change(model,!exterior)
function change(m,out=false){movingItem=-1;dismissTools();cinema=false;document.body.classList.remove("immersive");tray.hidden=true;facadeMode(m===model&&out);shellView.hidden=true;samples.hidden=true;front.classList.toggle("on",exterior);skyTime.hidden=m===walk;mode=m;switchMode();for(let b of [model,walk,flat])b.classList.toggle('on',m===b&&!exterior)
 sheet.hidden=m!==flat;view.hidden=m===flat;places.hidden=steps.hidden=m!==walk;plus.hidden=minus.hidden=m===walk;document.querySelector('aside').hidden=m===walk;hint.hidden=m!==model
 sheet.style.transform='';build()}
for(let b of [model,walk,flat])b.onclick=()=>change(b)
places.onchange=reset;home.onclick=()=>{sheet.style.transform='';reset()}
config.onclick=()=>{syncInputs();measure.hidden=!plan.bounds;options.showModal()};params.onsubmit=e=>{e.preventDefault();options.close();recordSettings();build()}
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>fail('المتصفح لا يدعم ملء الشاشة'))
let pts=new Map()
view.onpointerdown=trackDown
view.onpointermove=trackMove
view.onpointerup=view.onpointercancel=trackUp
plus.onclick=()=>zoomBy(1.2);minus.onclick=()=>zoomBy(1/1.2)
let lastLighting=0
function move(a,b){lastTap=null;
 const x=px+.22*(a*Math.cos(yaw)+b*Math.sin(yaw))/scale,z=pz+.22*(a*Math.sin(yaw)-b*Math.cos(yaw))/scale
 const radius=(plan.thick||.2)/2+.13/scale
 const barriers=allWalls().concat(plan.doors.filter((_,i)=>state.jambs?.[i]?.leaf===2))
 const open=(u,v)=>inside(u,v)&&!barriers.some(([p,q,r,s])=>{
  const dx=r-p,dz=s-q,t=Math.max(0,Math.min(1,((u-p)*dx+(v-q)*dz)/(dx*dx+dz*dz||1)))
  return (u-p-t*dx)**2+(v-q-t*dz)**2<radius*radius
 })
 if(open(x,z)){px=x;pz=z}
 else if(x!==px&&open(x,pz))px=x
 else if(z!==pz&&open(px,z))pz=z
 else return
 if(performance.now()-lastLighting>190){lastLighting=performance.now();refreshLights()}
 draw()
}
for(let b of steps.children){let id;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);let tick=()=>move(...b.dataset.m.split(',').map(Number));tick();id=setInterval(tick,110)};b.onlostpointercapture=()=>clearInterval(id)}
onresize=draw
function analyze(im){
 let c=document.createElement('canvas'),k=768/Math.max(im.width,im.height),w=c.width=Math.round(im.width*k),h=c.height=Math.round(im.height*k),ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h)
 let data=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h),sum=new Int32Array(w*h)
 for(let i=0;i<w*h;i++){let j=i*4;mask[i]=data[j]+data[j+1]+data[j+2]<612;sum[i]=mask[i]+(i%w?sum[i-1]:0)+(i>=w?sum[i-w]:0)-(i>=w&&i%w?sum[i-w-1]:0)}
 function avg(i,a,b){let l=i-b*w-a-1,r=i+b*w+a;return (sum[r]-sum[r-2*a-1]-sum[l+2*a+1]+sum[l])/((2*a+1)*(2*b+1))}
 for(let y=13;y<h-13;y++)for(let x=13;x<w-13;x++){let i=x+y*w,n=tree,f=[mask[i],avg(i,2,2),avg(i,12,1),avg(i,1,12),avg(i,4,4)];while(typeof n!=='number')n=n[f[n[0]]<=n[1]?2:3];mask[i]=n}
 let q=Math.min(1,1600/Math.max(im.width,im.height))
 c.width=Math.round(im.width*q);c.height=Math.round(im.height*q);ctx.drawImage(im,0,0,c.width,c.height)
 let traced=traceWalls(data,w,h,k,mask,ctx.getImageData(0,0,c.width,c.height));if(traced&&traced.w>=3&&traced.w<=100)return traced
 let lines=[],doors=[]
 for(let v of [0,1]){
 let groups=[]
 for(let y=3;y<(v?w:h)-3;y++){let a=-1
 for(let x=0;x<(v?h:w);x++){
 if(mask[v?x*w+y:y*w+x]&&x<(v?h:w)-1){if(a<0)a=x;continue}
 if(a>=0&&x-a>8){let g=groups.find(g=>g.end===y-1&&Math.min(g.b,x)-Math.max(g.a,a)>.7*Math.max(x-a,g.b-g.a))
 if(g){g.end=y;g.a=Math.min(a,g.a);g.b=Math.max(x,g.b)}else groups.push({a,b:x,start:y,end:y})}
 a=-1}}
 let valid=groups.filter(g=>g.end-g.start>=2&&g.end-g.start<32).map(g=>[g.a,(g.start+g.end)/2,g.b])
 let seg=(a,y,b)=>v?[y,a,y,b]:[a,y,b,y]
 for(let [a,y,b] of valid){lines.push(seg(a,y,b));let next=valid.filter(([u,z])=>Math.abs(z-y)<4&&u>b+12&&u<b+70).sort((p,q)=>p[0]-q[0])[0];if(next)doors.push(seg(b,y,next[0]))}
 }
 if(lines.length<4||lines.length>180)throw Error('اختر صورة واضحة من الأعلى بجدران سميكة على خلفية بيضاء.')
 let xs=lines.flatMap(s=>[s[0],s[2]]),zs=lines.flatMap(s=>[s[1],s[3]]),x=Math.min(...xs),z=Math.min(...zs),W=Math.max(...xs)-x,D=Math.max(...zs)-z
 if(Math.min(W,D)<90)throw Error('تعذر تمييز حدود البيت')
 let convert=s=>s.map((n,i)=>(n-(i%2?z:x))*13/W),d=D*13/W
 let walls=lines.map(convert),rooms=[]
 for(let j of [.5,.25,.75])for(let i of [.5,.25,.75]){
 let a=13*i,b=d*j;if(!walls.some(([x,z,u,v])=>a>x-.38&&a<u+.38&&b>z-.38&&b<v+.38))rooms.push(['نقطة '+(rooms.length+1),a,b])}
 if(!rooms.length)throw Error('تعذر تحديد مساحة داخلية')
 return {bounds:[x/k,z/k,W/13/k],w:13,d,walls,doors:doors.map(convert),rooms,floor:[[0,0],[13,0],[13,d],[0,d]]}
}
function fail(t){errorText.textContent=t;msg.showModal()}
startPlan.onclick=upload.onclick=()=>file.click()
let url
file.onchange=async()=>{
 let f=file.files[0];if(!f)return
 let src=URL.createObjectURL(f),im=new Image();im.src=src
 try{startPlan.disabled=true;startPlan.textContent='جارٍ قراءة المخطط…';await im.decode();let p=analyze(im);if(!p?.walls?.length||!p.rooms?.length)throw Error('تعذّر اكتشاف الجدران')
 let c=document.createElement('canvas');c.width=c.height=80;let ctx=c.getContext('2d',{willReadFrequently:true})
 function pixels(i){ctx.drawImage(i,0,0,80,80);return ctx.getImageData(0,0,80,80).data}
 nearDoor=false;lift.value=0;plan=p;activate(fingerprint(pixels(im)))
 let previous=url;sheet.src=src;nameTag.textContent=plan===samplePlan?'فيلا تجريبية':'قراءة تجريبية · عرض تقديري';syncInputs();change(model);url=src;if(previous)URL.revokeObjectURL(previous);document.body.classList.remove('empty');draw();say(plan.facades?'تم بناء المجسّم':'نموذج تقريبي · راجع المقاسات')
 }catch(e){URL.revokeObjectURL(src);fail(e.name==='Error'?e.message:'تعذر قراءة الصورة، جرّب JPG أو PNG.')}file.value='';startPlan.disabled=false;startPlan.textContent='رفع المخطط'
}
function software(){
 const ctx=view.getContext('2d')
 return {shadowMap:{},setPixelRatio(){},getPixelRatio(){return 1},setSize(w,h){view.width=w;view.height=h},render(scene,cam){
 let w=view.width,h=view.height,img=ctx.createImageData(w,h),pixels=img.data,depth=new Float32Array(w*h)
 cam.updateMatrixWorld();world.updateMatrixWorld(true)
 let raw=null,swatch=null,isWall=false;let vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 function tri(a,b,c,rgb,tex){
 let ax=a.x,ay=a.y,bx=b.x-ax,by=b.y-ay,cx=c.x-ax,cy=c.y-ay,det=bx*cy-by*cx;if(Math.abs(det)<.001)return
 let x0=Math.max(0,Math.ceil(Math.min(ax,b.x,c.x))),x1=Math.min(w-1,Math.max(ax,b.x,c.x)),y0=Math.max(0,Math.ceil(Math.min(ay,b.y,c.y))),y1=Math.min(h-1,Math.max(ay,b.y,c.y))
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
 let u=((x-ax)*cy-(y-ay)*cx)/det,v=((y-ay)*bx-(x-ax)*by)/det,t=1-u-v;if(Math.min(t,u,v)<-1e-6)continue
 let d=t*a.z+u*b.z+v*c.z,i=y*w+x;if(d<=depth[i])continue;depth[i]=d
 let k=1
 if(isWall){let U=(a.u*t+b.u*u+c.u*v)/d,V=(a.v*t+b.v*u+c.v*v)/d;k=.84+.19*V-.22*Math.exp(-V*21)-.12*Math.exp((V-1)*24)+.09*Math.sin(U*16)*Math.pow(V,4)}
 if(raw){let U=(a.u*t+b.u*u+c.u*v)/d,V=(a.v*t+b.v*u+c.v*v)/d,j=4*((Math.abs(U*512)|0)%512+512*((Math.abs(V*512)|0)%512));k*=.45+.60*raw[j]/255}
 if(swatch){let U=(a.u*t+b.u*u+c.u*v)/d,V=(a.v*t+b.v*u+c.v*v)/d,j=4*((Math.abs(U*511)|0)%512+512*((Math.abs((1-V)*511)|0)%512));for(let q=0;q<3;q++)pixels[4*i+q]=rgb[q]*swatch[j+q]*k/255;pixels[4*i+3]=255;continue}
 if(tex){let X=(a.u*t+b.u*u+c.u*v)/d,Y=(a.v*t+b.v*u+c.v*v)/d,j=4*(Math.min(767,Math.max(0,Math.floor(X*768)))+768*Math.min(767,Math.max(0,Math.floor((1-Y)*768))));pixels[4*i]=tex[j]*rgb[0]/255;pixels[4*i+1]=tex[j+1]*rgb[1]/255;pixels[4*i+2]=tex[j+2]*rgb[2]/255;pixels[4*i+3]=255;continue}
 pixels[4*i]=rgb[0]*k;pixels[4*i+1]=rgb[1]*k;pixels[4*i+2]=rgb[2]*k;pixels[4*i+3]=255
 }}
 for(let obj of world.children){
 if(obj.material?.transparent||!obj.isMesh||!obj.visible||obj.material.isShadowMaterial)continue
 swatch=obj.material.userData.swatch;raw=obj.material.userData.raw;isWall=obj.userData.wall!=null&&obj.scale.y>1&&obj.scale.x>.35;let g=obj.geometry===roundGeo&&mode!==walk?boxGeo:obj.geometry,pos=g.attributes.position,idx=g.index,m=new T.Matrix4().multiplyMatrices(vp,obj.matrixWorld),tex=obj.material.userData.pixels,col=obj.material.color.clone();col.convertLinearToSRGB()
 for(let i=0;i<(idx?idx.count:pos.count);i+=3){
 let ix=j=>idx?idx.getX(i+j):i+j,n=new T.Vector3().fromBufferAttribute(g.attributes.normal,ix(0)).transformDirection(obj.matrixWorld);if(g===boxGeo&&n.dot(new T.Vector3().subVectors(cam.position,new T.Vector3().setFromMatrixPosition(obj.matrixWorld)))<0)continue
 let lum=.77+.21*n.y-.12*n.x+.07*n.z
 if(obj===roof)lum=.94;if(obj.material.emissiveIntensity===1&&obj.material.emissive?.r>.4)lum=1.7;lum*=lighting();if(obj.material.isMeshBasicMaterial)lum=1
 let rgb=[col.r,col.g,col.b].map(v=>v*255*lum)
 let pts=[0,1,2].map(j=>{let k=ix(j),p=new T.Vector4(pos.getX(k),pos.getY(k),pos.getZ(k),1).applyMatrix4(m);return [p.x,p.y,p.w,g.attributes.uv.getX(k),g.attributes.uv.getY(k)]}),out=[]
 for(let j=0;j<3;j++){let p=pts[j],q=pts[(j+1)%3];if(p[2]>=.03)out.push(p);if((p[2]>=.03)!=(q[2]>=.03))out.push(p.map((a,k)=>a+(q[k]-a)*(.03-p[2])/(q[2]-p[2])))}
 let s=out.map(([x,y,z,u,v])=>({x:(1+x/z)*w/2,y:(1-y/z)*h/2,z:1/z,u:u/z,v:v/z}))
 for(let j=2;j<s.length;j++)tri(s[0],s[j-1],s[j],rgb,tex)
 }}
 let step=Math.max(2,Math.round(w/170))
 const jumps=[1,w,step,w*step,step*3,w*step*3,step*(w+1),step*(w-1)]
 for(let i=step*w*3;i<depth.length-step*w*3;i++){
 let z=depth[i];if(!z)continue
 let ao=0
 for(let j=0;j<8;j++){
 let q=depth[i+jumps[j]],r=depth[i-jumps[j]],dz=(q+r-z*2)/(z*z)
 if(dz>.001&&q>0&&r>0)ao+=Math.min(1,dz*38)/(1+dz*2.4)
 }
 let x=(i%w)/w-.5,y=i/(w*h)-.5,k=(1-.063*ao)*(1-.32*(x*x+y*y))
 pixels[i*4]*=k;pixels[i*4+1]*=k;pixels[i*4+2]*=k
 }
 ctx.putImageData(img,0,0)
 }}
}
window.backManzel=()=>{
 if(movingItem>=0){movingItem=selected=-1;return true}
 if(!inspector.hidden){dismissTools();return true}
 if(!samples.hidden){samples.hidden=true;return true}
 if(draft){finishPreview(false);return true}
 const dialog=document.querySelector('dialog[open]')
 if(dialog){dialog.close();return true}
 if(mode===walk&&(!tray.hidden||selected>=0||add>=0)){endTouch();return true}
 if(!panel.hidden){closePanel.click();return true}
 if(mode!==model){change(model);return true}
 return false
}


