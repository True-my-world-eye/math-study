import {MathTex,Rich} from '../ui/Math'
import {cx} from '../ui/Kit'
import {format,type Findings,type Outputs} from './common'
import {TriangleAlert} from 'lucide-react'

export function Results({values}:{values:Outputs}){
  return <dl className="lab-measures" aria-live="polite">
    {values.map(([k,v,c])=><div key={k}>
      <dt>{c&&<i style={{background:c}}/>}{k}</dt>
      <dd style={{color:c}}>{typeof v==='number'?format(v):<Rich s={v}/>}</dd>
    </div>)}
  </dl>
}
export function LabTable({table}:{table:Required<Findings>['table']}){
  return <div className="responsive-table lab-table">
    <table className="data-table"><thead><tr>{table.head.map((s,i)=><th key={i}><Rich s={s}/></th>)}</tr></thead>
      <tbody>{table.rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{typeof v==='number'?format(v,9):<Rich s={v}/>}</td>)}</tr>)}</tbody>
    </table>
  </div>
}
export function LabError({children}:{children:string}){
  return <div className="lab-error" role="alert"><TriangleAlert/>{children}</div>
}
export function Explanation({text,label='怎么算',note,plain=false}:{text:string,label?:string,note?:string,plain?:boolean}){
  return <div className={cx('lab-explain',!plain&&'surface pad')}>
    <h3>{label}</h3>
    {text.split('\n').map((s,i)=>s.startsWith('$$')?<MathTex s={s.slice(2,-2)} block key={i}/>:<p key={i}><Rich s={s}/></p>)}
    {note&&<p className="lab-attention"><Rich s={note}/></p>}
  </div>
}
