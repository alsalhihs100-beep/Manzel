const customMeshes=new Map()
const searchTerms=['modern sofa','double bed','coffee table','rug','wardrobe','indoor plant','armchair','kitchen cabinet','TV console','desk','sink','toilet','floor lamp','dining table','fridge']
types.forEach((name,i)=>category.add(new Option(name,i)))
findModel.onclick=()=>ManzelOnline.openSource(1,searchTerms[+category.value])
getModel.onclick=()=>glbFile.click()
function importedPiece(o,id){
 const asset=customMeshes.get(o.t)
 if(!asset||!renderer.isWebGLRenderer)return false
 const r=o.r*Math.PI/180
 for(const source of asset){
  const obj=source.clone()
  obj.position.set(o.x*scale,0,o.z*scale)
  obj.rotation.y=r;obj.scale.setScalar(o.size*scale)
  obj.userData={item:id,imported:true}
  world.add(obj)
 }
 return true
}
function disposeModel(a){
 const materials=new Set()
 for(const m of a||[]){m.geometry.dispose();materials.add(m.material)}
 for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}
}
async function parseFurniture(bytes,type){
 if(bytes.byteLength>16*1024*1024)throw Error()
 const viewData=new DataView(bytes)
 if(viewData.getUint32(0,true)!==0x46546c67||viewData.getUint32(4,true)!==2)throw Error()
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,viewData.getUint32(12,true))))
 if(meta.buffers?.length!==1||meta.buffers[0].uri||meta.images?.some(i=>i.uri)||meta.images?.length>12||meta.nodes?.length>350||meta.accessors?.some(a=>a.count>450000)||meta.skins?.length)throw Error()
 const manager=new T.LoadingManager()
 manager.setURLModifier(u=>{if(!u.startsWith('blob:'))throw Error();return u})
 const model=await new T.GLTFLoader(manager).parseAsync(bytes,'')
 model.scene.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model.scene),center=bounds.getCenter(new T.Vector3()),dim=bounds.getSize(new T.Vector3())
 const [w,d,h]=sizes[type],s=Math.min(w/dim.x,h/dim.y,d/dim.z)
 if(!Number.isFinite(s)||s<=0)throw Error()
 const result=[]
 let count=0
 model.scene.traverse(m=>{
  if(!m.isMesh)return
  count+=(m.geometry.index||m.geometry.attributes.position).count
  if(count>450000||result.length>=120||Array.isArray(m.material))throw Error()
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  g.translate(-center.x,-bounds.min.y,-center.z);g.scale(s,s,s)
  if(!g.attributes.position.array.every(Number.isFinite))throw Error()
  const piece=new T.Mesh(g,m.material);piece.castShadow=piece.receiveShadow=true;result.push(piece)
 })
 if(!result.length)throw Error()
 return result
}
const shelf=new Promise(resolve=>{
 try{
  const req=indexedDB.open('manzel-furniture',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>resolve(null)
 }catch{resolve(null)}
})
async function writeModel(type,bytes){
 const db=await shelf
 if(!db)return false
 return new Promise(resolve=>{
  const tx=db.transaction('files','readwrite'),s=tx.objectStore('files')
  tx.oncomplete=()=>resolve(true);tx.onabort=()=>resolve(false)
  if(bytes)s.put(bytes,type);else s.delete(type)
 })
}
const changed=new Set()
shelf.then(db=>{
 if(!db)return
 const req=db.transaction('files').objectStore('files').openCursor()
 req.onsuccess=()=>{
  const c=req.result
  if(!c)return
  const type=c.key
  parseFurniture(c.value,type).then(a=>{
   if(changed.has(type))return disposeModel(a)
   customMeshes.set(type,a);if(plan&&state?.show&&!exterior)build(true)
  }).catch(()=>{})
  c.continue()
 }
})
glbFile.onchange=async()=>{
 const file=glbFile.files[0],t=+category.value
 glbFile.value=''
 if(!file)return
 resultNote.textContent='جارٍ فحص المجسّم…'
 try{
  if(file.size>16777216||!renderer.isWebGLRenderer)throw Error()
  const bytes=await file.arrayBuffer(),parts=await parseFurniture(bytes,t)
  changed.add(t);disposeModel(customMeshes.get(t));customMeshes.set(t,parts)
  const saved=await writeModel(t,bytes)
  resultNote.textContent=types[t]+(saved?' · تم الحفظ':' · متاح للجلسة الحالية')+'، أضف القطعة من التجوّل'
  build(true)
 }catch{resultNote.textContent='جرّب ملف GLB ثابتًا غير مضغوط، بخامات مدمجة وحجم أقل من 16 ميغابايت.'}
}
removeModel.onclick=async()=>{
 const t=+category.value
 changed.add(t);disposeModel(customMeshes.get(t));customMeshes.delete(t)
 const ok=await writeModel(t,null)
 resultNote.textContent=ok?'تمت استعادة الشكل الأصلي':'تمت الاستعادة لهذه الجلسة'
 build(true)
}
