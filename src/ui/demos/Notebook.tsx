import type {ReactNode} from 'react'
import {RotateCcw} from 'lucide-react'
import {Rich} from '../Math'

export function Notebook({title,reset,children,controls,caption,note}:{title:string,reset:()=>void,children:ReactNode,controls:ReactNode,caption:string,note:string}){
  return <figure className="concept-demo diagram notebook">
    <div className="between demo-title">
      <strong>{title}</strong>
      <button type="button" className="text-link" aria-label={'复原'+title} onClick={reset}><RotateCcw/>复原</button>
    </div>
    <div className="table-demo">
      <div className="demo-controls">{controls}</div>
      {children}
      <div className="demo-note">
        <div className="demo-caption"><Rich s={caption}/></div>
        <p><Rich s={note}/></p>
      </div>
    </div>
  </figure>
}
