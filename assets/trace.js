// Extract thick, axis-aligned wall bands. Coordinates remain in image pixels until export.
function traceWalls(data,w,h,k,mask,source){
 let blue=new Uint8Array(w*h),count=0
 for(let i=0;i<blue.length;i++){let j=i*4;if(data[j+2]>145&&data[j+2]-data[j]>63&&data[j+2]-data[j+1]>34){blue[i]=1;count++}}
 const ink=count>w*h*.019?blue:mask
 let axes=[],spans=[]
 for(let v of [0,1]){
  let A=v?h:w,B=v?w:h,score=new Int32Array(B)
  for(let y=0;y<B;y++)for(let x=0;x<A;x++)score[y]+=ink[v?x*w+y:y*w+x]
  let i=0
  while(i<B){
   if(score[i]<A*.067){i++;continue}
   let start=i
   while(i<B&&score[i]>=A*.067)i++
   if(i-start>=3&&i-start<30)axes.push({v,start,end:i,p:(i+start)/2})
  }
 }
 if(axes.length<4||axes.length>75)return
 const widths=axes.map(o=>o.end-o.start).sort((a,b)=>a-b),t=widths[Math.floor(widths.length*.25)]
 for(let {v,start,end,p} of axes){
  let runs=[],a=-1,n=v?h:w
  for(let x=0;x<=n;x++){
   let m=0
   if(x<n)for(let j=start;j<end;j++)m+=ink[v?x*w+j:j*w+x]
   if(m>=(end-start)*.44){if(a<0)a=x}
   else if(a>=0){if(x-a>t*1.29)runs.push([a,x]);a=-1}
  }
  if(!runs.length)continue
  let full=[]
  for(let [a,b] of runs){
   let last=full[full.length-1]
   if(last&&a-last[1]<t*1.8)last[1]=b
   else full.push([a,b])
  }
  for(let [a,b] of full)spans.push({v,p,a,b})
 }
 if(spans.length<4||spans.length>160)return
 let walls=[],doors=[]
 for(let s of spans){
  const {v,p,a,b}=s,seg=(a,b)=>v?[p,a,p,b]:[a,p,b,p]
  walls.push(seg(a,b))
  let next=spans.find(o=>o.v===v&&o.p===p&&o.a>b)
  if(next&&next.a-b<=t*6.8)doors.push(seg(b,next.a))
 }
 return footprint(walls,doors,t+(ink===blue?2:0),w,h,k,data,source)
}
function footprint(walls,doors,t,w,h,k,data,source){
 const dist=([x,y],[a,b,c,d])=>{
  let dx=c-a,dy=d-b,r=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(x-a-r*dx,y-b-r*dy)
 }
 // A short diagonal between two otherwise unconnected ends may be a recessed entrance.
 let ends=[]
 for(let l of walls)for(let p of [l.slice(0,2),l.slice(2)]){
  if(![...walls,...doors].some(o=>o!==l&&dist(p,o)<t*.72))ends.push(p)
 }
 const used=new Set()
 for(let a of ends){
  if(used.has(a))continue
  let b=ends.filter(q=>q!==a&&!used.has(q)).sort((p,q)=>Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1]))[0]
  if(!b)continue
  let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  if(len<t*2.4||len>t*9.6||Math.min(Math.abs(dx),Math.abs(dy))<t*.7)continue
  let at=r=>[a[0]+dx*r,a[1]+dy*r],s=Math.min(.18,t/len),p=at(s),q=at(1-s)
  walls.push([...a,...p],[...q,...b]);doors.push([...p,...q]);used.add(a);used.add(b)
 }
 // Label free-space components with all the detected door openings temporarily closed.
 const ids=new Int32Array(w*h),queue=new Int32Array(w*h)
 for(let l of [...walls,...doors]){
  let [a,b,c,d]=l
  for(let y=Math.max(1,Math.floor(Math.min(b,d)-t));y<Math.min(h-1,Math.max(b,d)+t);y++)
   for(let x=Math.max(1,Math.floor(Math.min(a,c)-t));x<Math.min(w-1,Math.max(a,c)+t);x++)
    if(a===c ? y>=b&&y<d&&Math.abs(x+.5-a)<=t*.5 : b===d ? x>=a&&x<c&&Math.abs(y+.5-b)<=t*.5 : dist([x+.5,y+.5],l)<t*.5)ids[y*w+x]=-1
 }
 let labels=0,parts=[]
 for(let i=0;i<ids.length;i++){
  if(ids[i])continue
  let tag=++labels,n=1,m=0,L=w,R=0,U=h,B=0,sx=0,sy=0
  queue[0]=i;ids[i]=tag
  while(m<n){
   let j=queue[m++],x=j%w,y=Math.floor(j/w)
   L=Math.min(x,L);R=Math.max(x,R);U=Math.min(y,U);B=Math.max(y,B);sx+=x;sy+=y
   for(let v of [j-1,j+1,j-w,j+w])if(ids[v]===0){ids[v]=tag;queue[n++]=v}
  }
  if(tag===1||n<t*t*13)continue
  let best=Infinity,mid
  for(let j=0;j<n;j+=3){
   let x=queue[j]%w,y=Math.floor(queue[j]/w),d=(x-sx/n)**2+(y-sy/n)**2
   if(d<best){mid=[x,y];best=d}
  }
  parts.push({tag,n,L,R,U,B,mid})
 }
 if(!parts.length||parts.length>80)return
 let border=new Map(),outside=i=>ids[i]===1
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  let i=y*w+x;if(outside(i))continue
  if(outside(i-w))border.set(i,i+1)
  if(outside(i+1))border.set(i+1,i+1+w)
  if(outside(i+w))border.set(i+w+1,i+w)
  if(outside(i-1))border.set(i+w,i)
 }
 const simplify=P=>{
  let d=t*.61,j=0,edge=[...P[0],...P[P.length-1]]
  for(let i=1;i<P.length-1;i++){let err=dist(P[i],edge);if(err>d){j=i;d=err}}
  return j?simplify(P.slice(0,j+1)).slice(0,-1).concat(simplify(P.slice(j))):[P[0],P[P.length-1]]
 }
 let floor=[],max=0
 while(border.size){
  let start=border.keys().next().value,i=start,loop=[]
  while(border.has(i)){loop.push([i%w,Math.floor(i/w)]);let j=border.get(i);border.delete(i);i=j}
  if(start===i&&loop.length>max){max=loop.length;floor=simplify([...loop,loop[0]]).slice(0,-1)}
 }
 if(floor.length<3||floor.length>95)return
 let X=floor.map(p=>p[0]),Y=floor.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y),W=Math.max(...X)-x,H=Math.max(...Y)-y
 if(W<90||H<90||!parts.some(p=>p.n>W*H*.04))return
 // Fit distances between wall axes instead of measuring raster thickness alone.
 const columns=[...new Set(walls.filter(l=>l[0]===l[2]).map(l=>l[0]))].sort((a,b)=>a-b)
 const rows=[...new Set(walls.filter(l=>l[1]===l[3]).map(l=>l[1]))].sort((a,b)=>a-b)
 if(columns.length<2||rows.length<2)return
 let best=Infinity,unit=t*5
 for(let j=0;j<=400;j++){
  let s=t*(4+j*.005),err=3*Math.abs(s/(5*t)-1)
  for(let list of [columns,rows])for(let v of list){
   let n=(v-list[0])*10/s
   err+=Math.min(.36,Math.abs(n-Math.round(n)))+.24*Math.abs(n-2*Math.round(n/2))
  }
  if(err<best){unit=s;best=err}
 }
 const edgeX=columns[0]-unit*.1,edgeY=rows[0]-unit*.1
 if(Math.abs(edgeX-x)<t*.45)x=edgeX
 if(Math.abs(edgeY-y)<t*.45)y=edgeY
 const dimension=(axes,p,span)=>{
  let length=(axes.at(-1)-p)/unit+.1
  return Math.round((Math.abs(length-span/unit)<.12?length:span/unit)*10)/10
 }
 let width=dimension(columns,x,W),depth=dimension(rows,y,H)
 let convert=s=>s.map((v,i)=>Math.round(100*(v-(i%2?y:x))/unit)/100)
 function align(v){
  let nearest=Math.round(v*10)/10
  return Math.abs(nearest-v)<.032?+nearest.toFixed(2):v
 }
 function segment(l){
  let s=convert(l)
  if(l[0]===l[2])s[0]=s[2]=align(s[0])
  if(l[1]===l[3])s[1]=s[3]=align(s[1])
  return s
 }
 // Rectangular rooms are measured between inner faces, excluding the door threshold.
 function areaOf(p){
  let a=p.n/(unit*unit),rw=(p.R-p.L+1)/unit,rd=(p.B-p.U+1)/unit
  if(a/(rw*rd)>.972){
   let edges=convert([p.L,p.U,p.R+1,p.B+1]).map(align)
   return (edges[2]-edges[0])*(edges[3]-edges[1])
  }
  return a
 }
 let external=l=>{
  let [a,b,c,d]=l,dx=c-a,dy=d-b,len=Math.hypot(dx,dy)
  for(let sign of [-1,1]){
   let X=Math.round((a+c)/2+sign*dy*t/len),Y=Math.round((b+d)/2-sign*dx*t/len)
   if(outside(Y*w+X))return sign
  }
  return 0
 }
 let facades=walls.map(external),entrances=doors.map(external),windows=[],stairs=[]
 parts.sort((a,b)=>b.n-a.n)
 for(let p of parts){
  // Look for regular repeated narrow grey tread lines inside a bounded space.
  let ticks=[]
  for(let u=p.L+2;u<p.R-2;u++){
   let n=0
   for(let v=p.U+2;v<p.B-2;v++){
    let j=4*(v*w+u)
    if(data[j]<229&&Math.abs(data[j]-data[j+2])<22)n++
   }
   if(n>(p.B-p.U)*.62&&(!ticks.length||u-ticks.at(-1)>3))ticks.push(u)
  }
  if(ticks.length>=6){
   let step=(ticks.at(-1)-ticks[0])/(ticks.length-1)
   if(step>t*.75&&step<t*2.4&&ticks.slice(1).every((v,i)=>Math.abs(v-ticks[i]-step)<3)){
    stairs.push({box:convert([p.L,p.U,ticks.at(-1),p.B]),count:ticks.length})
    p.stair=true;p.mid=[(ticks.at(-1)+p.R)/2,(p.U+p.B)/2]
   }
  }
 }
 annotate(parts,ids,w,h,source)
 for(let p of parts){
  let area=p.n/unit**2
  if(area>25&&p===parts[0]&&!p.label)p.label='صالة محتملة'
  if(area<7&&['مجلس','غرفة نوم','نوم رئيسية','صالة','مطبخ'].includes(p.label))p.label=null
  if(area>10&&['مغسلة','ممر','حمام','غرفة غسيل'].includes(p.label))p.label=null
 }
 const rooms=parts.map((p,i)=>[p.stair?'الدرج':(p.label||'مساحة '+(i+1))+' · '+areaOf(p).toFixed(1)+' م²',...convert(p.mid)])
 // Windows are suggested only on exterior runs that face a room.
 walls.forEach(([a,b,c,d],i)=>{
  let side=facades[i];if(!side)return
  let dx=c-a,dy=d-b,L=Math.hypot(dx,dy),groups=new Map()
  for(let j=0;j<L;j++){
   let X=Math.round(a+dx*j/L-side*dy*t/L),Y=Math.round(b+dy*j/L+side*dx*t/L),tag=ids[Y*w+X]
   if(tag>1){let run=groups.get(tag)||[j,j];run[1]=j;groups.set(tag,run)}
  }
  for(let [tag,[l,r]] of groups){
   let part=parts.find(p=>p.tag===tag),len=(r-l)/unit
   if(!part||part.stair||len<1.35)continue
   let small=part.n/unit**2<6
   windows.push({i,pos:(l+r)/(2*L),type:small?0:len>5?3:1,w:small?.7:Math.min(2.9,len*.51),h:small?.62:len>5?2.28:1.6,sill:small?1.6:.8,c:'#353839'})
  }
 })
 return {w:width,d:depth,thick:.2,bounds:[x/k,y/k,unit/k],walls:walls.map(segment),doors:doors.map(segment),rooms,floor:floor.map(p=>convert(p).map(align)),windows,entrances,facades,stairs}
}
