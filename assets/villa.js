const groundGeo=new T.PlaneGeometry(300,300),groundMat=new T.ShadowMaterial({opacity:.19})
groundGeo.userData.fixed=true
Object.assign(samplePlan,{
 w:11,d:8,floor:[[0,0],[11,0],[11,8],[0,8]],
 walls:[[0,.1,11,.1],[.1,0,.1,8],[10.9,0,10.9,8],[0,7.9,4.8,7.9],[6.2,7.9,11,7.9],[6,0,6,2.6],[6,3.6,6,4.35],[6.1,4.25,11,4.25]],
 facades:[1,-1,1,-1,-1,0,0,0],doors:[[4.8,7.9,6.2,7.9],[6,2.6,6,3.6]],entrances:[-1,0],
 rooms:[['الصالة',3.5,6.6],['غرفة النوم',8.2,3.7],['المطبخ',7,4.9]],
 windows:[3,4,1,2,0].map((i,k)=>({i,pos:[.46,.56,.45,.27,.28][k],w:[3.35,3.1,3.3,2.2,2][k],type:3,sill:.15,h:2.42,c:'#302c26'}))
})
function garden(w,d,h){
 const stone=surface('#bdb0a1',3),wooden=surface('#815237',0),asphalt=surface('#514f50'),grass=surface('#69704a')
 box(w/2,-.62,d/2,190,.14,190,asphalt)
 box(w/2,-.405,d/2,w+7,.22,d+8,stone)
 for(const x of [-2.4,w+2.4]){
  box(x,-.265,d/2,1.4,.08,d+7,grass)
  for(const z of [0,d+1]){
   const stem=mesh(tube,wooden,x,1.65,z);stem.scale.set(.27,3.9,.27)
   for(let i=0;i<21;i++){
    let a=i*2.4,r=1.05+.18*Math.cos(i),leaf=mesh(ball,surface(['#49552b','#77833e','#627141'][i%3]),x+Math.cos(a)*r,3.68+.32*Math.cos(i),z+Math.sin(a)*r)
    leaf.scale.set(2.65,.13,.48);leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=.33*Math.cos(i)
   }
  }
 }
 if(exterior&&state.light!==0){
  for(const [i,seg] of plan.doors.entries()){
   if(!plan.entrances?.[i])continue
   let [x,z,u,v]=seg,L=Math.hypot(u-x,v-z)||1,k=plan.entrances[i]/L
   let lamp=new T.PointLight(0xffbe77,9,5)
   lamp.position.set((x+u)*scale/2+(v-z)*k,2.24,(z+v)*scale/2-(u-x)*k)
   world.add(lamp);break
  }
 }
}
front.onclick=()=>change(model,true)
daylight.onchange=()=>save(()=>state.light=+daylight.value)
fabric.onclick=()=>{
 if(!panel.hidden)closePanel.onclick()
 samples.hidden=!samples.hidden
 if(samples.hidden)return
 samples.innerHTML='<b>خامة الأرضية</b><button onclick="samples.hidden=true">×</button><div>'+fNames.map((n,i)=>'<button onclick="save(()=>state.f='+i+');samples.hidden=true"><i style="background-color:#'+floorColors[i].toString(16)+';background-position:'+([100,0,100,100,0,100][i])+'% '+([100,0,100,0,0,100][i])+'%"></i>'+n+'</button>').join('')+'</div>'
 if(exterior)changeToInside()
}
function changeToInside(){change(model);samples.hidden=false}
