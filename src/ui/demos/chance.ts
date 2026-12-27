import {normalCDF,poisson} from '../../labs/stat'

export const estimator=(n:number,c:number)=>{
  const bias=c*n/(n+1)-1
  const variance=c*c*n/((n+1)**2*(n+2))
  return {bias,variance,risk:bias**2+variance,unbiased:(n+1)/n,best:(n+2)/(n+1)}
}
export function geometricMix(m:number,n:number){
  const tail=(k:number)=>(2**-k+3**-k)/2
  const base=tail(n),after=tail(m+n)/tail(m),posterior=2**-m/(2*tail(m))
  return {base,after,posterior}
}
export function factory(p:number,q:number){
  const s=(p+q)/2
  const varIn=p*(1-p)+q*(1-q)
  const varBetween=(p-q)**2
  return {same:varIn+varBetween,different:2*s*(1-s),varIn,varBetween}
}

const chooseColor=(i:number)=>i===0?0:i<3?1:2
export type Pair={a:number,b:number,i:number,j:number}
export function ballPairs(replace:boolean,condition:boolean){
  const all:Pair[]=[]
  for(let a=0;a<6;a++)for(let b=0;b<6;b++){
    if(a===b&&!replace)continue
    const hits=[chooseColor(a),chooseColor(b)]
    if(condition&&hits.includes(2))continue
    all.push({a,b,i:hits.filter(x=>x===0).length,j:hits.filter(x=>x===1).length})
  }
  return all
}
export const switchBox=(replacement:boolean)=>{
  const first=[10/50,18/30]
  const posterior=first.map(p=>p/(first[0]+first[1]))
  const follow=replacement?first:[9/49,17/29]
  const weighted=follow.map((p,i)=>p*posterior[i])
  return {posterior,first,follow,weighted,total:weighted[0]+weighted[1]}
}

export function piece(u:number){
  const small=Math.min(u,2-u)
  return {small,large:2-small,ratio:(2-small)/small}
}

export const waitTime=(m:number,even=false)=>{
  const schedule=even?[5,25,45,65]:[5,25,55,65]
  return schedule.find(t=>t>=m)!-m
}
export function testErrors(x:number){
  return {alpha:normalCDF((10-x)*2),beta:normalCDF((x-11.5)*2)}
}
export function uniformCut(x:number,horizontal:boolean){
  const length=horizontal?2-x/2:Math.min(2,4-2*x)
  return {length,marginal:length/3,conditional:1/length}
}
export function deduct(d:number){
  const p=1e4/(100+d)**2
  return {p,expected:1e4/(100+d),lambda:8*p,prob:(k:number)=>poisson(8*p,k)}
}
