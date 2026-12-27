import {Rich} from '../Math'
import type {Mat} from './algebra'

export function Matrix({name,data,row,col,pick}:{name:string,data:Mat,row?:number,col?:number,pick?:(i:number,j:number)=>void}){
  return <div className="num-matrix">
    <span className="mat-label"><Rich s={'$'+name+'$'}/><small>{data.length} × {data[0].length}</small></span>
    <div role="group" aria-label={name+' 矩阵'} className="mat-board" style={{gridTemplateColumns:'repeat('+data[0].length+', minmax(1.96em,auto))'}}>
    {data.flatMap((r,i)=>r.map((v,j)=>{
      const hit=i===row&&j===col,lighting=row!==undefined&&col!==undefined?hit:i===row||j===col
      const k=i+'-'+j,cls=hit?'cell-result':lighting?row===undefined?'cell-col':'cell-row':''
      const label='第 '+(i+1)+' 行第 '+(j+1)+' 列，'+v
      return pick?<button type="button" key={k} className={cls} aria-pressed={hit} aria-label={label} onClick={()=>pick(i,j)}>{v}</button>:<span key={k} className={cls} aria-label={label}>{v}</span>
    }))}
    </div>
  </div>
}
