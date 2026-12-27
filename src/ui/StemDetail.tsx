import {useState} from 'react'
import {picture,type Question} from '../core/model'
import type {StemCrop} from '../core/teaching'

export type Drawing={q:Question,rect:StemCrop,label:string}
// Keep one copy of the archive. Coordinates are relative to the original segment.
export function Detail({q,rect,label}:Drawing){
  const [i,x,y,w,h]=rect
  const segment=q.paper?.q[i]
  const [failed,fail]=useState(false)
  if(q.paper?.typeset){
    const path=q.paper.diagrams?.[i]
    return !path||failed?<span className="figure-failed img-error">图表未能显示，请刷新后重试。</span>:
      <span className="question-figure" style={{aspectRatio:w+'/'+h}}>
        <img className="scan" width={w} height={h} style={{width:'100%',height:'100%'}} src={path} alt={label} onError={()=>fail(true)}/>
      </span>
  }
  if(!segment||failed)return <span className="figure-failed">图表未加载，请切换至资料原图重试。</span>
  const [,height,width]=segment
  return <span className="question-figure" style={{aspectRatio:w+'/'+h}}>
    <img className="scan" src={picture(q,'q',i)} alt={label} onError={()=>fail(true)}
      style={{width:100*width/w+'%',height:100*height/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'}}/>
  </span>
}
