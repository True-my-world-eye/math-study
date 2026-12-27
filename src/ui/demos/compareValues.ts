/** Exact values for the interactive checks. Angles are in radians. */
export type LensWeight='unit'|'linear'|'square'|'angular'
export function lensRay(R:number,a:number,weight:LensWeight){
  const c=Math.cos(a),s=Math.sin(a)
  const onX=2*R*c,onY=2*R*s
  const limit=Math.min(onX,onY)
  const multiplier=weight==='linear'?c:weight==='square'?(c-s)**2:weight==='angular'?(c*s)**3:1
  const power=weight==='linear'?3:weight==='square'?4:2
  const strip=multiplier*limit**power/power
  // The x-integral is the area times the centroid's abscissa, R/2.
  const full=weight==='linear'?(Math.PI/4-.5)*R**3:weight==='square'?(3*Math.PI/4-7/3)*R**4:
    weight==='angular'?5/96*R**2:(Math.PI/2-1)*R**2
  const first=weight==='linear'?R**3/6:full/2
  return {onX,onY,limit,strip,first,second:full-first,full}
}

export type Slice='sine'|'other-sine'|'parabola'
export function crossbar(mode:Slice,y:number):[number,number][]{
  if(mode==='parabola'){
    const x=Math.sqrt(Math.max(0,4-y))
    return [[-2,-x],[x,2]]
  }
  return mode==='sine'?[[Math.PI/6,Math.asin(y)]]:[[Math.PI-Math.asin(y),Math.PI]]
}

export const decay=Math.exp(-Math.PI)
export const firstLobe=(1+decay)/2
export function damped(n:number,signed:boolean){
  const full=firstLobe/(1-(signed?-decay:decay))
  const rest=full*(signed?-decay:decay)**n
  return {full,partial:full-rest,rest,last:firstLobe*(signed?-decay:decay)**(n-1)}
}
export function planeIntersections(c:number):[number,number][]{
  return c===0?[[0,0]]:[[0,0],[c,0],[0,c]]
}

/** Normalised 2009 example preserves the original signs, jumps and extrema.
 * The paper only specifies a graph, not a formula for the curve. */
export function stepped(t:number){
  if(t<0)return 1
  if(t<=1)return t*t-1
  if(t<=2)return 2*(1-(2-t)**2)
  return 0
}
export function semis(t:number){
  const x=Math.abs(t)
  return (x<2?Math.sqrt(Math.max(0,1-(x-1)**2)):-Math.sqrt(Math.max(0,.25-(x-2.5)**2)))*Math.sign(t)
}
const arcArea=(r:number,h:number)=>.5*(h*Math.sqrt(Math.max(0,r*r-h*h))+r*r*Math.asin(h/r))+Math.PI*r*r/4
export function accumulated(round:boolean,t:number){
  if(round){
    const x=Math.abs(t)
    return x<=2?arcArea(1,x-1):Math.PI/2-arcArea(.5,x-2.5)
  }
  if(t<0)return t
  if(t<=1)return t**3/3-t
  if(t<=2)return -2/3+2*(t-1)+(2/3)*((2-t)**3-1)
  return 2/3
}
