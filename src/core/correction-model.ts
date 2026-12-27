export type Correction={
  id:string,stamp:string,type:string,prompt:string,lines:string[],at:number,
  hint:string,why:string,fix:string
}
export type Trail={stamp:string,days:{day:string,line:number}[]}
export const correctionUrl=(id?:string)=>'/study/corrections'+(id?'?topic='+id:'')
