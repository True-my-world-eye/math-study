import {useEffect,useMemo,useRef,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {ArrowDown,ArrowRight,BookOpen,Check,ChevronDown,Columns2,Eye,ListChecks,PenLine,RefreshCw,RotateCcw} from 'lucide-react'
import {website} from '../core/edition'
import {distinct,loadTrack,titleOf} from '../core/library'
import {atlasPath,comparisonPeriod,editions,keysOf,localComparisons,localItems,solutionLink,trackOf} from '../core/atlas'
import {classroomLink} from '../core/classroom'
import {names,origin,type Question} from '../core/model'
import {questionYear} from '../core/select'
import type {Comparison} from '../core/teaching'
import {useRoom} from '../ui/Room'
import {useReviewLimits} from '../ui/CompareLink'
import {Crumbs,cx,Loading,Missing,ReadingSize,Star} from '../ui/Kit'
import {AnnualStem} from '../ui/AnnualStem'
import {Rich} from '../ui/Math'
import {SolvedDiagram} from '../ui/demos/SolvedDiagram'
import {ConceptDemo} from '../ui/ConceptDemo'

const library=atlasPath+'?view=pairs'
function label(key:string){
  return questionYear(key)+' '+names[trackOf(key)]+' · '+Number(key.slice(-2))
}
function Case({part,rows,loading,revealed,index,focus}:{part:Comparison['parts'][number],rows:Map<string,Question>,loading:boolean,revealed:boolean,index:number,focus:string}){
  const {t,h,switchTrack,data}=useRoom()
  const [selected,pick]=useState(()=>part.keys.find(k=>k===focus)??part.keys.find(k=>trackOf(k)===t)??part.keys[0])
  const cls=trackOf(selected),other=cls!==t
  const q=rows.get(selected)
  const history=other?undefined:h.reviews.get(selected)
  const [cue,hint]=useState(false)
  const [solve,expand]=useState(false)
  useEffect(()=>{if(!revealed){expand(false);hint(false)}},[revealed])
  return <section className="surface case-file">
    <div className="case-header">
      <div className="actions">
        <span className="case-index">{'甲乙丙丁戊'[index]}</span>
        <h2>{q?origin(q):label(selected)}</h2>
        {other?<span className="tiny-tag">跨卷阅读</span>:<Star kind="question" id={selected}/>}
      </div>
      {part.keys.length>1&&<div className="actions case-versions" role="group" aria-label="切换这一组的题面">
        {part.keys.map(id=><button key={id} type="button" className="pill" aria-pressed={id===selected} onClick={()=>{pick(id);hint(false);expand(false)}}>
          {rows.has(id)?origin(rows.get(id)!):label(id)}
        </button>)}
      </div>}
    </div>
    {q?.teaching?<div className="case-content">
      {q.paper?.outside&&<span className="amber meta">旧纲题目</span>}
      {q.paper?.debated&&<span className="amber meta">题设存疑 · 按校注辨析</span>}
      <AnnualStem q={q} key={q.id} eager compact/>
      <div className="between wrap case-foot">
        <div className="actions">
          {!other?<Link className="text-link accent" to={'/question/'+selected}><PenLine/>独立作答</Link>:
          <button className="text-link accent" onClick={()=>switchTrack(cls,'/question/'+selected)}>切到{names[cls]}作答<ArrowRight/></button>}
          {!!history&&<Link to={'/run/'+history.latest.r.id+'?at='+history.latest.index} className="text-link">上次 {history.latest.i.earned}/{history.latest.i.points} 分</Link>}
        </div>
        {!revealed&&<button className="text-link" aria-expanded={cue} onClick={()=>hint(!cue)}>{cue?'隐藏切入点':'提示一句'}<ChevronDown className={cx(cue&&'flip')}/></button>}
      </div>
      {!revealed&&cue&&<p className="case-hint"><Rich s={q.teaching.cue}/></p>}
      {revealed&&<div className="case-analysis">
        <h3><Rich s={part.tag}/></h3>
        <p><Rich s={part.why}/></p>
        {q.paper?.correction&&<p className="case-warning">校注　<Rich s={q.paper.correction}/></p>}
        <div className="actions">
          <button className="text-link accent" onClick={()=>expand(!solve)} aria-expanded={solve}>{solve?'收起推导':'展开逐步推导'}<ChevronDown className={cx(solve&&'flip')}/></button>
          {!other&&<Link to={solutionLink(selected)} className="text-link">完整解析<ArrowRight/></Link>}
          {data.topicsMap.has(q.topic)&&<Link to={classroomLink(q.topic)} className="text-link"><BookOpen/>{titleOf(q.topic)}</Link>}
        </div>
        {solve&&<div className="case-steps">
          <p><Rich s={q.teaching.setup}/></p>
          <ConceptDemo id={selected}/>
          {q.teaching.steps.map((s,i)=><div key={i}>
            <h4>{i+1}　<Rich s={s.title}/></h4>
            <p><Rich s={s.body}/></p>
          </div>)}
          <SolvedDiagram id={selected}/>
          <p className="case-check"><Check/> <Rich s={q.teaching.verify}/></p>
        </div>}
      </div>}
    </div>:loading?<Loading label="正在核对卷别"/>:<div className="case-content">
      <p className="meta">该卷未缓存或题面版本不符。{website?'请检查网络，重新载入'+names[cls]+'题库。':'连接本机服务并更新'+names[cls]+'真题资料即可对读。'}</p>
    </div>}
  </section>
}
function Parallel({group:c}:{group:Comparison}){
  const {t,data,train}=useRoom()
  const [remote,receive]=useState<Question[]>()
  const [retry,refresh]=useState(0)
  const [open,show]=useState(false),[answer,reveal]=useState(false)
  const [single,narrow]=useState(false)
  const key=keysOf(c).join(',')
  const takeaway=useRef<HTMLElement>(null),reader=useRef<HTMLDivElement>(null)
  const local=distinct(localItems(c,data))
  const [params]=useSearchParams()
  const focus=params.get('from')??''
  const others=Array.from(editions(c)).filter(n=>n!==t)
  useEffect(()=>{
    if(!others.length)return
    const ctrl=new AbortController()
    receive(undefined)
    void Promise.all(others.map(n=>loadTrack(n,ctrl.signal).catch(()=>[]))).then(values=>{
      if(!ctrl.signal.aborted)receive(values.flat().filter(q=>!!q.teaching&&q.paper?.stemVersion===c.versions[q.id]))
    })
    return ()=>ctrl.abort()
  },[key,t,retry])
  const questions=useMemo(()=>new Map([...localItems(c,data),...remote??[]].map(q=>[q.id,q])),[c,data,remote])
  const wait=others.length>0&&!remote
  const missing=!wait&&keysOf(c).some(id=>!questions.has(id))
  const change=(on:boolean)=>{
    show(on)
    reveal(false)
    requestAnimationFrame(()=>reader.current?.scrollIntoView({block:'start'}))
  }
  const period=comparisonPeriod(c)
  return <div className="compare-page">
    <Crumbs items={[[('历年真题'),'/papers'],['对照专题',library+'&period='+period],'并排研读']}/>
    <div className="between wrap case-title">
      <h1><Rich s={c.title}/></h1>
      <div className="actions">
        <ReadingSize/>
        <button className="btn small" onClick={()=>train(local,names[t]+' · 对照练习')}><ListChecks/>练本卷 {local.length} 题</button>
      </div>
    </div>
    <section className="compare-task">
      <p><Rich s={c.ask}/></p>
      {period!=='common'&&<span className="amber meta">{period==='recall'?'本组含 2027 回忆整理题，后续可能有修订。':'本组含早年、旧纲或存疑题，适合比较方法。'}</span>}
    </section>
    <div className="between wrap case-bar" ref={reader}>
      <div className="actions">
        <button type="button" className="btn small primary" aria-expanded={open} onClick={()=>change(!open)}>{open?<><RotateCcw/>收起解法</>:<><Eye/>看关键差别</>}</button>
        {open&&<button type="button" className="text-link" onClick={()=>takeaway.current?.scrollIntoView({block:'start'})}>跳到小结<ArrowDown/></button>}
        {missing&&<button type="button" className="text-link" onClick={()=>refresh(retry+1)}><RefreshCw/>重试加载</button>}
      </div>
      <button type="button" className="text-link case-layout" aria-pressed={single} onClick={()=>narrow(!single)}><Columns2/>{single?'并排看':'单栏看'}</button>
    </div>
    <div className={cx('case-grid',single&&'single-case')}>
      {c.parts.map((part,i)=><Case key={part.keys.join(',')} index={i} part={part} rows={questions} loading={wait} revealed={open} focus={focus}/>)}
    </div>
    {open?<section ref={takeaway} className="surface compare-rule">
      <h2>换一道题时，记住什么</h2>
      <p><Rich s={c.rule}/></p>
      <div className="line"/>
      <h3>合上解析，再想一步</h3>
      <p><Rich s={c.question}/></p>
      <div className="actions"><button className="btn small" onClick={()=>reveal(!answer)} aria-expanded={answer}>{answer?'隐藏解答':'核对想法'}<ChevronDown className={cx(answer&&'flip')}/></button></div>
      {answer&&<p className="case-check"><Rich s={c.answer}/></p>}
    </section>:<div className="case-show"><button type="button" className="btn primary" onClick={()=>change(true)}><Eye/>看关键差别</button><span className="meta">只阅读和对照，不计分。</span></div>}
  </div>
}
export default function Compare(){
  const {data,loading,t}=useRoom()
  const {id}=useParams()
  const limits=useReviewLimits()
  if(loading||!limits)return <Loading/>
  const group=localComparisons(data,limits).find(c=>c.id===id)
  if(!group)return <Missing title="此专题暂时无法研读"><p>请检查当前卷种的题库、保留年份和进行中的考试。</p><Link className="btn" to={library}>返回对照专题</Link></Missing>
  return <Parallel key={t+'-'+group.id} group={group}/>
}
