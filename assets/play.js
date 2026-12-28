paths.push("M12 17L16 5H28L32 17ZM22 17V30M14 30H30","M3 12H41V17H3ZM7 17V29M37 17V29M18 9H26","M12 3H32V31H12ZM12 21H32M22 3V21M19 10V15M25 10V15")
const themes=[
 {name:'نجدي',accent:'#963f2a',cloth:'#d2ad7e',wood:'#73402d'},
 {name:'دافئ',accent:'#607457',cloth:'#f3dec3',wood:'#a46b41'},
 {name:'عصري',accent:'#315169',cloth:'#b3b5b3',wood:'#423b37'}]
let draft=null,speed=9,cinema=false
function beginPreview(name,initial=0){
 draft={name,yaw,tilt,base:JSON.stringify(state),style:0}
 showStyle(initial)
}
function showStyle(n){
 compareStyle.textContent="قبل";compareStyle.dataset.before=""
 delete draft.after;state=JSON.parse(draft.base)
 const ok=furnishHere(draft.name,n,true)
 if(ok!==true){say(ok);finishPreview(false);return}
 const hero=[...state.items].reverse().find(o=>o.autoRoom===draft.name&&[0,1,7,9,11,13,15,19,25,29,30].includes(o.t))
 if(hero&&Math.hypot(hero.x-px,hero.z-pz)>.5){yaw=Math.atan2(hero.x-px,pz-hero.z);tilt=-.19;draw()}
 draft.style=n
 cycleStyle.textContent='↻  '+themes[n].name
 choices.hidden=false;document.body.classList.add('previewing')
}
function finishPreview(commit){
 if(draft?.after){state=draft.after;delete draft.after}
 if(!draft)return
 const next=state
 if(!commit){yaw=draft.yaw;tilt=draft.tilt}
 state=JSON.parse(draft.base);draft=null
 choices.hidden=true;document.body.classList.remove('previewing')
 if(commit)save(()=>state=next)
 else build(true)
}
cycleStyle.onclick=()=>showStyle((draft.style+1)%themes.length)
cancelStyle.onclick=()=>finishPreview(false)
acceptStyle.onclick=()=>finishPreview(true)
function glow(){
 const m=surface('#ffedbc');m.emissive.set(state.light===0?'#f9fcff':'#ffd798');m.emissiveIntensity=1.4;return m
}
function roomLighting(h){
 const list=state.ceiling||[]
 const metal=surface('#9e7950'),lit=state.dark?surface('#c3b598'):glow()
 for(const p of list){
  let x=p.x*scale,z=p.z*scale
  const disc=(y,w,t,m)=>{let o=mesh(tube,m,x,y,z);o.scale.set(w,t,w);o.castShadow=false}
  disc(h-.024,.21,.046,metal);disc(h-.051,.162,.018,lit)
  if(p.pendant&&h>=2.65){
   const drop=Math.min(.83,h-2.18)
   disc(h-drop/2,.018,drop,metal)
   if(p.style===2){
    for(let j of [0,.15]){
     const ring=mesh(new T.TorusGeometry(.32-j,.018,8,48),lit,x,h-drop+j,z)
     ring.rotation.x=Math.PI/2;ring.castShadow=false
    }
   }else{
    disc(h-drop+.115,.52,.21,lit)
    for(const j of [0,.21])disc(h-drop+j,.54,.024,metal)
    if(!p.style)for(let j=0;j<10;j++)box(x+.234*Math.cos(j*.628),h-drop+.1,z+.234*Math.sin(j*.628),.022,.22,.022,metal)
   }
  }
 }
 if(state.dark)return
 const sources=list.map(p=>({...p,y:h-(p.pendant?.85:.17)})).concat(state.show?state.items.filter(o=>o.t===12).map(o=>({...o,y:1.47*o.size*scale})):[])
 const dist=o=>Math.hypot(o.x-px,o.z-pz)
 for(const p of sources.sort((a,b)=>dist(a)-dist(b)).slice(0,3)){
  const lamp=new T.PointLight(p.style===2?0xfff4e2:0xffd09a,p.pendant?6:3,5)
  lamp.position.set(p.x*scale,p.y,p.z*scale);lamp.userData.roomLight=true;world.add(lamp)
 }
}
function drawMap(){
 const g=radar.getContext('2d'),s=165/Math.max(plan.w,plan.d)
 g.clearRect(0,0,196,196);g.save();g.translate(98,98);g.scale(s,s);g.translate(-plan.w/2,-plan.d/2)
 g.strokeStyle='#fff4d7';g.lineWidth=3/s;g.beginPath()
 for(const [x,z,u,v] of allWalls()){g.moveTo(x,z);g.lineTo(u,v)}g.stroke()
 g.translate(px,pz);g.rotate(yaw);g.scale(1/s,1/s);g.fillStyle='#82ffda'
 g.beginPath();g.moveTo(0,-16);g.lineTo(10,10);g.lineTo(0,6);g.lineTo(-10,10);g.fill();g.restore()
}
mapToggle.onclick=()=>{cinema=!cinema;document.body.classList.toggle('immersive',cinema)}
pace.onclick=()=>{speed=speed===9?16:9;pace.classList.toggle('fast',speed===16)}
power.onclick=()=>save(()=>state.dark=!state.dark)


compareStyle.onclick=()=>{
 if(!draft)return
 if(draft.after){state=draft.after;delete draft.after;compareStyle.textContent='قبل'}
 else{draft.after=state;state=JSON.parse(draft.base);compareStyle.textContent='بعد'}
 build(true)
}
