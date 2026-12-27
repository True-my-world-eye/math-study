import {useState,useEffect} from 'react'
import {Link,useParams,useLocation} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,BookOpen,ChevronDown,ChevronRight,Lightbulb,Play,CheckCircle2} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Crumbs,Empty,Missing,PageHead,SearchBox,Star,Segments,Memo} from '../ui/Kit'
import {TopicMath} from '../ui/Math'
import {useSubjectFilter,Subjects,ChapterSelect,Pager} from '../ui/Filters'
import {tablesOf,sheetLink} from '../core/reference'
import {CopyFormula} from './Lesson'
import {chapterName} from '../core/chapters'
import {scopeName,type Topic,names} from '../core/model'
import {topicText,match} from '../core/library'
import {showDate} from '../core/history'
import {shuffle} from '../core/run'
import {directTerms,subjectFor,outsideCourse} from '../core/term-search'
import {CourseHint,MatchingFormulas} from '../ui/CourseHint'
import {FormulaConditions} from '../ui/FormulaConditions'
import {FormulaFace} from '../ui/FormulaFace'
import {ratingKey} from '../core/formula-rating'
function Formula({v,single=false}:{v:Topic,single?:boolean}){
  const [open,toggle]=useState(false)
  const {note}=useRoom(),n=note('formula',v.id)
  const to='/formula/'+v.id
  const {state}=useLocation()
  return <div className={cx('surface formula-card',single&&'full')}>
    <div className="between">
      <Link to={to} state={state} className="formula-card-title">
        <span className="meta">{chapterName(v.chapter)}</span><h3>{v.title}{!single&&<ArrowUpRight/>}</h3>
      </Link>
      <div className="row"><CopyFormula topic={v}/><Star kind="formula" id={v.id}/></div>
    </div>
    <div className="formula-print"><TopicMath s={v.formula}/></div>
    {(open||single)&&<FormulaConditions topic={v}/>}
    <div className="between formula-actions">
      {single?<Link className="text-link" to={'/practice?topic='+v.id}>练习此考点<ArrowRight/></Link>:<button className="text-link" aria-expanded={open} onClick={()=>toggle(p=>!p)}>{open?'收起':'用法与易错点'}<ChevronDown className={cx(open&&'flip')}/></button>}
      {n?.due&&<span className="meta">{n.due>Date.now()?showDate(n.due)+' 复习':'待复习'}</span>}
      <Link className="text-link accent" state={state} to={'/topic/'+v.id+'?section=concept'}>查看讲义<ChevronRight/></Link>
    </div>
  </div>
}
export function FormulaPage(){
  const {data,t}=useRoom()
  const {id=''}=useParams()
  const tp=data.topicsMap.get(id)
  if(!tp)return <Missing/>
  return <div className="one-formula">
    <Crumbs items={[[chapterName(tp.chapter)+' · 公式手册','/formulas?chapter='+tp.chapter],tp.title]}/>
    <PageHead title={tp.title} sub={scopeName(tp.scope)}><Link to={'/flash?topic='+tp.id} className="btn"><Lightbulb/>遮住公式自测</Link></PageHead>
    <div className="stack">
      <Formula single v={tp}/>
      <div className="actions">{tablesOf(t,tp.id).map(({s,r})=><Link key={s.id} className="text-link accent" to={sheetLink(s,r)}><BookOpen/>速查 · {s.title}<ArrowRight/></Link>)}</div>
      <div className="surface pad"><Memo kind="formula" id={tp.id} key={tp.id}/></div>
    </div>
  </div>
}
const modes=[['all','全部公式'],['star','已收藏'],['due','到期复习']] as const
type Filter=typeof modes[number][0]
export function Formulas(){
  const {t,note}=useRoom()
  const f=useSubjectFilter()
  const [mode,change]=useState<Filter>('all')
  const [s,set]=useState('')
  const [at,jump]=useState(1)
  const exact=directTerms(s),subject=subjectFor(s),other=outsideCourse(s,t,'公式')
  const topics=f.topics.filter(tp=>{
    const m=note('formula',tp.id)
    return (mode==='all'||(mode==='star'?m?.star:m?.due&&m.due<=Date.now()))&&(subject?tp.chapter.startsWith(subject):exact.length?exact.some(v=>v.topic.id===tp.id):match(topicText(tp),s))
  })
  const size=16,page=Math.max(1,Math.min(at,Math.ceil(topics.length/size)))
  const scope=f.chapter?'?chapter='+f.chapter:f.subject?'?subject='+f.subject:''
  useEffect(()=>jump(1),[s,mode,f.subject,f.chapter])
  return <>
    <PageHead title="公式手册" sub={names[t]+' · 按考点查找，展开卡片可核对适用条件和容易出错的步骤。'}>
      <Link to="/tables" className="btn"><BookOpen/>公式速查表</Link>
      <Link to={'/flash'+scope} className="btn primary"><Lightbulb/>考点自测</Link>
    </PageHead>
    <div className="between section-filter"><Subjects f={f}/><SearchBox value={s} onChange={set} placeholder="查名称、别名或公式，如 sin x"/></div>
    <div className="actions filter-line">
      <ChapterSelect f={f}/><Segments options={modes} value={mode} onChange={change} label="公式分类"/>
      <span className="push"/><span className="meta">共 {topics.length} 条</span>
    </div>
    {other&&<CourseHint item={other} related={topics.length>0}/>}
    <MatchingFormulas text={s} topics={topics}/>
    {topics.length?<div className="grid cols2 formula-grid">{topics.slice((page-1)*size,page*size).map(tp=><Formula key={tp.id} v={tp}/>)}</div>:
    !other&&<Empty title={mode==='due'?'当前范围没有到期卡片':mode==='star'?'当前范围没有收藏的公式':'没有匹配的公式'}><button className="btn" onClick={()=>{f.setSubject('');set('');change('all')}}>查看全部公式</button></Empty>}
    <Pager page={page} total={topics.length} size={size} onPage={n=>{jump(n);window.scrollTo(0,0)}}/>
  </>
}

type Batch={ids:string[],at:number,known:number,expected:string[]}
const decks=[['priority','到期优先'],['new','未测'],['due','到期'],['star','收藏'],['all','随机']] as const
type Deck=typeof decks[number][0]
export function Flash(){
  const {t,data,note,p}=useRoom()
  const f=useSubjectFilter()
  const [batch,start]=useState<Batch>()
  const [deck,set]=useState<Deck>('priority')
  const [amount,count]=useState(p.dailySize)
  const [busy,lock]=useState(false)
  const scope=f.topic?f.topics.filter(tp=>tp.id===f.topic):f.topics
  const due=scope.filter(tp=>{const d=note('formula',tp.id)?.due;return !!d&&d<=Date.now()})
  const fresh=scope.filter(tp=>!note('formula',tp.id)?.due)
  const pool=deck==='priority'?[...due,...fresh]:deck==='new'?fresh:deck==='due'?due:deck==='star'?scope.filter(tp=>note('formula',tp.id)?.star):scope
  const go=()=>{
    const row=deck==='priority'?[...shuffle(due),...shuffle(fresh)]:shuffle(pool)
    const ids=row.slice(0,amount).map(v=>v.id)
    if(ids.length)start({ids,at:0,known:0,expected:ids.map(id=>ratingKey(note('formula',id)))})
  }
  const v=batch&&data.topicsMap.get(batch.ids[batch.at])
  return <div className="one-formula">
    <Crumbs items={[[names[t]+' · 公式手册','/formulas'],'考点自测']}/>
    <PageHead title="考点自测" sub="先在纸上默写，再看公式和限制条件。每张卡按你的反馈安排下一次复习。">
      {batch&&<button className="btn" disabled={busy} onClick={()=>start(undefined)}>重新选卡</button>}
    </PageHead>
    {!batch?<div className="surface pad stack flash-setup">
      <Subjects f={f}/>
      <div className="actions"><ChapterSelect f={f}/><span className="sub">{f.topic?data.topicsMap.get(f.topic)?.title:'共 '+scope.length+' 个考点'}　·　到期 {due.length}，未测 {fresh.length}</span></div>
      <div className="line"/>
      <h3>选卡方式</h3>
      <div className="actions"><Segments value={deck} options={decks} onChange={set} label="选卡方式"/></div>
      <div className="actions"><span>本次最多</span>{[...new Set([5,10,20,30,50,p.dailySize])].sort((a,b)=>a-b).map(i=><button key={i} className={cx('pill',amount===i&&'on')} aria-pressed={amount===i} onClick={()=>count(i)}>{i} 张</button>)}</div>
      <div className="info-copy">记得的卡片依次在 1、3、7、14、30、60 天后复习。忘记的卡片 10 分钟后重新到期。每次评价都会保存。</div>
      <div><button className="btn primary" disabled={!pool.length} onClick={go}><Play/>{pool.length?'开始 '+Math.min(pool.length,amount)+' 张':'当前条件没有卡片'}</button></div>
    </div>:!v?<div className="surface pad flash-end">
      <CheckCircle2/><h2>本组复习完毕</h2>
      <p>共 {batch.ids.length} 张，记得 {batch.known} 张，还需复习 {batch.ids.length-batch.known} 张。</p>
      <div className="actions"><button className="btn" onClick={()=>start(undefined)}>返回选卡</button>{pool.length>0&&<button className="btn primary" onClick={go}>继续下一组 <ArrowRight/></button>}</div>
    </div>:<div className="surface pad flash-question">
      <div className="between"><span className="sub">{chapterName(v.chapter)}　·　{batch.at+1} / {batch.ids.length}</span><Star kind="formula" id={v.id}/></div>
      <div className="read-bar"><span style={{width:(batch.at/batch.ids.length*100)+'%'}}/></div>
      <FormulaFace key={v.id} v={v} expected={batch.expected[batch.at]} lock={lock} next={ok=>{
        start({...batch,at:batch.at+1,known:batch.known+Number(ok)})
        window.scrollTo(0,0)
      }}/>
    </div>}
  </div>
}
