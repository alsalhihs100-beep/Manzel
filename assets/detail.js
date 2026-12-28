let lastTap=null,tapStart=0
function pairedTap(e,h){
 const now=performance.now(),prior=lastTap
 lastTap=null
 if(now-tapStart>380)return false
 const target=h.target||(h.part!=null?'item'+h.part:h.w?'wall'+h.w.object.userData.wall:'floor')
 const next={target,x:e.clientX,y:e.clientY,now,mode,key,tabN,add,selected}
 if(prior&&prior.mode===mode&&key===prior.key&&prior.tabN===tabN&&prior.add===add&&prior.selected===selected&&target===prior.target&&now-prior.now<415&&Math.hypot(prior.x-next.x,prior.y-next.y)<34)return true
 lastTap=next;return false
}
let fine=true
try{fine=localStorage.getItem('renderPreset')!=='fast'}catch{}
function renderPreset(){
 qualityMode.value=fine?'fine':'fast'
 if(!renderer.isWebGLRenderer)return
 const budget=fine?3500000:1350000
 const ratio=Math.min(fine?3:1.65,devicePixelRatio*(fine?1.15:1),Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)))
 renderer.setPixelRatio(ratio)
 renderer.toneMapping=T.NeutralToneMapping??T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
}
qualityMode.onchange=()=>{
 fine=qualityMode.value==='fine'
 try{localStorage.setItem('renderPreset',qualityMode.value)}catch{}
 renderPreset();build(true)
}
renderPreset()
function softenWall(ctx){
 const shade=ctx.createLinearGradient(0,0,256,0)
 for(const [t,a] of [[0,.22],[.018,.11],[.12,0],[.88,0],[.982,.11],[1,.22]])shade.addColorStop(t,'rgba(35,35,35,'+a+')')
 ctx.fillStyle=shade;ctx.fillRect(0,0,256,256)
}
function indoorShadows(h){
 if(!fine||!renderer.isWebGLRenderer||state.dark||mode!==walk||!state.show)return
 const lights=(state.ceiling||[]).filter(l=>l.pendant)
 if(!lights.length)return
 const dist=p=>Math.hypot(px-p.x,pz-p.z)
 const p=lights.sort((a,b)=>dist(a)-dist(b))[0]
 const light=new T.SpotLight(0xffe4c0,8,8,1.05,.65,2)
 light.position.set(p.x*scale,Math.max(1.96,h-.98),p.z*scale)
 light.target.position.set(p.x*scale,0,p.z*scale)
 light.userData.pendant=true;light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 light.shadow.camera.near=.08;light.shadow.normalBias=.012;light.shadow.bias=-.00025
 world.add(light,light.target)
}
function refreshLights(){
 const keyLight=world.children.find(o=>o.userData.keyLight)
 if(keyLight){
  const dist=r=>Math.hypot(px-r[1],pz-r[2]);const room=plan.rooms.reduce((a,b)=>dist(a)<dist(b)?a:b)
  const x=room[1]*scale,z=room[2]*scale
  if(keyLight.target.position.x!==x||keyLight.target.position.z!==z){keyLight.position.set(x+.9,state.h-.21,z-.6);keyLight.target.position.set(x,.1,z);renderer.shadowMap.needsUpdate=true}
 }
 if(mode!==walk||!state.show||!state.ceiling?.length)return
 const active=world.children.filter(l=>l.userData.roomLight)
 const sources=state.ceiling.map(p=>({...p,y:state.h-(p.pendant?.85:.17)})).concat(state.items.filter(o=>o.t===12).map(o=>({...o,y:1.47*o.size*scale})))
 const dist=o=>Math.hypot(o.x-px,o.z-pz)
 sources.sort((a,b)=>dist(a)-dist(b))
 active.forEach((l,i)=>{
  const p=sources[i];if(!p)return
  l.position.set(p.x*scale,p.y,p.z*scale);l.color.set(state.light===0&&!state.dark?0xffffff:p.style===2?0xfff4e2:0xffd09a);l.intensity=p.pendant?6:3
 })
 const spot=world.children.find(l=>l.isSpotLight&&l.userData.pendant)
 const p=sources.find(l=>l.pendant)
 if(spot&&p&&(spot.position.x!==p.x*scale||spot.position.z!==p.z*scale)){
  spot.position.x=spot.target.position.x=p.x*scale;spot.position.z=spot.target.position.z=p.z*scale
  renderer.shadowMap.needsUpdate=true
 }
}

// Aim through an unobstructed doorway, without moving the plan's room marker.
function roomBearing(x,z){
 let score=-1,best=-.45
 for(let [a,b,c,d] of plan.doors){
  const u=(a+c)/2-x,v=(b+d)/2-z,r=Math.hypot(u,v)
  if(r<.6)continue
  const hidden=allWalls().some(([i,j,k,l])=>{
   const dx=k-i,dz=l-j,det=u*dz-v*dx
   if(Math.abs(det)<1e-6)return false
   const t=((i-x)*dz-(j-z)*dx)/det,q=((i-x)*v-(j-z)*u)/det
   return t>0&&t<.99&&q>=0&&q<=1
  })
  if(hidden)continue
  let value=Math.min(4,r)*Math.min(1.3,Math.hypot(a-c,b-d))+.25*Math.abs(u*v)/r
  if(value>score){score=value;best=Math.atan2(u,-v)+.09}
 }
 return best
}

// A reduced resolution reflected view for polished tiles, calculated in linear light.
let mirrorTarget,mirrorFloor
const mirrored=new T.PerspectiveCamera(),toMirror=new T.Matrix4()
function linkFloor(slab){
 mirrorFloor=null
 if(!renderer.isWebGLRenderer||!fine||mode!==walk||!state.gloss||state.f===13)return
 mirrorFloor=slab
 if(!mirrorTarget)mirrorTarget=new T.WebGLRenderTarget(320,480,{depthBuffer:true})
 slab.material.onBeforeCompile=shader=>{
  shader.uniforms.uGlass={value:mirrorTarget.texture}
  shader.uniforms.uReflect={value:toMirror}
  shader.vertexShader='uniform mat4 uReflect; varying vec4 reflectedPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n reflectedPos = uReflect * modelMatrix * vec4(transformed,1.0);')
  shader.fragmentShader='uniform sampler2D uGlass; varying vec4 reflectedPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 samplePos=reflectedPos.xy/reflectedPos.w*.5+.5;
   if(reflectedPos.w>0. && all(greaterThan(samplePos,vec2(0.))) && all(lessThan(samplePos,vec2(1.)))){
    float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    vec3 reflectedLight=texture2D(uGlass,samplePos).rgb;
    outgoingLight=mix(outgoingLight,reflectedLight,0.105+0.48*f);
   }
   #include <opaque_fragment>`)
 }
}
function reflectTiles(){
 if(!mirrorFloor||mode!==walk)return
 const ratio=camera.aspect
 mirrorTarget.setSize(Math.max(1,Math.round(576*Math.min(1,ratio))),Math.max(1,Math.round(576*Math.min(1,1/ratio))))
 mirrored.copy(camera);mirrored.position.y*=-1
 mirrored.rotation.set(-tilt,-yaw,0,'YXZ')
 mirrored.updateMatrixWorld()
 toMirror.multiplyMatrices(mirrored.projectionMatrix,mirrored.matrixWorldInverse)
 const dest=renderer.getRenderTarget()
 mirrorFloor.visible=false
 try{renderer.setRenderTarget(mirrorTarget);renderer.render(scene,mirrored)}
 finally{renderer.setRenderTarget(dest);mirrorFloor.visible=true}
}
