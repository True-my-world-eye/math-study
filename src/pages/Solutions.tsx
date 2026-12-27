import {useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookOpen,ChartNoAxesCombined,ChevronRight,Columns2,Eye,EyeOff,FileStack,GitFork,ListChecks,PenLine,RefreshCw,Shapes,SlidersHorizontal} from 'lucide-react'
import {SaveSet} from '../ui/SaveSet'
import {GuidePrintLink} from '../ui/GuidePrintLink'
import {useRoom} from '../ui/Room'
import {Add,Crumbs,cx,Empty,Loading,PageHead,SearchBox,Segments,Star} from '../ui/Kit'
import {useSubjectFilter,ChapterSelect,Pager,Subjects,TopicSelect} from '../ui/Filters'
import {LocalMissing} from '../ui/Bank'
import {Rich} from '../ui/Math'
import {hasDrawing} from '../ui/demos/SolvedDiagram'
import {hasConceptDemo} from '../ui/ConceptDemo'
import {useReviewLimits} from '../ui/CompareLink'
import {atlasRows,canCompare,comparisonLink,extended,editions,keysOf,localItems,missedSteps,recall,solutionLink,type AtlasFilter} from '../core/atlas'
import {titleOf} from '../core/library'
import {kinds,names,origin,type Question} from '../core/model'
import {asEntry,complete} from '../core/run'
import {questionYear} from '../core/select'
import type {Comparison} from '../core/teaching'
import {useStudyDate} from '../ui/study-date'
import {calendarLabel} from '../core/checks'
import {changeLink,changeRows,changesUrl,changeVerdict,inReview,passed,type ChangeProgress} from '../core/changes'
import {stepLink,stepRows,stepsUrl,stepVerdict,type StepProgress} from '../core/step-cards'
import {classroomLink} from '../core/classroom'

const tabs=[['list','逐题研读'],['steps','关键一步'],['changes','真题变式'],['pairs','对照专题']] as const
const periods=[['common','1997–2026 常规题'],['recall','2027 回忆版'],['old','早年、旧纲与存疑'],['all','全部资料']] as const
const visual=(id:string)=>hasDrawing(id)||hasConceptDemo(id)
const size=12
export function PairSummary({group:c}:{group:Comparison}){
  const {data,h}=useRoom()
  const local=localItems(c,data)
  const years=Array.from(new Set(keysOf(c).map(questionYear))).sort()
  const volumes=Array.from(editions(c)).sort()
  const done=local.filter(q=>h.used.has(q.id)).length
  return <Link className="surface pair-summary" to={comparisonLink(c.id)}>
    <div className="between wrap meta">
      <div className="row"><span className="pair-years">{years.join(' / ')}</span>{recall(c)&&<span className="amber">含回忆版</span>}{extended(c)&&<span className="amber">拓展</span>}</div>
      <div className="volumes">{volumes.map(n=><span key={n} className={cx(n===data.track&&'current')}>{names[n]}</span>)}</div>
    </div>
    <h3><Rich s={c.title}/></h3>
    <p><Rich s={c.ask}/></p>
    <div className="pair-end between wrap"><span className="meta">{titleOf(local[0].topic)}　{done>0?'本卷已练 '+done+'/'+local.length:''}</span>
      <span className="text-link accent">{c.parts.length} 组题面对读<ArrowRight/></span>
    </div>
  </Link>
}
function Entry({q,show,pairs}:{q:Question,show:boolean,pairs:Comparison[]}){
  const {h,data}=useRoom()
  const exam=q.paper!,guide=q.teaching!,attempt=h.reviews.get(q.id)
  const gaps=missedSteps(q,h)
  const weight=attempt?.latest.i
  const method=show||!!attempt
  const start=guide.stem?.paragraphs[0]
  return <article className="solution-entry">
    <div className="solution-number">
      <b>{exam.year}</b><span>{exam.year<2009?(exam.variant?exam.variant+' 卷 · ':'')+kinds[q.kind]:kinds[q.kind]+' '+exam.label}</span>
      {exam.year<2009&&<span>第 {exam.label} 题</span>}
    </div>
    <div className="solution-main">
      <div className="actions solution-tags">
        <span>{titleOf(q.topic)}</span>
        <span>{exam.year<1997?'练习 ':''}{q.points} 分</span>
        {visual(q.id)&&<span className="mint"><Shapes/>互动图解</span>}
        {guide.alternative&&<span><GitFork/>一题多解</span>}
        {exam.year===2027&&<span className="amber">回忆版</span>}
        {exam.outside&&<span className="amber">旧纲</span>}
        {exam.debated&&<span className="amber">题设存疑</span>}
        {exam.correction&&!exam.debated&&<span className="amber">校注</span>}
        {weight&&<span className={complete(weight)?'mint':'amber'}>上次 {weight.earned}/{weight.points}</span>}
      </div>
      <Link to={'/question/'+q.id} className={cx('solution-title',!method&&'clue-title')} aria-label={origin(q)+' 进入练习'}>{method?<Rich s={guide.title}/>:start?<Rich s={start}/>:<>{origin(q)}<ChevronRight/></>}</Link>
      {gaps.length>0&&<div className="actions gaps">{gaps.map(s=>
        <Link key={s.j} to={solutionLink(q.id,s.j)}><span>第 {s.j+1} 步 · {s.earned}/{s.maximum}</span> <Rich s={s.title}/><ArrowRight/></Link>
      )}</div>}
      <div className="actions row-actions">
        {data.topicsMap.has(q.topic)&&<Link className="text-link" to={classroomLink(q.topic)}><BookOpen/>补概念</Link>}
        {pairs.map(c=><Link className="text-link accent" key={c.id} to={comparisonLink(c.id)+'?from='+q.id}><Columns2/><span>{method?<Rich s={c.title}/>:'看对照题'}{extended(c)?' · 拓展':recall(c)?' · 含回忆版':''}</span></Link>)}
        {guide.card&&<Link className="text-link accent" to={stepLink(q.id)}>试做关键一步<ArrowRight/></Link>}
        {guide.transferStamp&&attempt&&<Link className="text-link accent" to={changeLink(q.id)}>试做变式<ArrowRight/></Link>}
        {attempt&&<Link className="text-link" to={'/run/'+attempt.latest.r.id+'?at='+attempt.latest.index}>上次作答</Link>}
      </div>
    </div>
    <div className="solution-actions actions">
      <Star kind="question" id={q.id}/><Add id={q.id}/>
      <Link className="btn small" to={'/question/'+q.id}><PenLine/>做题</Link>
      <Link className="btn small" to={solutionLink(q.id)}>看解析<ArrowRight/></Link>
    </div>
  </article>
}
function StepEntry({q,p,back}:{q:Question,p:StepProgress|ChangeProgress,back:string}){
  const {h}=useRoom(),exam=q.paper!
  const change='task' in p
  const to=change?changeLink(q.id):stepLink(q.id)
  const today=p.today
  const answered=today&&(change?today.line===passed:p.card.choices[today.line]?.correct)
  const draft=change&&p.draft?.stamp===p.stamp&&p.draft.text
  const button=change?today?today.line===inReview?'去自评':'看记录':draft?'继续做':'练变式':'练一步'
  return <article className="solution-entry step-entry">
    <div className="solution-number"><b>{exam.year}</b><span>{exam.variant?exam.variant+' 卷 · ':''}{kinds[q.kind]} {exam.label}</span></div>
    <div className="solution-main">
      <div className="actions solution-tags">
        <span>{titleOf(q.topic)}</span>
        {exam.year===2027&&<span className="amber">回忆版</span>}
        {exam.outside&&<span className="amber">旧纲</span>}
        {exam.debated&&<span className="amber">题设存疑</span>}
        {exam.year<1997&&<span className="amber">早年</span>}
        {change&&h.reviews.has(q.id)&&<span>{h.reviews.get(q.id)?.active?'原题在错题本':'原题已做'}</span>}
        {today?<span className={answered?'mint':'amber'}>今日{change?changeVerdict(today.line):stepVerdict(p.card,today.line)}</span>:
          draft?<span className="mint">有草稿</span>:p.due?<span className="amber">复习到期</span>:p.latest&&p.pending?<span className="amber">需要回看</span>:!p.latest&&<span>{p.revised?'已更新':'未练'}</span>}
        {p.next&&!p.due&&<span>{calendarLabel(p.next)} 复习</span>}
      </div>
      <Link to={to} state={{back}} className="solution-title clue-title"><Rich s={change?p.task[0]:p.card.ask}/></Link>
    </div>
    <div className="solution-actions actions">
      <Star kind="question" id={q.id}/>
      <Link className="btn small" to={'/question/'+q.id}>原题</Link>
      <Link className="btn small" to={to} state={{back}}>{button}<ArrowRight/></Link>
    </div>
  </article>
}
export default function Solutions(){
  const {data,h,t,loading,train}=useRoom()
  const f=useSubjectFilter()
  const [more,toggle]=useState(false)
  const {params}=f
  const get=(s:string)=>params.get(s)??''
  const tab=tabs.find(row=>row[0]===get('view'))?.[0]??'list'
  const pair=tab==='pairs',change=tab==='changes',steps=tab==='steps'||change
  const day=useStudyDate()
  const status=get('status')
  const limits=useReviewLimits()
  const filter:AtlasFilter={subject:f.subject,chapter:f.chapter,topic:f.topic,
    period:periods.find(p=>p[0]===get('period'))?.[0]??'common',year:get('year'),kind:get('kind'),progress:steps?'':get('progress'),
    feature:change?'change':steps?'step':get('feature'),query:get('q'),show:!steps&&get('show')==='1',sort:get('sort')}
  const result=useMemo(()=>limits&&!loading?atlasRows(data,h,limits,filter,visual):null,[limits,loading,data,h,params.toString()])
  if(loading||!limits||!result)return <Loading/>
  if(!data.hasPapers)return <LocalMissing/>
  const {pairs,years}=result
  const cards=change?changeRows(result.rows,h,day,status,!!filter.sort):steps?stepRows(result.rows,h,day,status,!!filter.sort):undefined
  const rows=cards?.selected??result.rows
  const keep=new URLSearchParams(params)
  keep.delete('view')
  const back=(change?changesUrl:stepsUrl)+(keep.size?'&'+keep:'')
  const total=pair?pairs.length:rows.length
  const page=Math.max(1,Math.min(Math.ceil(total/size),Math.floor(+get('page'))||1))
  const slice=(page-1)*size
  const actual=rows.slice(slice,slice+size)
  const set=(change:Record<string,string>)=>f.set({...change,page:''})
  const reset=()=>set({status:'',q:'',kind:'',subject:'',chapter:'',topic:'',period:'',year:'',feature:'',progress:'',sort:'',show:''})
  const range=(v:string)=>set({period:v,year:''})
  const subjects={...f,setSubject:(v:string)=>set({subject:v,chapter:'',topic:''}),setChapter:(v:string)=>set({chapter:v,topic:'',subject:f.subject}),setTopic:(v:string)=>set({topic:v,chapter:f.chapter,subject:f.subject})}
  const count=[filter.chapter,filter.topic,filter.period==='common'?'':filter.period,filter.year,filter.kind,steps?status:filter.progress,steps?'':filter.feature,filter.show,filter.sort].filter(Boolean).length
  const title=filter.topic?titleOf(filter.topic):names[t]+' · 真题研读'
  const selection=rows.length<=100?rows:actual
  return <div className="atlas">
    <Crumbs items={[[('历年真题'),'/papers'],'真题研读']}/>
    <PageHead title="真题研读" sub={change?'根据原题另拟一问。先独立推导，再核对、自评和复习。变式记录与原题成绩分开。':steps?'看原题，先判断解题中最容易卡住的一步。每天保留第一次选择或求助，不改变原题成绩。':pair?'读一组相近的题，先找条件和目标的差别，再看解法在哪一步分开。':'按题干或考点找题，直接回到上一次失分的步骤。浏览解析不会计入成绩。'}>
      <Link className="btn" to="/papers/distribution"><ChartNoAxesCombined/>考点分布</Link>
      <Link className="btn" to="/papers"><FileStack/>整卷练习</Link>
    </PageHead>
    <div className="atlas-switch between wrap">
      <Segments label="研读方式" options={tabs} value={tab} onChange={v=>set({view:v,year:filter.year,progress:'',feature:'',sort:'',status:''})}/>
      {cards?<span className="sub">当前范围　{cards.eligible.length} 道{change?'变式':'小问'}　·　{[...cards.status.values()].filter(p=>p.due).length} 道到期</span>:
        <span className="sub">当前筛选　{rows.length} 道题　·　{pairs.length} 个对照专题</span>}
    </div>
    <section className={cx('surface bank-filters atlas-tools',more&&'all-tools')}>
      <div className="between filter-top">
        <Subjects f={subjects}/><button className="text-link tools-reset" onClick={reset}><RefreshCw/>重置</button>
      </div>
      <div className="filter-selects" id="atlas-filters">
        <ChapterSelect f={subjects}/><TopicSelect f={subjects}/>
        <select aria-label="试题范围" value={filter.period} onChange={e=>range(e.target.value)}>{periods.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select>
        <select value={filter.year} aria-label="研读年份" onChange={e=>set({year:e.target.value})}>
          <option value="">全部年份</option>{years.map(y=><option key={y} value={y}>{y} 年</option>)}
          {filter.year&&!years.includes(+filter.year)&&<option value={filter.year}>未匹配年份</option>}
        </select>
        <select aria-label="题型" value={filter.kind} onChange={e=>set({kind:e.target.value})}><option value="">全部题型</option>
          {Object.entries(kinds).filter(([id])=>id!=='judge'||t===3).map(([id,v])=><option key={id} value={id}>{v}</option>)}
        </select>
        {steps?<select aria-label={change?'变式进度':'小问进度'} value={status} onChange={e=>set({status:e.target.value})}>
          <option value="">全部进度</option><option value="new">还没练</option><option value="due">到期复习</option><option value="pending">{change?'待评、订正或先看解法':'选错或先看依据'}</option>
          {change&&<><option value="draft">有变式草稿</option><option value="rating">今日待自评</option></>}
          <option value="worked">做过原题</option>
          <option value="today">今天已练</option><option value="attempted">已练过</option><option value="wrong">原题在错题本</option>
        </select>:<>
        <select aria-label="解析特点" value={filter.feature} onChange={e=>set({feature:e.target.value})}>
          <option value="">全部解析</option><option value="diagram">互动图解</option><option value="second">一题多解</option><option value="step">可练关键一步</option>
          <option value="compare">可对照</option><option value="replay">可带入实验</option><option value="illustrated">题干有图</option><option value="note">附校注</option>
        </select>
        <select aria-label="研读进度" value={filter.progress} onChange={e=>set({progress:e.target.value})}>
          <option value="">全部进度</option><option value="new">未练过</option><option value="review">错题本</option><option value="steps">分步失分</option><option value="solved">上次全对</option><option value="star">已收藏</option>
        </select>
        </>}
        <select aria-label="研读排序" value={filter.sort} onChange={e=>set({sort:e.target.value})}>
          {steps?<><option value="">到期与错题优先</option><option value="desc">年份从新到旧</option></>:<option value="">年份从新到旧</option>}<option value="asc">年份从旧到新</option><option value="review">最近作答优先</option><option value="points">高分题优先</option>
        </select>
        <SearchBox value={filter.query} onChange={q=>set({q})} placeholder={change?'题号、考点、原题或变式':filter.show?'题号、考点、题干或解法':'题号、考点或题干'}/>
      </div>
      <div className="mobile-filter between">
        <button className={cx('text-link',(more||count>0)&&'mint')} aria-controls="atlas-filters" aria-expanded={more} onClick={()=>toggle(!more)}><SlidersHorizontal/>{more?'收起筛选':'更多筛选'}{count>0?' ('+count+')':''}</button>
        {count>0||filter.query?<button className="text-link" onClick={reset}><RefreshCw/>重置</button>:<span className="meta">1997–2026 年常规题</span>}
      </div>
      <div className="atlas-extra between wrap">
        {change?<span className="meta">优先显示到期的题、变式草稿和已做原题。每页最多连练 12 题。</span>:steps?<span className="meta">小问按原题编号，先思考再展开选项。可按本页顺序连练。</span>:<label className="check-line"><input type="checkbox" checked={filter.show} onChange={e=>set({show:e.target.checked?'1':''})}/>{filter.show?<Eye/>:<EyeOff/>}显示未做题的解法标题，搜索解析</label>}
        <p className="meta">已排除保留卷、进行中的考试题及其同题版本。{pair?'跨卷专题按本卷题目筛选。':'早年同题只显示一次。'}</p>
      </div>
    </section>
    <div className="between wrap atlas-count">
      <h2>{change?'真题变式':steps?'关键一步':pair?'对照专题':'研读题目'}<small>{total} {pair?'组':'题'}</small></h2>
      {steps&&!!actual.length&&<div className="actions">
        {!!filter.year&&rows.length>actual.length&&<GuidePrintLink className="text-link" items={rows} label={'打印所选年份 '+rows.length+' 题'} mode={change?'changes':'steps'}/>}
        <GuidePrintLink className="btn small" items={actual} label={change?'打印变式':'打印小问'} mode={change?'changes':'steps'}/>
        <Link className="btn small primary" to={(change?changeLink:stepLink)(actual[0].id)} state={{back,[change?'changes':'steps']:actual.map(q=>q.id)}}><ListChecks/>连练本页 {actual.length} 题</Link>
      </div>}
      {!pair&&!steps&&!!actual.length&&<div className="actions">
        {!!filter.year&&rows.length>actual.length&&<GuidePrintLink className="text-link" items={rows} label={'打印所选年份 '+rows.length+' 题'} blank={!filter.show}/>}
        <GuidePrintLink className="btn small" items={actual} label="打印本页" blank={!filter.show}/>
        <SaveSet title={title+(filter.year?' · '+filter.year+' 年':'')} items={selection.map(asEntry)}
          label={rows.length<=100?'存下筛选的 '+rows.length+' 题':'存下本页 '+actual.length+' 题'}/>
        <button className="btn primary small" onClick={()=>train(actual,title)}><ListChecks/>练本页 {actual.length} 题</button>
      </div>}
    </div>
    {!total?<div className="surface"><Empty title={change?'没有符合条件的变式':steps?'没有符合条件的小问':result.all?'当前条件下没有匹配的内容':'当前没有可用的逐题讲解'}>
      {steps&&<p>先试试常规年份。若只有旧版离线资料，请到设置中更新历年真题与解析。</p>}
      <div className="actions">{steps&&<Link className="btn" to="/settings">检查资料</Link>}{result.all>0?<button className="btn" onClick={reset}>清除筛选</button>:<Link to="/settings" className="btn">检查题库状态</Link>}
        {pair&&<button className="btn" onClick={()=>set({view:'list'})}>逐题研读</button>}</div>
    </Empty></div>:pair?<div className="grid cols2 pair-list">{pairs.slice(slice,slice+size).map(c=><PairSummary key={c.id} group={c}/>)}</div>:
      cards?<section className="surface solution-list">{actual.map(q=><StepEntry key={q.id} q={q} back={back} p={cards.status.get(q.id)!}/>)}</section>:
      <section className="surface solution-list">{actual.map(q=><Entry key={q.id} q={q} show={filter.show} pairs={q.teaching!.comparisons?.filter(c=>canCompare(c,data,limits))??[]}/>)}</section>}
    <Pager size={size} total={total} page={page} noun={pair?'组':'题'} onPage={p=>{f.set({page:String(p)});window.scrollTo(0,0)}}/>
  </div>
}
