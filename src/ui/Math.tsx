import {memo,useLayoutEffect,useRef,useState} from 'react'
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
// In explanations a full equation can also occur inside a sentence. Watch
// the rendered width instead of guessing from TeX length or the screen size.
function accessibleScroll(part:HTMLElement,wide:boolean){
  if(wide){
    part.tabIndex=0
    part.setAttribute('role','region')
    part.setAttribute('aria-label','公式可左右滚动')
  }else{
    part.removeAttribute('tabindex')
    part.removeAttribute('role')
    part.removeAttribute('aria-label')
  }
}
let inlineObserver:ResizeObserver|undefined
function watchInline(part:HTMLSpanElement|null){
  if(!part||part.closest('button,a,summary,[role=option]')||
     !part.closest('.lesson-paper,.question-text,.explanation,.formula-condition,.line-usage,.worked-line,.insight-body,.review-first-stem,.principle,.answer-key,.quick-question,.solution-steps,.example-block'))return
  inlineObserver??=new ResizeObserver(entries=>{
    const boxes=new Set(entries.map(({target})=>target.closest<HTMLElement>('.math-inline')))
    // A block hint can change the outer scrollWidth by one rounding
    // pixel. Measure the expression alone so the hint can't toggle itself.
    const sizes=Array.from(boxes).flatMap(el=>{
      const line=el?.firstElementChild
      return el&&line?[[el,line.clientWidth>0&&line.scrollWidth-line.clientWidth>2] as const]:[]
    })
    for(const [el,wide] of sizes)if((el.tabIndex===0)!==wide)accessibleScroll(el,wide)
  })
  // Late KaTeX fonts may change the ink width while the outer line is
  // already clamped to 100%. Track both sizes and detach them together.
  const ink=part.querySelector('.katex')
  if(ink)inlineObserver.observe(ink)
  const line=part.firstElementChild!
  inlineObserver.observe(line)
  return ()=>{
    if(ink)inlineObserver?.unobserve(ink)
    inlineObserver?.unobserve(line)
  }
}
export const MathTex=memo(function MathTex({s,block=false,tail}:{s:string,block?:boolean,tail?:string}){
  if(block&&/\\qquad|\\quad/.test(s)){
    const parts=s.split(/\\q?quad\s*/).filter(v=>v.trim()).map(v=>latex(v,true))
    if(parts.length>1&&parts.every(v=>!v.includes('katex-error'))){
      return <span className="math-groups">{parts.map((v,i)=><span key={i} className="math-block" dangerouslySetInnerHTML={{__html:v}}/>)}</span>
    }
  }
  if(block)return <span key={s} className="math-block" dangerouslySetInnerHTML={{__html:latex(s,true)}}/>
  const html={__html:latex(s,false)}
  return <span key={s} ref={watchInline} className={'math-inline'+(tail?' math-ended':'')}>
    {tail?<span className="math-ink"><span dangerouslySetInnerHTML={html}/>{'\u2060'+tail}</span>
         :<span className="math-ink" dangerouslySetInnerHTML={html}/>}
  </span>
})
export function TopicMath({s}:{s:string}){
  const root=useRef<HTMLDivElement>(null)
  const [wide,setWide]=useState(false)
  useLayoutEffect(()=>{
    const box=root.current
    if(!box)return
    const parts=Array.from(box.querySelectorAll<HTMLElement>('.math-block'))
    const measure=()=>{
      let overflow=false
      for(const part of parts){
        const wide=part.clientWidth>0&&part.scrollWidth-part.clientWidth>2
        if(wide)overflow=true
        accessibleScroll(part,wide)
      }
      setWide(overflow)
    }
    const observer=new ResizeObserver(measure)
    observer.observe(box)
    for(const block of box.querySelectorAll('.katex-display'))observer.observe(block)
    measure()
    return ()=>observer.disconnect()
  },[s])
  return <div className="topic-math" ref={root}>
    <MathTex block s={s}/>
    {wide&&<small>左右滑动查看完整公式</small>}
  </div>
}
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
