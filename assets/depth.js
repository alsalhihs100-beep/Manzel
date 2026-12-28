// Contact shading from the actual surfaces in the current view.
let contactPass
function contactShadows(){
 if(!fine||mode!==walk||!renderer.isWebGLRenderer)return
 if(!contactPass){
  const target=new T.WebGLRenderTarget(2,2)
  target.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  const depth=new T.MeshNormalMaterial({side:T.DoubleSide})
  const planeScene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const shader=new T.ShaderMaterial({
   uniforms:{normalMapView:{value:target.texture},depthMap:{value:target.depthTexture},inverseP:{value:new T.Matrix4()},focal:{value:new T.Vector2()}},
   depthTest:false,depthWrite:false,transparent:false,toneMapped:false,
   vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    uniform highp sampler2D depthMap;
    uniform highp sampler2D normalMapView;
    uniform mat4 inverseP;
    uniform vec2 focal;
    varying vec2 coord;
    vec3 pointAt(vec2 uv){
     vec4 p=inverseP*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
     return p.xyz/p.w;
    }
    void main(){
     vec3 p=pointAt(coord);
     vec3 n=normalize(texture2D(normalMapView,coord).rgb*2.-1.);
     if(p.z< -18.)discard;
     float a=fract(dot(floor(gl_FragCoord.xy),vec2(.754878,.56984)))*6.283185;
     vec2 dir=vec2(cos(a),sin(a));
     float blocked=0.;
     for(int i=0;i<20;i++){
      float r=(float(i)+.6)/20.;
      vec2 uv=coord+dir*focal*(.008+.48*r*r)/max(.4,-p.z);
      dir=mat2(-.7374,.67549,-.67549,-.7374)*dir;
      vec3 d=pointAt(uv)-p;
      float len=length(d);
      blocked+=max(0.,(dot(n,d)-.006)/max(len,.001)-.085)*(1.-smoothstep(.02,.56,len));
     }
     float vignette=dot(coord-.5,coord-.5)*.045;
     gl_FragColor=vec4(.012,.012,.012,min(.43,blocked*.061)+vignette);
    }`
  })
  planeScene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  const mask=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
  const finishScene=new T.Scene()
  const finish=new T.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{mask:{value:mask.texture},delta:{value:new T.Vector2()}},
   vertexShader:shader.vertexShader,
   fragmentShader:`
    uniform sampler2D mask;
    uniform vec2 delta;
    varying vec2 coord;
    void main(){
     float ao=texture2D(mask,coord).a*4.;
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
       ao+=texture2D(mask,coord+vec2(float(i),float(j))*delta).a;
     gl_FragColor=vec4(.012,.012,.012,ao/13.);
    }`
  })
  finishScene.add(new T.Mesh(new T.PlaneGeometry(2,2),finish))
  contactPass={target,depth,shader,planeScene,lens,mask,finishScene,finish}
 }
 const {target,depth,shader,planeScene,lens,mask,finishScene,finish}=contactPass
 const ratio=Math.min(1,1152/Math.max(view.width,view.height))
 target.setSize(Math.max(2,Math.round(view.width*ratio)),Math.max(2,Math.round(view.height*ratio)))
 const clear=renderer.autoClear,hidden=[]
 try{
  for(const o of world.children)if(o.visible&&o.isMesh&&(o.material.transparent||o.userData.backdrop||o.material.isShadowMaterial)){o.visible=false;hidden.push(o)}
  scene.overrideMaterial=depth;renderer.setRenderTarget(target);renderer.render(scene,camera)
  scene.overrideMaterial=null;renderer.setRenderTarget(null)
  renderer.autoClear=false
  shader.uniforms.inverseP.value.copy(camera.projectionMatrixInverse)
  const m=camera.projectionMatrix.elements
  shader.uniforms.focal.value.set(m[0]*.5,m[5]*.5)
  mask.setSize(target.width,target.height)
  renderer.setRenderTarget(mask);renderer.render(planeScene,lens)
  finish.uniforms.delta.value.set(1.5/target.width,1.5/target.height)
  renderer.setRenderTarget(null);renderer.render(finishScene,lens)
 }finally{
  for(const o of hidden)o.visible=true
  renderer.setRenderTarget(null);scene.overrideMaterial=null;renderer.autoClear=clear
 }
}
function textile(color){
 const id='weave'+color
 if(cache.has(id))return cache.get(id)
 const mat=surface(color,2).clone()
 if(mat.map){
  mat.map=mat.map.clone();mat.map.repeat.set(9,6);mat.map.needsUpdate=true
  mat.bumpMap=mat.map;mat.bumpScale=.00035
 }
 mat.roughness=.96;cache.set(id,mat);return mat
}
