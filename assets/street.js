let nearDoor=true
const panorama=new Image(),datePalm=new Image()
panorama.onload=datePalm.onload=()=>{if(typeof state!=='undefined'&&state)build(true)}
panorama.src='sky.webp';datePalm.src='palm.webp'
function entrance(){
 let i=plan.entrances?.findIndex(Boolean)??-1
 if(i<0)return [0,plan.d*scale/2,0]
 let [x,z,u,v]=plan.doors[i],s=plan.entrances[i]
 return [((x+u-plan.w)/2)*scale,((z+v-plan.d)/2)*scale,Math.atan2(s*(v-z),s*(x-u))]
}
function streetCamera(){
 const [x,z,axis]=entrance(),a=axis+yaw
 let k=Math.max(plan.w,plan.d)*scale,wide=Math.max(.95,1/camera.aspect)
 camera.fov=nearDoor?55:43
 let r=(nearDoor?Math.max(5,4.1*wide):k*(.62+1.46*wide))/zoom
 const blend=nearDoor?Math.min(1,Math.abs(yaw)/1.15):1
 let smooth=blend*blend*(3-2*blend)
 let X=x*(1-smooth),Z=z*(1-smooth)
 if(nearDoor)r+=smooth*Math.max(k*.82,Math.hypot(x,z)+2)
 const y=nearDoor?1.55:state.h*.53
 camera.position.set(X+r*Math.sin(a)*Math.cos(tilt),y+r*Math.sin(tilt),Z+r*Math.cos(a)*Math.cos(tilt))
 camera.lookAt(X,y,Z)
}
function streetscape(w,d){
 let n=state.light
 if(panorama.naturalWidth){
  let tex=new T.Texture(panorama);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping;tex.repeat.x=2;tex.needsUpdate=true
  const inside=mode===walk
  const rad=inside?Math.hypot(w,d)*.5+4:Math.max(56,Math.hypot(w,d)*1.5)
  let sky=mesh(new T.CylinderGeometry(rad,rad,rad*1.12,96,1,true),new T.MeshBasicMaterial({map:tex,color:[0xffffff,0xffeadb,0x414665][n],side:T.BackSide}),w/2,inside?rad*.56-.32:rad*.49-1,d/2)
  sky.castShadow=sky.receiveShadow=false
 }
 if(mode!==walk&&datePalm.naturalWidth){
  for(let [x,z,H] of [[-2,d+1,6.8],[w+2,d-.7,7.8],[-2,1,6],[w+2,2,5.8]]){
   let tex=new T.Texture(datePalm);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
   let palm=mesh(new T.PlaneGeometry(H*datePalm.width/datePalm.height,H),new T.MeshBasicMaterial({map:tex,alphaTest:.42,side:T.DoubleSide,color:[0xffffff,0xffddbd,0x505264][n]}),x,H/2-.3,z)
   palm.userData.palm=true;palm.castShadow=false
  }
 }
}
function paving(road){
 let key=road?'asphalt':'limestone'
 if(cache.has(key))return cache.get(key)
 let c=document.createElement('canvas');c.width=c.height=512
 let g=c.getContext('2d'),img=g.createImageData(512,512)
 let seed=53
 for(let i=0;i<512*512;i++){
  let x=i%512,y=i>>9
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  let b=road?104:218
  let t=b+(seed/4294967296-.5)*(road?92:27)
  if(!road&&(y%64===0||(x+64*(Math.floor(y/64)%2))%128===0))t-=67
  img.data.set([t,t*(road?1:.935),t*(road?1.03:.84),255],i*4)
 }
 g.putImageData(img,0,0)
 let tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(road?32:3,road?32:3);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 let m=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.018,roughness:road?.68:.84});m.userData.fixed=true;cache.set(key,m);return m
}
angle.onclick=()=>{nearDoor=!nearDoor;reset()}
function cutStone(color,W,H){
 const key='stone-'+color+'-'+W.toFixed(2)+'-'+H.toFixed(2)
 if(cache.has(key))return cache.get(key)
 if(window.onlineStone&&!cache.has("stoneTile"))cache.set("stoneTile",{map:window.onlineStone,dispose(){}});if(!cache.has('stoneTile')){
  const c=document.createElement('canvas');c.width=512;c.height=256
  const g=c.getContext('2d'),im=g.createImageData(512,256)
  let seed=17
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
   seed=(1664525*seed+1013904223)>>>0
   let k=241+14*(seed/4294967296-.5)+3*Math.sin(y*.34+Math.sin(x*.04))+4*Math.sin(y*.12+x*.02)
   if(y<2||x<2)k=165
   if(y===2||x===2)k=255
   im.data.set([k,k-3,k-8,255],(y*512+x)*4)
  }
  g.putImageData(im,0,0)
  let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  cache.set('stoneTile',{map:tex,dispose(){}})
 }
 const tex=cache.get('stoneTile').map.clone()
 if(window.onlineStone)tex.repeat.set(W/3,H/3);else tex.repeat.set(Math.max(1,Math.round(W/1.24)),Math.max(1,Math.round(H/.62)));tex.needsUpdate=true
 let m=new T.MeshStandardMaterial({map:tex,color,bumpMap:tex,bumpScale:.013,roughness:.76})
 m.userData.fixed=true;cache.set(key,m);return m
}
function glazing(){
 if(cache.has('glazing'))return cache.get('glazing')
 const t=new T.Texture(panorama);t.needsUpdate=true;t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping
 const m=new T.ShaderMaterial({
  uniforms:{skyMap:{value:t},lightFactor:{value:1}},transparent:true,depthWrite:false,
  vertexShader:`varying vec3 ray;varying vec3 norm;
  void main(){
   vec4 wp=modelMatrix*vec4(position,1.);
   ray=wp.xyz-cameraPosition;
   norm=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*wp;
  }`,
  fragmentShader:`uniform sampler2D skyMap;uniform float lightFactor;varying vec3 ray;varying vec3 norm;
  void main(){
   vec3 I=normalize(ray),N=normalize(norm),r=reflect(I,N);
   float f=pow(1.-abs(dot(I,N)),4.);
   vec2 uv=vec2(0.5+atan(r.x,r.z)*0.31831,clamp(.24+r.y,.01,.99));
   vec3 c=texture2D(skyMap,uv).rgb;
   gl_FragColor=vec4((c*.63+vec3(.026,.048,.052))*lightFactor,.54+.4*f);
   #include <colorspace_fragment>
  }`})
 m.map=t;m.userData.fixed=true;cache.set('glazing',m);return m
}
