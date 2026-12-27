import {Detail} from './StemDetail'
import {figureOptions,type StemCrop} from '../core/teaching'
import {answerLetters,type Question} from '../core/model'
import {Rich} from './Math'

function Drawing({q,rect,option}:{q:Question,rect:StemCrop,option?:string}){
  const [,,,w,h]=rect
  const width=Math.min(w,(option?120:168)*w/h,option?135:455)
  return <div className="gp-picture">
    {option&&<b>{option}</b>}
    <div style={{width}}><Detail q={q} rect={rect} label={option?'选项 '+option:'题图'}/></div>
  </div>
}

export function Prompt({q}:{q:Question}){
  const {paragraphs,crops=[],options}=q.teaching!.stem!
  const pictures=figureOptions(q.teaching!.stem)
  const drawings=pictures?crops.slice(0,-4):crops
  return <div className="gp-stem">
    {paragraphs.map((p,i)=><p key={i}><Rich s={p}/></p>)}
    {!!drawings.length&&<div className="gp-images">{drawings.map((rect,i)=><Drawing key={i} q={q} rect={rect}/>)}</div>}
    {pictures?<div className="gp-images">{pictures.map((rect,i)=><Drawing key={i} q={q} rect={rect} option={answerLetters[i]}/>)}</div>:
      options&&<div className="gp-options">{options.map((line,i)=><div key={i}><b>{answerLetters[i]}</b><span><Rich s={line}/></span></div>)}</div>}
    {q.teaching?.supplement&&<p className="gp-note">题面校勘　<Rich s={q.teaching.supplement.source}/></p>}
  </div>
}
