// Normalize red annotations by their room, then classify a small vocabulary offline.
function predictLabel(points){
 if(points.length<20)return
 let x0=Infinity,y0=Infinity,x1=0,y1=0
 for(let [x,y] of points){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 let w=x1-x0+1,h=y1-y0+1
 if(w/h<2||w/h>17||h<5)return
 const [names,a,b,c,d]=arabicNet
 let v=new Float32Array(321),sum=0
 for(let [x,y,s] of points){v[Math.floor((y-y0)*8/h)*40+Math.floor((x-x0)*40/w)]+=s;sum+=s}
 for(let i=0;i<320;i++)v[i]*=320/sum
 v[320]=w/h
 const layer=(X,A,B)=>A.map((r,i)=>r.reduce((s,k,j)=>s+k*X[j],B[i]))
 let Y=layer(layer(v,a,b).map(x=>Math.max(x,0)),c,d),top=Math.max(...Y)
 return [names[Y.indexOf(top)],1/Y.reduce((s,y)=>s+Math.exp(y-top),0)]
}
function annotate(parts,ids,w,h,data){
 if(!data)return
 const {width:W,height:H,data:p}=data,sets=new Map(parts.map(o=>[o.tag,[]]))
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let j=4*(y*W+x),s=p[j]-Math.max(p[j+1],p[j+2])
  if(s>22)sets.get(ids[Math.floor(y*h/H)*w+Math.floor(x*w/W)])?.push([x,y,s])
 }
 for(let part of parts){
  let votes=new Map(),set=sets.get(part.tag)
  for(let cut of [22,31,43,56,68,81]){
   let prediction=predictLabel(set.filter(p=>p[2]>cut));if(!prediction)continue
   let [name,confidence]=prediction;votes.set(name,(votes.get(name)||0)+confidence)
  }
  let [name,score]=[...votes].sort((a,b)=>b[1]-a[1])[0]||[]
  if(score>3.9&&name!=='أخرى')part.label=name
 }
}
