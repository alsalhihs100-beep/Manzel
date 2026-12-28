let writing=false
async function makeScene(){
 const result=new T.Scene(),materials=new Map()
 world.updateMatrixWorld(true)
 let count=0
 for(const o of world.children){
  if(!o.visible||!o.isMesh||o.userData.backdrop||o.material.isShadowMaterial)continue
  if(!materials.has(o.material)){
   const m=o.material.clone()
   m.name='Finish_'+materials.size
   m.bumpMap=null
   m.userData={}
   if(m.emissiveIntensity>1)m.emissiveIntensity=1
   materials.set(o.material,m)
  }
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
  const mesh=new T.Mesh(g,materials.get(o.material))
  mesh.name='Part_'+String(++count).padStart(5,'0')
  result.add(mesh)
 }
 const eye=new T.PerspectiveCamera(62,16/9,.04,300)
 eye.name='ManzelView';eye.position.copy(camera.position);eye.quaternion.copy(camera.quaternion)
 result.add(eye)
 return new SceneWriter().parseAsync(result,{binary:true,maxTextureSize:2048})
}
async function sendScene(){
 if(writing)return
 writing=true
 try{
  if(mode!==walk)change(walk)
  say('تجهيز المجسّم والخامات…')
  await new Promise(r=>setTimeout(r,100))
  const bytes=new Uint8Array(await makeScene())
  if(!window.SceneFile||!SceneFile.start(bytes.length))throw Error()
  for(let i=0;i<bytes.length;i+=32768){
   if(!SceneFile.append(btoa(String.fromCharCode(...bytes.subarray(i,i+32768)))))throw Error()
   if(i%1048576===0)await new Promise(r=>setTimeout(r,1))
  }
  SceneFile.choose()
 }catch{say('تعذّر التصدير. جرّب تقليل عدد القطع.')}
 finally{writing=false}
}
