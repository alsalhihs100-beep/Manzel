// Trace the current geometry, not a cached illustration. All input stays in memory.
function captureInterior(W){
 camera.updateMatrixWorld();world.updateMatrixWorld(true)
 let H=Math.round(W*9/16),textures=[],materials=[],ids=new Map(),meshes=[],lights=[]
 for(let obj of world.children){
  if(obj.userData.roomLight)lights.push(obj.getWorldPosition(new T.Vector3()).toArray());if(obj.userData.backdrop||!obj.visible||!obj.isMesh||obj.material.isShadowMaterial||obj.material.transparent)continue
  let m=obj.material;if(!m.color)continue
  if(!ids.has(m)){
   let tex=-1
   if(m.map?.image?.getContext){
    let img=m.map.image,ctx=img.getContext('2d')
    tex=textures.length;textures.push({w:img.width,h:img.height,raw:ctx.getImageData(0,0,img.width,img.height).data})
   }
   ids.set(m,materials.length)
   materials.push({tex,rgb:m.color.toArray(),em:m.emissive?.r*m.emissiveIntensity||0,rough:m.roughness,ground:!!obj.userData.floor,ceiling:obj===roof,trim:m.userData.finish})
  }
  let g=obj.geometry,p=g.attributes.position,uv=g.attributes.uv,vs=[],v=new T.Vector3()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
   vs.push(v.x,v.y,v.z,uv?.getX(i)||0,uv?.getY(i)||0)
  }
  if(obj.userData.spot&&!state.dark)lights.push(obj.getWorldPosition(new T.Vector3()).toArray())
  meshes.push({id:ids.get(m),verts:new Float32Array(vs),idx:g.index?.array})
 }
 let pos=camera.position.toArray(),orientation=camera.matrixWorld.elements.slice()
 lights.sort((a,b)=>Math.hypot(a[0]-pos[0],a[2]-pos[2])-Math.hypot(b[0]-pos[0],b[2]-pos[2]))
 let outdoor;if(skins.naturalWidth){let c=document.createElement("canvas");c.width=c.height=512;let g=c.getContext("2d");g.drawImage(skins,0,skins.naturalHeight/2,skins.naturalWidth/2,skins.naturalHeight/2,0,0,512,512);outdoor=g.getImageData(0,0,512,512).data}
 return {W,H,lens:.93/zoom,outdoor,pos,orientation,lights:lights.slice(0,10),meshes,materials,textures,brightness:state.dark?1:(state.brightness??1),day:state.dark?2:state.light}
}
function traceInterior(sceneData,progressive,cancelled){
 const {W,H,pos,orientation:M,meshes,lights,materials,textures,day}=sceneData
 let tris=[],boxes=[]
 
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=a=>{let s=1/(Math.sqrt(dot(a,a))||1);return [a[0]*s,a[1]*s,a[2]*s]}
 const step=(a,d,t)=>[a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t]
 for(let {id,verts,idx} of meshes){
  let n=idx?idx.length:verts.length/5
  if(!materials[id].ceiling&&!materials[id].ground&&materials[id].em<.15){
   let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let j=0;j<verts.length;j+=5)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],verts[j+k]);hi[k]=Math.max(hi[k],verts[j+k])}
   if(hi[1]-lo[1]>.08&&(hi[2]-lo[2]>.08||hi[0]-lo[0]>.08))boxes.push({lo,hi})
  }
  function point(j){let i=5*(idx?idx[j]:j);return [verts[i],verts[i+1],verts[i+2],verts[i+3],verts[i+4]]}
  for(let j=0;j<n;j+=3){
   let a=point(j),b=point(j+1),c=point(j+2),e=sub(b,a),f=sub(c,a),normal=norm(cross(e,f))
   if(!dot(normal,normal))continue
   let mid=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3)
   tris.push({a,e,f,normal,id,mid,uv:[b[3]-a[3],c[3]-a[3],b[4]-a[4],c[4]-a[4]]})
  }
 }
 function tree(start,end){
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],axis=0
  for(let j=start;j<end;j++){
   let {a,e,f}=tris[j]
   for(let k=0;k<3;k++){
    lo[k]=Math.min(lo[k],a[k],a[k]+e[k],a[k]+f[k]);hi[k]=Math.max(hi[k],a[k],a[k]+e[k],a[k]+f[k])
   }
  }
  let scores=[0,0,0],mid=tris[start].mid
  for(let j=start+1;j<end;j++)for(let k=0;k<3;k++)scores[k]+=Math.abs(tris[j].mid[k]-mid[k])
  for(let k=1;k<3;k++)if(scores[k]>scores[axis])axis=k
  let node={lo,hi,start,end,left:null,right:null,axis}
  if(end-start>6){
   let sorted=tris.slice(start,end).sort((a,b)=>a.mid[axis]-b.mid[axis])
   for(let j=0;j<sorted.length;j++)tris[start+j]=sorted[j]
   let m=(start+end)>>1;node.left=tree(start,m);node.right=tree(m,end)
  }
  return node
 }
 let batches=[[],[],[],[]],stack=[]
 for(let tri of tris){
  let len=Math.max(...tri.e.map(Math.abs),...tri.f.map(Math.abs))
  batches[len>5?0:len>2?1:len>.38?2:3].push(tri)
 }
 tris=[]
 let roots=[]
 for(let b of batches)if(b.length){let i=tris.length;tris=tris.concat(b);roots.push(tree(i,tris.length))}
 
 function occlude(o,d,limit){
  let rx=1/(d[0]||1e-10),ry=1/(d[1]||1e-10),rz=1/(d[2]||1e-10)
  for(let j=0;j<boxes.length;j++){
   let {lo,hi}=boxes[j],a=(lo[0]-o[0])*rx,b=(hi[0]-o[0])*rx
   let near=Math.max(.001,Math.min(a,b)),far=Math.min(limit,Math.max(a,b))
   if(near>=far)continue
   a=(lo[2]-o[2])*rz;b=(hi[2]-o[2])*rz
   near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
   if(near>=far)continue
   a=(lo[1]-o[1])*ry;b=(hi[1]-o[1])*ry
   near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
   if(near<far&&near>.001)limit=near
  }
  return limit
 }
 function ray(o,d,limit,any=false){
  if(any)return occlude(o,d,limit)<limit
  let r=[1/(d[0]||1e-12),1/(d[1]||1e-12),1/(d[2]||1e-12)],size=1,hit=null,U=0,V=0
  size=roots.length;for(let j=0;j<size;j++)stack[j]=roots[j]
  loop:while(size){
   let node=stack[--size],near=.0006,far=limit
   for(let j=0;j<3;j++){
    let x=(node.lo[j]-o[j])*r[j],y=(node.hi[j]-o[j])*r[j]
    near=Math.max(near,Math.min(x,y));far=Math.min(far,Math.max(x,y))
    if(near>far+1e-7)continue loop
   }
   if(node.left){
    if(d[node.axis]>0){stack[size++]=node.right;stack[size++]=node.left}
    else{stack[size++]=node.left;stack[size++]=node.right}
    continue
   }
   for(let i=node.start;i<node.end;i++){
    let t=tris[i],{a,e,f}=t,px=d[1]*f[2]-d[2]*f[1],py=d[2]*f[0]-d[0]*f[2],pz=d[0]*f[1]-d[1]*f[0],det=e[0]*px+e[1]*py+e[2]*pz
    if(Math.abs(det)<1e-10)continue
    let x=o[0]-a[0],y=o[1]-a[1],z=o[2]-a[2],u=(x*px+y*py+z*pz)/det
    if(u<0||u>1)continue
    let qx=y*e[2]-z*e[1],qy=z*e[0]-x*e[2],qz=x*e[1]-y*e[0],v=(d[0]*qx+d[1]*qy+d[2]*qz)/det
    if(v<0||u+v>1)continue
    let dist=(f[0]*qx+f[1]*qy+f[2]*qz)/det
    if(dist<.0006||dist>=limit)continue
    if(any)return true
    limit=dist;hit=t;U=u;V=v
   }
  }
  return hit?{hit,t:limit,U,V}:null
 }
 let pixel=0,occlusion=new Float32Array(W*H),ids=new Int32Array(W*H),depth=new Float32Array(W*H);let seed=1729
 function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let sunDir=norm(day===1?[.85,.47,-.25]:[-.48,.68,.56]),sky=day===2?.04:day===1?.64:1
 function shade(o,d,level){
  let r=ray(o,d,100)
  if(!r){
   let skyPic=sceneData.outdoor
   if(!skyPic)return [1.85*sky,2.1*sky,2.35*sky]
   let k=4*((Math.floor(470*Math.atan2(d[0],d[2]))&511)+512*Math.max(0,Math.min(511,Math.floor(187-590*d[1]))))
   return [0,1,2].map(j=>sky*(.21+(skyPic[k+j]/100)**2*1.7))
  }
  let {hit,t,U,V}=r,m=materials[hit.id],normal=hit.normal,n=dot(normal,d)>0?[-normal[0],-normal[1],-normal[2]]:normal
  let rgb=m.rgb.slice(),Q=hit.uv
  if(m.tex!==-1){
   let tex=textures[m.tex],u=hit.a[3]+U*Q[0]+V*Q[1],v=hit.a[4]+U*Q[2]+V*Q[3]
   let ix=Math.max(0,Math.min(tex.w-1,Math.floor(u*tex.w))),iy=Math.max(0,Math.min(tex.h-1,Math.floor((1-v)*tex.h)))
   let k=4*(ix+iy*tex.w)
   for(let j=0;j<3;j++)rgb[j]*=(tex.raw[k+j]/255)**2.2
  }
  if(m.em>.15)return [5.5,4.3,2.65]
  let p=step(step(o,d,t),n,.001),ao=1
  if(!level){
   let z=2*rng()-1,angle=rng()*6.283185,s=Math.sqrt(1-z*z)
   let a=occlude(p,norm([n[0]+s*Math.cos(angle),n[1]+z,n[2]+s*Math.sin(angle)]),1.1)
   ids[pixel]=hit.id+1;depth[pixel]=t
   occlusion[pixel]=1-a/1.1
  }
  let ambient=(.55+.45*sceneData.brightness)*(.19+.25*sky+(day===0?.35:0))*(m.ceiling?1.42:1)*ao
  let R=ambient,G=ambient*(day===0?1:.96),B=ambient*(day===0?1.012:.92)
  let cosine=dot(n,sunDir)
  if(cosine>0&&sky>.1&&!ray(p,sunDir,38)){R+=1.75*cosine;G+=1.52*cosine;B+=1.16*cosine}
  let spots=0
  for(let l of lights){
   let L=sub(l,p);L[1]-=.065;let ds=dot(L,L)
   if(ds>32||ds<.001)continue
   let inv=1/Math.sqrt(ds),a=dot(n,L)*inv
   if(a<=0||L[1]<0)continue
   let c=L[1]*inv,f=sceneData.brightness*3.9*a*(.22+.78*c*c)/(ds+.28)
   if(f<.011)continue
   if(ray(p,[L[0]*inv,L[1]*inv,L[2]*inv],1/inv-.04,true))continue
   R+=f;G+=f*(day===0?.99:.825);B+=f*(day===0?.975:.62)
   if(++spots===3)break
  }
  if(Math.abs(n[1])<.01&&lights.length){
   let height=lights[0][1]-p[1],wash=Math.exp(-Math.max(0,height)*3.5)
   R+=.52*wash;G+=(day===0?.51:.36)*wash;B+=(day===0?.5:.15)*wash
  }
  rgb[0]*=R;rgb[1]*=G;rgb[2]*=B
  if(level===0&&(m.ground||m.trim!==undefined&&m.rough<.4)){
   let nd=-dot(n,d),q=step(d,n,2*nd),blur=.004+m.rough*m.rough*.12
   for(let j=0;j<3;j++)q[j]+=blur*(rng()-.5)
   if(dot(q,n)>0){
    let mirror=shade(p,norm(q),1),f=(.063+.65*(1-nd)**4)*(1-.93*m.rough)
    for(let j=0;j<3;j++)rgb[j]=rgb[j]*(1-f)+mirror[j]*f
   }
  }
  return rgb
 }
 const data=new Uint8ClampedArray(W*H*4),acc=new Float32Array(W*H*3)
 let y=0,sample=0,total=sceneData.spp||1
 function chunk(){
  if(cancelled())return
  let y0=y,until=Date.now()+35
  do{
   for(let x=0;x<W;x++){
    let i=y*W+x,xx=(2*(x+(total===4?((sample%2)+rng())*.5:rng()))/W-1)*sceneData.lens,yy=(1-2*(y+(total===4?((sample>>1)+rng())*.5:rng()))/H)*sceneData.lens*H/W
    let dir=norm([xx*M[0]+yy*M[4]-M[8],xx*M[1]+yy*M[5]-M[9],xx*M[2]+yy*M[6]-M[10]])
    pixel=i;let color=shade(pos,dir,0)
    for(let j=0;j<3;j++){
     let v=(acc[i*3+j]+=color[j])/(sample+1)*(1.36-.12*(xx*xx+yy*yy))
     data[i*4+j]=255*Math.pow(v/(.86+v*.79),.455)
    }
    data[i*4+3]=255
   }
   y++
  }while(y<H&&Date.now()<until)
  progressive(data,y0,y,.97*(sample+y/H)/total)
  if(y===H){sample++;y=0}
  if(sample<total)setTimeout(chunk,0)
  else {
   for(let i=0;i<W*H;i++){
    let sum=0,count=0
    for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
     let k=i+u*W+v
     if(ids[k]===ids[i]&&Math.abs(depth[k]-depth[i])<.17){
      let weight=1/(5+u*u+v*v)
      sum+=weight*occlusion[k];count+=weight
     }
    }
    let factor=1-.32*sum/(count||1)
    for(let j=0;j<3;j++)data[i*4+j]*=factor
   }
   progressive(data,0,H,1)
  }
 }
 chunk()
}
let renderTask=null
function stopRender(){
 if(renderTask){renderTask.cancelled=true;renderTask.worker?.terminate();renderTask=null}
}
imageDialog.onclose=stopRender
beauty.onclick=()=>renderView(640)
highRes.onclick=()=>renderView(1920)
function renderView(w){
 stopRender()
 let task=renderTask={cancelled:false}
 if(!imageDialog.open)imageDialog.showModal();highRes.hidden=w===1920;progress.textContent='تجهيز الإضاءة والخامات…'
 let h=w*9/16;still.width=w;still.height=h
 let ctx=still.getContext('2d')
 function receive(data,y0,y,p){
  if(task.cancelled)return
  ctx.putImageData(new ImageData(data,w,y-y0),0,y0)
  progress.textContent=p>=1?'اكتملت المعاينة من موقعك داخل البيت':'تحسين الظلال والانعكاسات · '+Math.floor(p*100)+'٪'
  if(p>=1)stopRender()
 }
 setTimeout(()=>{
  if(task.cancelled)return
  try{
   let job=captureInterior(w);job.spp=w>640?4:1
   function local(){traceInterior(job,(pixels,a,b,p)=>receive(pixels.slice(4*w*a,4*w*b),a,b,p),()=>task.cancelled)}
   try{
    let src=traceInterior.toString()+';onmessage=e=>traceInterior(e.data,(pixels,a,b,p)=>{let data=pixels.slice(4*e.data.W*a,4*e.data.W*b);postMessage({data,a,b,p},[data.buffer])},()=>false)'
    let url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
    let worker=task.worker=new Worker(url);URL.revokeObjectURL(url)
    worker.onmessage=({data:{data,a,b,p}})=>receive(data,a,b,p)
    worker.onerror=()=>{worker.terminate();if(!task.cancelled)local()}
    worker.postMessage(job)
   }catch{local()}
  }catch{progress.textContent='تعذّر تجهيز اللقطة. جرّب وضعًا أبسط.'}
 },60)
}
