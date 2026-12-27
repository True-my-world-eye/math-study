import {memo} from 'react'
import katex from 'katex'
const cache=new Map<string,string>()
function latex(s:string,block:boolean){
  const key=Number(block)+s
  if(!cache.has(key)){
    if(cache.size>2600)cache.clear()
    cache.set(key,katex.renderToString(s,{displayMode:block,throwOnError:false,trust:false,strict:'ignore',maxExpand:300,output:'htmlAndMathml',maxSize:12}))
  }
  return cache.get(key)!
}
export const MathTex=memo(function MathTex({s,block=false,tail}:{s:string,block?:boolean,tail?:string}){
  if(block&&/\\qquad|\\quad/.test(s)){
    const parts=s.split(/\\q?quad\s*/).filter(v=>v.trim()).map(v=>latex(v,true))
    if(parts.length>1&&parts.every(v=>!v.includes('katex-error'))){
      return <span className="math-groups">{parts.map((v,i)=><span key={i} className="math-block" dangerouslySetInnerHTML={{__html:v}}/>)}</span>
    }
  }
  if(tail)return <span className="math-inline math-ended"><span dangerouslySetInnerHTML={{__html:latex(s,false)}}/>{'\u2060'+tail}</span>
  return <span className={block?'math-block':'math-inline'} dangerouslySetInnerHTML={{__html:latex(s,block)}}/>
})
export const Rich=memo(function Rich({s}:{s:string}){
  const parts=s.split('$')
  return <>{parts.map((t,i)=>{
    if(i%2===0)return t
    const tail=parts[i+1]?.match(/^[，。；！？、：]/)?.[0]
    if(!tail)return <MathTex key={i} s={t}/>
    parts[i+1]=parts[i+1].slice(1)
    return <MathTex key={i} s={t} tail={tail}/>
  })}</>
})
