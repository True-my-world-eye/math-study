import {useEffect,useRef,useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {ArrowDown,ArrowRight,ArrowUpRight,Check,ChevronDown,Lightbulb,RotateCcw,ScanLine} from 'lucide-react'
import type {Question} from '../core/model'
import {stepPoints} from '../core/run'
import {quizLink} from '../core/classroom'
import {foundationUrl,foundationTitles} from '../core/foundations'
import {titleOf,topicIds} from '../core/library'
import {figureBrowse,figureOf,figureUrl} from '../core/figures'
import {useRoom} from './Room'
import {Illustration} from './explain/Illustration'
import {cx} from './Kit'
import {Rich} from './Math'
import {CompareLinks,useReviewLimits} from './CompareLink'
import {mapLink} from '../core/map-url'
import {changeLink} from '../core/changes'
import {stepLink} from '../core/step-cards'
import {reviewable} from '../core/atlas'
import {GuidePrintLink} from './GuidePrintLink'
import {ConceptDemo} from './ConceptDemo'
import {SolvedDiagram} from './demos/SolvedDiagram'

export function HintLadder({q}:{q:Question}){
  const [stage,set]=useState(0)
  const g=q.teaching
  if(!g)return null
  // The last line and the check remain in the answer area.
  const limit=g.steps.length
  return <div className="hint-body ladder">
    <div className="between"><h3><Lightbulb/>本题切入点</h3><span className="meta">{stage+1} / {limit+1}</span></div>
    <p><Rich s={g.cue}/></p>
    <div aria-live="polite">
      {stage>0&&<div className="ladder-rung">
        <h4>试着写第一行</h4>
        <p><Rich s={g.setup}/></p>
        <ConceptDemo id={q.id}/>
      </div>}
      {g.steps.slice(0,Math.max(0,stage-1)).map((step,i)=><div className="ladder-rung" key={i}>
        <h4><Rich s={step.title}/></h4><p><Rich s={step.body}/></p>
      </div>)}
    </div>
    <div className="actions ladder-actions">
      {stage<limit?<button className="text-link accent" onClick={()=>set(stage+1)}>{stage?'再提示一步':'看看第一行'}<ArrowRight/></button>:<span className="meta">最后一步留给你，核对时再看解析。</span>}
      {stage>0&&<button className="text-link" onClick={()=>set(0)}><RotateCcw/>只留切入点</button>}
    </div>
  </div>
}

function Transfer({task,id,from}:{task:[string,string],id?:string,from?:string}){
  const [shown,toggle]=useState(false)
  return <section className="transfer">
    <div className="between wrap"><h4>改一个条件</h4>
      <button className="text-link accent" onClick={()=>toggle(!shown)} aria-expanded={shown}>{shown?'隐藏结论':'看变式解法'}<ChevronDown className={cx(shown&&'flip')}/></button>
    </div>
    <p><Rich s={task[0]}/></p>
    {shown&&<p className="transfer-answer"><Rich s={task[1]}/></p>}
    {id&&<Link className="text-link accent" to={changeLink(id)} state={{from}}>合上原题解析，单独练变式<ArrowRight/></Link>}
  </section>
}

function Revisit({q}:{q:Question}){
  const {data}=useRoom()
  const [opened,set]=useState(false)
  const [picked,pick]=useState(q.topic)
  const ids=[...new Set(topicIds(q))].filter(id=>data.topicsMap.has(id)&&figureOf(id))
  const active=ids.includes(picked)?picked:ids[0]
  const tp=data.topicsMap.get(active)
  if(q.paper?.outside||!tp)return null
  return <details className="guide-more revisit" onToggle={e=>set(e.currentTarget.open)}>
    <summary><span>回看考点图解 · {tp.title}</span><ChevronDown/></summary>
    {opened&&<>
      {ids.length>1&&<div className="actions revisit-pick" role="group" aria-label="切换关联考点">
        {ids.map(id=><button type="button" key={id} aria-pressed={active===id} onClick={()=>pick(id)}>{titleOf(id)}</button>)}
      </div>}
      <div className="meta">用一个独立例子看清条件怎样影响结果。</div>
      <div className="example-figure"><Illustration key={active} id={active} chapter={tp.chapter}/></div>
      <div className="actions revisit-read">
        <Link className="text-link accent" to={figureUrl(active)}>读讲义 <ArrowUpRight/></Link>
        <Link className="text-link" to={mapLink(active,undefined,[],q.id)}>回查先修知识 <ArrowUpRight/></Link>
        <Link className="text-link" to={quizLink(active)}>做辨析题 <ArrowUpRight/></Link>
        <Link className="text-link" to={'/study/corrections?topic='+active}>找出第一处错误 <ArrowUpRight/></Link>
        <Link className="text-link" to={figureBrowse(active)}>图解目录 <ArrowUpRight/></Link>
      </div>
    </>}
  </details>
}

function PrintOne({q}:{q:Question}){
  const {data}=useRoom()
  const limits=useReviewLimits()
  return limits&&reviewable(q,data,limits)&&q.teaching?.stem?<GuidePrintLink items={[q]} label="打印讲解"/>:null
}

export function Walkthrough({q,points,earned,response,at,showAnswer,openScan}:{q:Question,points:number,earned?:number[],response?:string,at?:number,showAnswer:(full:boolean)=>void,openScan:()=>void}){
  const {id:from}=useParams()
  const [to,move]=useState<number|null>(at===undefined?null:at+1)
  const set=(n:number|null)=>{move(n);showAnswer(n===null||n===q.teaching?.steps.length)}
  const selected=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(at===undefined)return
    const frame=requestAnimationFrame(()=>selected.current?.scrollIntoView({block:'center'}))
    return ()=>cancelAnimationFrame(frame)
  },[at])
  const weights=stepPoints(q,points)
  const guide=q.teaching
  if(!guide)return null
  const {title,steps,verify,alternative,transfer,options}=guide
  const count=to??steps.length
  return <section className="walkthrough">
    <div className="between wrap guide-heading">
      <h3><Rich s={title}/></h3>
      <div className="actions">
      <button className="text-link accent" onClick={()=>set(to===null?1:null)} aria-pressed={to!==null}>{to===null?'逐步推演':'恢复全解'}</button>
      {count===steps.length&&<PrintOne q={q}/>}
      {!q.paper?.typeset&&<button className="text-link" onClick={e=>{
          const el=e.currentTarget.closest('.explanation')?.querySelector('.scan-source')
          openScan()
          requestAnimationFrame(()=>el?.scrollIntoView({block:'start'}))
        }}>
        <ScanLine/>对照原解<ArrowDown/>
      </button>}</div>
    </div>
    <p className="strategy"><Rich s={guide.cue}/></p>
    <div className="actions roadmap" aria-label="解题步骤">
      {steps.map((s,i)=><button className={cx('road-node',i<count&&'passed')} key={i} aria-pressed={to===i+1} onClick={()=>set(i+1)}>
        <span>{i+1}</span><Rich s={s.title}/>
      </button>)}
    </div>
    {to!==null&&<div className="actions step-mode">
      <span className="meta">推到第 {count} 步</span>
      {count<steps.length&&<button className="text-link accent" onClick={()=>set(count+1)}>往下推一步<ArrowRight/></button>}

    </div>}
    <p className="guide-start"><strong>第一行</strong><Rich s={guide.setup}/></p>
    <ConceptDemo id={q.id}/>
    <div className="reasoning">
      {steps.slice(0,count).map((s,i)=><div ref={i===at?selected:undefined} className={cx('logic-line',i===at&&'from-review')} key={i}>
        <span className="line-index">{i+1}</span>
        <div>
          <h4><Rich s={s.title}/>{weights[i]!==undefined&&<small className={cx(earned&&earned[i]<weights[i]&&'amber')}>{earned?'得 '+earned[i]+' / '+weights[i]:'建议 '+weights[i]} 分</small>}</h4>
          <p><Rich s={s.body}/></p>
          {guide.foundation?.at===i&&<div className="line-bridge">
            <Link className="text-link accent" to={foundationUrl(guide.foundation.id)}>预备课 · {foundationTitles.get(guide.foundation.id)}<ArrowUpRight/></Link>
            <p><Rich s={guide.foundation.text}/></p>
          </div>}
        </div>
      </div>)}
    </div>
    {count<steps.length?<div className="actions">
      <button className="btn small" onClick={()=>set(count+1)}>展开第 {count+1} 步<ArrowRight/></button>
    </div>:<>
      <SolvedDiagram id={q.id}/>
      {weights.length>0&&<p className="meta credit-note">分步分值仅供练习自评，未采用官方评分细则。</p>}
      <div className="verification"><Check/><div><h4>回头检查</h4><p><Rich s={verify}/></p></div></div>
      {options&&<details className="guide-more" open={!!response&&response!==q.answer}>
        <summary>逐项辨析<ChevronDown/></summary>
        {Object.entries(options).map(([label,s])=><div key={label} className={cx('distractor',label===q.answer&&'is-true',response===label&&'mine')}>
          <span>{label}{response===label&&<small>所选</small>}</span><p><Rich s={s}/></p>
        </div>)}
      </details>}
      {alternative&&<details className="guide-more"><summary>换一种想法<ChevronDown/></summary><p><Rich s={alternative}/></p></details>}
      {guide.card&&<Link className="text-link accent" to={stepLink(q.id)} state={{from}}>遮住解析，重练关键一步<ArrowRight/></Link>}
      <Revisit q={q}/>
      {transfer&&<Transfer task={transfer} id={guide.transferStamp?q.id:undefined} from={from}/>}
      {!!guide.comparisons?.length&&<CompareLinks q={q}/>}
    </>}
    {!q.paper?.outside&&<Link className="text-link revision-link" to={quizLink(q.topic)}>回看「{titleOf(q.topic)}」的辨析题<ArrowUpRight/></Link>}
  </section>
}
