// Positive differences add to the leader's head start. The diagram is only one
// possible pair of velocities. The signed areas, not the interior values, are fixed.
export const raceLegs=[
  {a:0,b:10,delta:10,start:10,sweep:Math.PI},
  {a:10,b:25,delta:-20,start:20,sweep:Math.PI},
  {a:25,b:30,delta:3,start:0,sweep:Math.PI/2}
]
export function raceAt(t:number){
  const leg=raceLegs[t<=10?0:t<=25?1:2]
  const theta=leg.sweep*(t-leg.a)/(leg.b-leg.a)
  const factor=leg.delta/(1-Math.cos(leg.sweep))
  const integral=factor*(1-Math.cos(theta))
  const change=factor*leg.sweep/(leg.b-leg.a)*Math.sin(theta)
  const mean=2.9+.3*Math.sin(Math.PI*t/15)
  return {v1:mean+change/2,v2:mean-change/2,gap:leg.start+integral,change}
}

export function logSlice(t:number){
  const a=Math.E**2
  const x=1+t*(a-1)
  const outer=Math.log(x),inner=2*t
  return {x,a,outer,inner,tangent:1+x/a,ring:Math.PI*(outer**2-inner**2)}
}

export function splitAreas(sine:boolean,progress:number){
  const b=sine?Math.PI/2:1
  const f=sine?Math.sin:(x:number)=>x*x
  const t=b*progress,h=f(t)
  const left=sine?t*h+Math.cos(t)-1:2*t**3/3
  const right=sine?Math.cos(t)-(b-t)*h:1/3-t*t+2*t**3/3
  return {b,f,t,h,left,right,total:left+right}
}

export function capAt(r:number){
  const depth=r-r*r/2
  return {depth,edge:r*Math.sqrt(1-r*r/4),area:2*Math.PI*r*depth}
}

export function ringSlice(u:number,v:number,h:number){
  // A computable example f(z) = z. Difference quotient of F(u,v)=v(u³−1)/3.
  return {area:v*h*(u+h/2),increase:v*h*(u*u+u*h+h*h/3),rate:v*u*u}
}

export function arcSplit(k:number){
  // a=1, f(0)=1, f(1)=3, with k∈[0,1]; the chord stays fixed.
  const f=(x:number)=>1+2*x+2*k*x*(1-x)
  return {f,box:3,below:2+k/3,above:1-k/3,chord:k/3}
}

export function mixedAt(larger:boolean,theta:number){
  const size=larger?2:1
  const difference=Math.sin(theta)+(larger?-1:1)*Math.cos(theta)
  const radial=theta===Math.PI/2||larger===(theta<Math.PI/2)
  const limit=radial?size:size/difference
  return {size,limit,radial,density:(Math.cos(theta)-Math.sin(theta))**2*limit*limit/2}
}
export function shiftedAt(theta:number){
  const r=2*Math.cos(theta)
  return {r,part:Math.min(1,r),split:r>1+1e-12}
}
