// Rounded shells with continuous analytical normals across all six seams.
function padded(radius,bulge){
 const g=new T.BoxGeometry(1,1,1,10,10,10),{position:p,normal:n}=g.attributes
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i)
  const core=v.clone().clampScalar(radius-.5,.5-radius)
  const dir=v.sub(core).normalize()
  const q=core.clone().addScaledVector(dir,radius)
  const f=Math.max(0,1-core.lengthSq()/((.5-radius)**2*2))
  q.addScaledVector(dir,bulge*f)
  dir.addScaledVector(core,bulge*8).normalize()
  p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,dir.x,dir.y,dir.z)
 }
 g.userData.fixed=true;return g
}
const cloud=padded(.30,.034),pill=padded(.39,.012),softEdge=padded(.14,.008)
const pedestal=new T.CylinderGeometry(.39,.5,1,64,1)
for(let j=0;j<pedestal.attributes.position.count;j++){
 const p=pedestal.attributes.position,x=p.getX(j),z=p.getZ(j),k=1+.032*Math.cos(32*Math.atan2(z,x))
 p.setXYZ(j,x*k,p.getY(j),z*k)
}
pedestal.computeVertexNormals();pedestal.userData.fixed=true
function drape(x,y,z,width,height,angle,warm){
 const g=new T.PlaneGeometry(width,height,52,6),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)/width+.5,v=p.getY(i)/height+.5
  p.setXYZ(i,p.getX(i)*(1-.12*v),p.getY(i),(.042-.012*v)*Math.sin(38*u+.42*v)+.007*Math.cos(77*u))
 }
 g.computeVertexNormals()
 const cloth=textile(warm?'#deceb7':'#ffffff');cloth.side=T.DoubleSide
 let curtain=mesh(g,cloth,x,y,z);curtain.rotation.y=angle
}
let reflection
function daylightReflections(){
 if(!renderer.isWebGLRenderer||!panorama.naturalWidth)return
 if(reflection&&reflection.userData.garden!==(state.rural===false)){reflection.dispose();reflection=null}
 if(!reflection){
  const c=document.createElement('canvas');c.width=768;c.height=384
  const g=c.getContext('2d')
  g.fillStyle='#b0c2d2';g.fillRect(0,0,768,384)
  g.drawImage(panorama,0,0,panorama.width,panorama.height*(state.rural===false?1:.3),0,0,768,231)
  g.fillStyle='#ae9781';g.fillRect(0,231,768,153)
  reflection=new T.CanvasTexture(c);reflection.colorSpace=T.SRGBColorSpace
  reflection.userData.garden=state.rural===false;reflection.mapping=T.EquirectangularReflectionMapping
 }
 scene.environment=reflection
}
