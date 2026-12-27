let cloudId=0,stoneId=0,sourceKey
cloudRead.onclick=async()=>{
 if(!window.ManzelOnline||!url)return
 sourceKey=key;resultNote.textContent=""
 try{
  await sheet.decode()
  const c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(sheet.naturalWidth,sheet.naturalHeight))
  c.width=sheet.naturalWidth*s;c.height=sheet.naturalHeight*s
  const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(sheet,0,0,c.width,c.height)
  ManzelOnline.inspect(c.toDataURL('image/jpeg',.9),++cloudId)
 }catch{resultNote.textContent='تعذّر تجهيز الصورة'}
}
function planReady(text,id){
 if(id!==cloudId||key!==sourceKey)return
 if(text==='quota'){resultNote.textContent='بلغت حد Gemini. يمكنك متابعة العمل على الجهاز.';return}
 if(text==='key'){resultNote.textContent='تحقق من مفتاح Gemini وصلاحيات المشروع.';return}
 try{
  const data=JSON.parse(text),w=Number(data.width),d=Number(data.depth)
  cloudRooms=(Array.isArray(data.rooms)?data.rooms:[]).filter(r=>typeof r?.name==='string'&&r.x>=0&&r.x<=1&&r.y>=0&&r.y<=1).slice(0,60)
  roomKey=key
  resultNote.textContent=String(data.note||'').slice(0,500)+'\n'+cloudRooms.map(r=>r.name.slice(0,28)).join('، ')
  if(w>=3&&w<=100&&d>0&&Math.abs(d/w-plan.d/plan.w)<.08){
   widthM.value=w.toFixed(2);resultNote.textContent+=' · راجع العرض المقترح قبل التطبيق'
  }else resultNote.textContent+=' · راجع القياس يدويًا'
 }catch{resultNote.textContent='فشل التحليل. تحقق من الاتصال ومفتاح API والرصيد.'}
}
stoneLoad.onclick=()=>{
 if(!window.ManzelOnline)return
 stoneLoad.disabled=true;stoneLoad.textContent='جارٍ التحميل…';ManzelOnline.stone(++stoneId)
}
function stoneReady(data,id){
 if(id!==stoneId)return
 stoneLoad.disabled=false;stoneLoad.textContent='حجر Poly Haven'
 const image=new Image()
 image.onerror=()=>resultNote.textContent='تعذّر تحميل الحجر، بقيت الخامة السابقة'
 image.onload=()=>{
  const tex=new T.Texture(image);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.needsUpdate=true
  for(const [k,m] of cache)if(k.startsWith('stone')){m.map?.dispose();m.dispose();cache.delete(k)}
  window.onlineStone=tex;options.close();change(model,true)
 }
 image.src='data:image/jpeg;base64,'+data
}
let cloudRooms=[],roomKey
function suggestName(){
 if(key!==roomKey||!plan.bounds)return ''
 const [x,y,s]=plan.bounds
 let best=Infinity,name=''
 for(const r of cloudRooms){
  const dist=Math.hypot((r.x*sheet.naturalWidth-x)/s-px,(r.y*sheet.naturalHeight-y)/s-pz)*scale
  if(dist<best&&dist<4){name=r.name.slice(0,36);best=dist}
 }
 return name
}
