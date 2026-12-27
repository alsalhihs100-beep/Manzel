let lastTap=null,tapStart=0
function pairedTap(e,h){
 const now=performance.now(),prior=lastTap
 lastTap=null
 if(now-tapStart>380)return false
 const target=h.part!=null?'item'+h.part:h.w?'wall'+h.w.object.userData.wall:'floor'
 const next={target,x:e.clientX,y:e.clientY,now,mode,key,tabN,add,selected}
 if(prior&&prior.mode===mode&&key===prior.key&&prior.tabN===tabN&&prior.add===add&&prior.selected===selected&&target===prior.target&&now-prior.now<360&&Math.hypot(prior.x-next.x,prior.y-next.y)<30)return true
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
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.13
}
qualityMode.onchange=()=>{
 fine=qualityMode.value==='fine'
 try{localStorage.setItem('renderPreset',qualityMode.value)}catch{}
 renderPreset();build(true)
}
renderPreset()
function softenWall(ctx){
 const shade=ctx.createLinearGradient(0,0,256,0)
 for(const [t,a] of [[0,.14],[.034,.06],[.16,0],[.84,0],[.966,.06],[1,.14]])shade.addColorStop(t,'rgba(51,35,25,'+a+')')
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
 light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 light.shadow.camera.near=.08;light.shadow.normalBias=.012;light.shadow.bias=-.00025
 world.add(light,light.target)
}
function refreshLights(){
 if(mode!==walk||!state.show||!state.ceiling?.length)return
 const active=world.children.filter(l=>l.userData.roomLight)
 const sources=state.ceiling.map(p=>({...p,y:state.h-(p.pendant?.85:.17)})).concat(state.items.filter(o=>o.t===12).map(o=>({...o,y:1.47*o.size*scale})))
 const dist=o=>Math.hypot(o.x-px,o.z-pz)
 sources.sort((a,b)=>dist(a)-dist(b))
 active.forEach((l,i)=>{
  const p=sources[i];if(!p)return
  l.position.set(p.x*scale,p.y,p.z*scale);l.color.set(p.style===2?0xfff4e2:0xffd09a);l.intensity=p.pendant?6:3
 })
 const spot=world.children.find(l=>l.isSpotLight)
 const p=sources.find(l=>l.pendant)
 if(spot&&p&&(spot.position.x!==p.x*scale||spot.position.z!==p.z*scale)){
  spot.position.x=spot.target.position.x=p.x*scale;spot.position.z=spot.target.position.z=p.z*scale
  renderer.shadowMap.needsUpdate=true
 }
}
