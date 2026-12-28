// Nominal bounding boxes in metres, including handles and bedside tables.
const sizes=[[2.48,1,1.05],[2.9,2.2,1.2],[1.22,.8,.56],[2.94,2,.05],[2.04,.67,2.3],[.86,.86,1.8],[.94,1,1.05],[2.86,.71,2.38],[2.2,.42,1.8],[1.52,.72,1.2],[1.16,.71,2.08],[.5,.8,1],[.56,.56,1.77],[1.38,.95,.92],[.92,.86,1.9]]
function programFor(name){
 const n=name.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'')
 for(const [re,list] of [
 [/نوم|اطفال|ماستر|سرير|bed/i,[1,4,9,5]],
 [/دوره مياه|حمام|مغاسل|bath/i,[11,10]],
 [/مطبخ|kitchen/i,[7,14,10,5]],
 [/طعام|سفره|مقلط|dining/i,[13,6,6,6,6,5]],
 [/مكتب|دراسه|office/i,[9,6,4,5]],
 [/مجلس|ديوان|استقبال|ضيوف|رجال|حريم/,[0,0,2,6,6,5]],
 [/صاله|معيش|جلوس|عائل|living|لاونج|صالون/i,[0,8,2,6,5]]
 ])if(re.test(n))return list
}
function furnishHere(name,style=0,preview=false){
 let types=programFor(name)
 if(!types)return 'جرّب اسمًا مثل الصالة أو المجلس أو غرفة النوم'
 const scheme=themes[style]
 if([0,1,9,13,15,19,29,30,25].includes(types[0]))types.push(12)
 if(types[0]===0&&style===0)types.push(6)
 const step=Math.max(.085,Math.max(plan.w,plan.d)*scale/460),k=scale/step
 const W=Math.ceil(plan.w*k)+2,H=Math.ceil(plan.d*k)+2,N=W*H
 const grid=new Uint8Array(N),prev=new Int32Array(N),queue=new Int32Array(N)
 const index=(x,z)=>Math.floor(x*k)+1+(Math.floor(z*k)+1)*W
 const X=i=>(i%W-.5)/k,Z=i=>(Math.floor(i/W)-.5)/k
 function rect(x,z,w,d,v){
  const l=Math.max(1,Math.floor(x*k-w/step)+1),r=Math.min(W-2,Math.floor(x*k+w/step)+1)
  for(let j=Math.max(1,Math.floor(z*k-d/step)+1);j<=Math.min(H-2,Math.floor(z*k+d/step)+1);j++)grid.fill(v,j*W+l,j*W+r+1)
 }
 for(let i=0;i<N;i++)if(i%W&&i%W<W-1&&i>=W&&i<N-W&&inside(X(i),Z(i)))grid[i]=1
 const radius=(plan.thick||.2)*scale/2
 function line([x,z,u,v],pad){
  const count=Math.ceil(Math.hypot(x-u,z-v)*k*2)||1
  for(let j=0;j<=count;j++)rect(x+(u-x)*j/count,z+(v-z)*j/count,pad,pad,0)
 }
 for(const s of allWalls().concat(plan.doors))line(s,radius)
 const start=index(px,pz)
 if(grid[start]!==1)return 'تقدّم خطوة داخل الغرفة'
 let total=1;queue[0]=start;grid[start]=2;prev[start]=-1
 for(let j=0;j<total;j++){
  const i=queue[j]
  for(const a of [i+1,i-1,i+W,i-W])if(grid[a]===1){grid[a]=2;queue[total++]=a;prev[a]=i}
 }
 const cells=queue.subarray(0,total),inRoom=o=>grid[index(o.x,o.z)]===2
 types=tailored(types,style,total*step*step)
 const keep=state.items.filter(o=>!o.autoRoom||!inRoom(o))
 const centerX=cells.reduce((s,i)=>s+X(i),0)/total,centerZ=cells.reduce((s,i)=>s+Z(i),0)/total
 const roomMask=grid.slice()
 const ceiling=(state.ceiling||[]).filter(o=>!inRoom(o))
 const candidates=[]
 for(const i of cells){
  if(i%W%3||Math.floor(i/W)%3)continue
  let clear=true
  const span=Math.ceil(.39/step)
  for(let y=-span;y<=span&&clear;y++)for(let x=-span;x<=span;x++)if(roomMask[i+x+y*W]!==2){clear=false;break}
  if(clear)candidates.push({x:X(i),z:Z(i),style})
 }
 candidates.sort((a,b)=>Math.hypot(a.x-centerX,a.z-centerZ)-Math.hypot(b.x-centerX,b.z-centerZ))
 const lamps=[]
 for(const p of candidates){
  if(lamps.every(q=>Math.hypot(q.x-p.x,q.z-p.z)*scale>1.72)){
   p.pendant=!lamps.length&&state.h>=2.65&&![7,11].includes(types[0]);lamps.push(p)
   if(lamps.length>=Math.min(9,Math.ceil(total*step*step/4)))break
  }
 }
 // Keep door swings and a route from the viewer to each adjacent doorway clear.
 for(const door of plan.doors){
  let [x,z,u,v]=door,nearest=-1,best=radius+.36
  for(let i of cells){
   let dist=Math.hypot(X(i)-(x+u)/2,Z(i)-(z+v)/2)*scale
   if(dist<best){best=dist;nearest=i}
  }
  for(let i=nearest;i>=0;i=prev[i])rect(X(i),Z(i),.36,.36,0)
  line(door,Math.min(1.15,Math.max(.8,Math.hypot(x-u,z-v)*scale)))
 }
 rect(px,pz,.42,.42,0)
 for(const s of plan.stairs||[]){let [x,z,u,v]=s.box;rect((x+u)/2,(z+v)/2,Math.abs(x-u)*scale/2+.3,Math.abs(z-v)*scale/2+.3,0)}
 for(const o of keep){
  if(o.t===3)continue
  const [a,b]=sizes[o.t],c=Math.abs(Math.cos(o.r*Math.PI/180)),s=Math.abs(Math.sin(o.r*Math.PI/180))
  rect(o.x,o.z,(a*c+b*s)*o.size*scale/2+.1,(a*s+b*c)*o.size*scale/2+.1,0)
 }
 const rugMask=grid.slice()
 const placed=[],sum=new Int32Array(N)
 for(let t of types){
  const [A,B,height]=sizes[t]
  for(let y=1;y<H;y++){
   let row=0
   for(let i=y*W+1;i<(y+1)*W;i++){row+=grid[i]===2?0:1;sum[i]=sum[i-W]+row}
  }
  function free(i,w,d){
   if(i%W<=w||i%W+w>=W-1||i<(d+1)*W||i>=(H-d-1)*W)return false
   const a=i+d*W,b=i-(d+1)*W
   return sum[a+w]-sum[a-w-1]-sum[b+w]+sum[b-w-1]===0
  }
  let best=-Infinity,pick
  for(const size of [1,.9,.8]){
   if(height*size+.08>state.h)continue
   for(let r=0;r<4;r++){
    const dx=[0,1,0,-1][r],dz=[1,0,-1,0][r],f=dx+dz*W
    const w=Math.ceil((r%2?B:A)*size/step/2),d=Math.ceil((r%2?A:B)*size/step/2)
    for(const i of cells){
     if(!free(i,w,d))continue
     const front=i+f*((dx?w:d)+Math.ceil(.26/step))
     if(t!==5&&t!==2&&!free(front,2,2))continue
     const x=X(i),z=Z(i),a=(centerX-x)*scale,b=(centerZ-z)*scale
     let score=(r===style?0.85:0)+2*size+(a*dx+b*dz)*.35
     const rear=i-f*((dx?w:d)+2)
     if(![2,21,23,25,26].includes(t)&&grid[rear]!==2)score+=2
     const first=placed[0]
     if(first){
      const u=(first.x-x)*scale,v=(first.z-z)*scale
      if([2,8,6,16,21,23,37].includes(t)){
       const goal=[8,37].includes(t)?3:[2,21,23].includes(t)?1.38:1.55
       score-=Math.abs(Math.hypot(u,v)-goal)*1.8
       score+=(dx*u+dz*v)*.6
       if([8,2,21,23,37].includes(t)){const ang=first.r*Math.PI/180;score-=(Math.sin(ang)*u+Math.cos(ang)*v)*.9}
      }
     }
     if((t===2||t===13)&&!first)score-=Math.hypot(a,b)
     if([5,12,38].includes(t))score+=Math.hypot(a,b)
     if(score>best){best=score;pick={x,z,r:r*90,size,w,d}}
    }
   }
   if(pick)break
  }
  if(!pick){if(!placed.length)return 'المساحة المتاحة لا تكفي مع إبقاء الممرات مفتوحة';continue}
  const {x,z,r,size,w,d}=pick
  placed.push({...item(t,x,z,r,[4,7,9,13,24,26,27,28,31,33,34,35,36,37].includes(t)?scheme.wood:t===6?scheme.accent:scheme.cloth,size/scale),autoRoom:name,style})
  rect(x,z,w*step+.14,d*step+.14,0)
 }
 const anchor=placed.find(o=>[2,21,23].includes(o.t))||placed[0]
 if([0,1,9,13,15,19,29,30,25].includes(types[0])){
  for(const size of [1,.84,.67,.52]){
   const a=(anchor.r%180?1:1.48)*size,b=(anchor.r%180?1.48:1)*size
   let found=null,best=Infinity
   for(const i of cells){
    const x=X(i),z=Z(i),dist=Math.hypot(x-anchor.x,z-anchor.z)*scale
    if(dist>=best||dist>1.4)continue
    let ok=true
    const l=Math.ceil(a/step),h=Math.ceil(b/step)
    for(let j=-h;j<=h&&ok;j++)for(let q=-l;q<=l;q++)if(rugMask[i+j*W+q]!==2){ok=false;break}
    if(ok){best=dist;found={...item(3,x,z,anchor.r,scheme.accent,size/scale),autoRoom:name,style}}
   }
   if(found){placed.push(found);break}
  }
 }
 selected=add=-1
 const apply=()=>{state.items=keep.concat(placed);state.ceiling=ceiling.concat(lamps);state.show=true;state.dark=false}
 if(preview){apply();build(true);return true}
 save(apply)
 return 'تم تأثيث '+name
}
roomForm.onsubmit=e=>{
 e.preventDefault()
 const name=roomLabel.value.trim()
 if(!name)return
 roomPrompt.close()
 beginPreview(name)
}
