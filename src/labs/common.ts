export const tex=String.raw
export const PI=Math.PI
export const format=(v:number,digits=8)=>{
  if(v===0||Object.is(v,-0))return '0'
  if(!Number.isFinite(v))return '无法计算'
  return Math.abs(v)<1e-5||Math.abs(v)>=1e10?v.toExponential(Math.max(1,digits-2)).replace(/\.?0+e/,'e'):String(+v.toPrecision(digits))
}
export const percent=(p:number)=>format(p*100,6)+'%'
export const near=(v:number,scale=1)=>Math.abs(v)<=1e-10*scale
export type Outputs=[label:string,value:number|string,color?:string][]
export type Findings={values:Outputs,why:string,table?:{head:string[],rows:(number|string)[][]},note?:string}
export function ensure(ok:boolean,message:string):asserts ok{if(!ok)throw Error(message)}
export const list=(n:number)=>Array.from({length:n},(_,i)=>i)
export function arc(a:number,b:number,n:number){return list(n+1).map(i=>a+(b-a)*i/n)}
