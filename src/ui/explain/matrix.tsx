import {Matrix} from '../demos/Matrix'
import {entryExpression,multiply,type Mat} from '../demos/algebra'
import {Rich} from '../Math'
export {Matrix}
export {columns,dot,matrixText as tex,multiply as times,matPow,type Mat} from '../demos/algebra'
export const diag=(...ns:number[])=>ns.map((k,i)=>ns.map((_,j)=>i===j?k:0))
export const det2=(m:Mat)=>m[0][0]*m[1][1]-m[0][1]*m[1][0]
export const clean=(m:Mat)=>m.map(row=>row.map(x=>+x.toFixed(4)))
export function Product({a,b,i=0,j=0,labels=['A','B','AB']}:{a:Mat,b:Mat,i?:number,j?:number,labels?:string[]}){
  return <div>
    <div className="mat-pair">
      <Matrix name={labels[0]} data={a} row={i}/><span>×</span>
      <Matrix name={labels[1]} data={b} col={j}/><span className="mat-eq">=</span>
      <Matrix name={labels[2]} data={multiply(a,b)} row={i} col={j}/>
    </div>
    <div className="entry-value"><Rich s={'$'+entryExpression(a,b,i,j)+'$'}/></div>
  </div>
}
export function Pair({a,b,names=['A','B'],mark='→',row,col,rowB,colB}:{a:Mat,b:Mat,names?:string[],mark?:string,row?:number,col?:number,rowB?:number,colB?:number}){
  return <div className="live-pair">
    <Matrix name={names[0]} data={clean(a)} row={row} col={col}/>
    <span aria-hidden="true">{mark}</span>
    <Matrix name={names[1]} data={clean(b)} row={rowB} col={colB}/>
  </div>
}
