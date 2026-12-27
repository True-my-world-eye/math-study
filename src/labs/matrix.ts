import {ensure,list,tex as r} from './common'

function divisor(a:bigint,b:bigint):bigint{
  while(b!==0n){const t=b;b=a%b;a=t}
  return a<0n?-a:a
}
export class Rat {
  readonly p:bigint
  readonly q:bigint
  constructor(a:bigint,b:bigint=1n){
    ensure(b!==0n,'分母不能为零。')
    const d=divisor(a,b)*(b<0n?-1n:1n)
    this.p=a/d;this.q=b/d
  }
  get zero(){return this.p===0n}
  get one(){return this.p===this.q}
  get negative(){return this.p<0n}
  neg(){return new Rat(-this.p,this.q)}
  plus(b:Rat){return new Rat(this.p*b.q+b.p*this.q,this.q*b.q)}
  minus(b:Rat){return this.plus(b.neg())}
  mul(b:Rat){return new Rat(this.p*b.p,this.q*b.q)}
  reciprocal(){return new Rat(this.q,this.p)}
  text(){return String(this.p)+(this.q===1n?'':'/'+this.q)}
  tex(){return this.q===1n?String(this.p):(this.negative?'-':'')+r`\frac{`+(this.negative?-this.p:this.p)+'}{'+this.q+'}'}
}
const one=new Rat(1n),zero=new Rat(0n)
export function rational(raw:string){
  const s=raw.trim().normalize('NFKC').replace(/[−–﹣]/g,'-').replace(/[÷⁄]/g,'/')
  ensure(s.length>0&&s.length<=23,'请填入整数、小数或分数。')
  const parts=s.split('/')
  ensure(parts.length<=2,'分数请用一个斜线分开。')
  const decimal=(t:string)=>{
    t=t.trim()
    ensure(/^[+-]?(?:\d{1,9}(?:\.\d{0,8})?|\.\d{1,8})$/.test(t),'整数部分至多 9 位，小数部分至多 8 位。')
    return new Rat(BigInt(t.replace('.','')),10n**BigInt(t.split('.')[1]?.length??0))
  }
  return parts.length===1?decimal(s):decimal(parts[0]).mul(decimal(parts[1]).reciprocal())
}
export type Matrix=Rat[][]
export const transpose=(m:Matrix)=>m[0].map((_,k)=>m.map(row=>row[k]))
export const identity=(n:number)=>list(n).map(i=>list(n).map(j=>i===j?one:zero))
export function asMatrix(m:string[][],label='A'):Matrix{
  ensure(m.length>=1&&m.length<=5&&m[0].length>=1&&m[0].length<=5&&m.every(row=>row.length===m[0].length),'请检查矩阵行列数是否一致。')
  return m.map((row,i)=>row.map((s,j)=>{
    try{return rational(s)}catch(e){throw Error(label+' 的第 '+(i+1)+' 行第 '+(j+1)+' 列有误。'+(e instanceof Error?e.message:''))}
  }))
}
export function pasteMatrix(raw:string,maxCols=5){
  const m=raw.trim().normalize('NFKC').split(/[\r\n;]+/).map(s=>s.trim().split(/[,\s]+/))
  ensure(m.length<=5&&m[0].length<=maxCols&&m.every(row=>row.length===m[0].length),'矩阵应为 1 至 5 行，列数一致且不超过 '+maxCols+' 列。')
  asMatrix(m.map(v=>v.slice(0,5)))
  if(m[0].length===6)asMatrix(m.map(v=>[v[5]]),'b')
  return m
}
export function multiply(a:Matrix,b:Matrix){
  ensure(a[0].length===b.length,'A 的列数必须等于 B 的行数。')
  return a.map(row=>b[0].map((_,j)=>row.reduce((s,v,k)=>s.plus(v.mul(b[k][j])),zero)))
}
export const matrixTex=(m:Matrix)=>r`\begin{pmatrix}`+m.map(v=>v.map(x=>x.tex()).join('&')).join(r`\\`)+r`\end{pmatrix}`
export const vectorTex=(v:Rat[])=>matrixTex(v.map(x=>[x]))
export function sumTex(a:Matrix,b:Matrix,i:number,j:number){
  const term=(v:Rat)=>v.negative?'('+v.tex()+')':v.tex()
  return a[i].map((v,k)=>term(v)+r`\cdot`+' '+term(b[k][j])).join('+')
}

export type RowStep={op:string,rows:Matrix,affected:number[],desc:string}
// Apply every operation simultaneously to [A | b | I]. No floating-point rank threshold.
export function eliminate(A:Matrix,b:Rat[]){
  const n=A.length,m=A[0].length
  ensure(b.length===n,'常数项个数应等于系数矩阵的行数。')
  const basis=identity(n)
  const rows=A.map((row,i)=>[...row,b[i],...basis[i]])
  const steps:RowStep[]=[]
  const take=(op:string,affected:number[],desc:string)=>steps.push({op,rows:rows.map(row=>row.slice()),affected,desc})
  const R=(j:number)=>'R_{'+(j+1)+'}'
  take(r`[A\mid b]`,[],'先从最左边可选的非零列找主元。')
  const pivots:number[]=[]
  let det=one
  for(let k=0;k<m&&pivots.length<n;k++){
    const i=pivots.length
    let j=rows.findIndex((row,index)=>index>=i&&!row[k].zero)
    if(j<0)continue
    if(rows[i][k].zero){
      const tmp=rows[i];rows[i]=rows[j];rows[j]=tmp
      det=det.neg()
      take(R(i)+r`\leftrightarrow`+R(j),[i,j],'交换两行，使第 '+(k+1)+' 列的主元非零。')
    }
    const p=rows[i][k]
    det=det.mul(p)
    if(!p.one){
      const inverse=p.reciprocal()
      rows[i]=rows[i].map(x=>x.mul(inverse))
      take(R(i)+r`\gets `+inverse.tex()+R(i),[i],'将主元化为 1。')
    }
    for(j=0;j<n;j++)if(j!==i&&!rows[j][k].zero){
      const scalar=rows[j][k].neg()
      const abs=scalar.negative?scalar.neg():scalar
      rows[j]=rows[j].map((v,l)=>v.plus(rows[i][l].mul(scalar)))
      take(R(j)+r`\gets `+R(j)+(scalar.negative?'-':'+')+(abs.one?'':abs.tex())+R(i),[j],'消去第 '+(j+1)+' 行第 '+(k+1)+' 列。')
    }
    pivots.push(k)
  }
  const rank=pivots.length
  const free=list(m).filter(k=>!pivots.includes(k))
  const contradiction=rows.findIndex((row,i)=>i>=rank&&!row[m].zero)
  const consistent=contradiction===-1
  const general=(f:number)=>{
    const x=list(m).map(()=>zero)
    if(f>=0)x[f]=one
    for(let j=0;j<rank;j++)x[pivots[j]]=f<0?rows[j][m]:rows[j][f].neg()
    return x
  }
  return {
    steps,rank,pivots,free,consistent,contradiction,
    augmentedRank:rank+Number(!consistent),
    determinant:n!==m?undefined:rank===n?det:zero,
    inverse:n===m&&rank===n?rows.map(row=>row.slice(m+1)):undefined,
    rref:rows.map(row=>row.slice(0,m)),
    particular:consistent?general(-1):undefined,
    kernel:free.map(general)
  }
}
