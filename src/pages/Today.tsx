import {useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,ClipboardCheck,RefreshCw,Target,Undo2} from 'lucide-react'
import {type Data,hasTopic} from '../core/library'
import {checked,laneName,calendarLabel} from '../core/checks'
import {quizLink} from '../core/classroom'
import {practice,topicPractice} from '../core/practice'
import {bookLinks,pageUrl} from '../core/books'
import {atlasLink,reviewable,solutionLink,type Limits} from '../core/atlas'
import {chapterName} from '../core/chapters'
import {type Question,kinds,names,origin,subjectName} from '../core/model'
import {complete,earnedSum,pointsSum,statusTitle,type Run} from '../core/run'
import {localDay,showDate,type CheckLane} from '../core/history'
import {db} from '../core/store'
import {beginLesson,reason,pinLesson,todayUrl,practicePicks,type Target as StudyTarget,type DailyView} from '../core/today'
import {useRoom} from '../ui/Room'
import {useDaily} from '../ui/Daily'
import {CheckView,Concept,outcomeLabel} from '../ui/Classroom'
import {Loading,Memo,Missing,ReadingSize,Star} from '../ui/Kit'
import {Rich,TopicMath} from '../ui/Math'
import {PrincipleSection} from '../ui/Principle'
import {Example,InsightPanel} from './Lesson'

function Reminders({target}:{target:StudyTarget}){
  const {needs}=target
  if(!needs.length)return null
  return <section className="day-note">
    <h3><Undo2/>从错题回到这一步</h3>
    {needs.slice(0,3).map(({q,step,review,due})=>{
      const r=review.latest
      const original=review.trigger!
      return <div className="day-miss" key={q.id}>
        <div className="meta">{origin(q)} · {due?'已到复习日':showDate(review.reviewAt)+' 再练'}</div>
        <p>{step?<>第 {step.j+1} 步 · 得 {step.earned} / {step.maximum} 分</>:
          original.i.reason|| (complete(original.i)?'上次标记':'上次失分 '+(original.i.points-(original.i.earned??0))+' 分')}</p>
        <div className="actions">
          <Link to={'/question/'+q.id} className="text-link">重做原题</Link>
          <Link to={q.teaching?solutionLink(q.id,step?.j):'/run/'+r.r.id+'?at='+r.index} className="text-link accent">{step?'看失分步骤':'读原题解析'}<ArrowUpRight/></Link>
        </div>
      </div>
    })}
    {needs.length>3&&<Link className="text-link" to="/review">更多错题<ArrowRight/></Link>}
  </section>
}

function Resources({data,id,limits}:{data:Data,id:string,limits:Limits}){
  const topic=data.topicsMap.get(id)!
  const cards=practice(data).byTag.get(id)??[]
  const annual=data.bank.some(q=>reviewable(q,data,limits)&&hasTopic(q,id))
  const books=bookLinks(data.books,topic.chapter,topic,data.track).filter(v=>v.b.kind==='讲义'&&v.b.id!=='wu26')
  return <nav className="day-refs" aria-label="本课参考">
    <h3><BookOpen/>同考点资料</h3>
    <Link to={'/topic/'+id}>完整讲义<ChevronRight/></Link>
    <Link to={'/study/corrections?topic='+id}>找出第一处错误<ChevronRight/></Link>
    {annual&&<Link to={atlasLink(id)}>真题研读<ChevronRight/></Link>}
    {cards.length>0&&<Link to={topicPractice(id)}>教材配练 · {cards.length} 题<ChevronRight/></Link>}
    {books.map(v=><Link to={pageUrl(v.b.id,v.n)} key={v.b.id}><span>{v.b.id==='wu27'?'武忠祥基础篇':v.title}<small>{v.related?'相关例题':v.precise?'小节':'章首'} · PDF {v.n}</small></span><ChevronRight/></Link>)}
  </nav>
}

function DayReview({r,items,other}:{r:Run,items:Question[],other?:StudyTarget}){
  const done=r.state==='done'
  return <>
    <div className="between wrap">
      <h2>{done?'本组回顾':'继续上次的练习'}</h2>
      <span className="meta">{done?earnedSum(r.items)+' / '+pointsSum(r.items)+' 分':statusTitle(r)}</span>
    </div>
    <div className="day-rowlist">
      {r.items.map((item,j)=>{
        const q=items[j]
        return <Link className="day-practice-row" key={item.qid} to={'/run/'+r.id+'?at='+j}>
          <span className="day-seq">{j+1}</span>
          <div><h4>{origin(q)}</h4>
            <p className="meta">{item.earned===undefined?(item.openedAt?'待自评':item.response||item.paperWork?'已作答':'待作答'):
              item.earned+' / '+item.points+' 分'}{item.reason?' · '+item.reason:''}{item.flag?' · 已标记':''}</p>
          </div><ChevronRight/>
        </Link>
      })}
    </div>
    <div className="actions">
      <Link to={'/run/'+r.id+(done?'?view=report':'')} className="btn primary">{done?'查看成绩单':'继续练习'}<ArrowRight/></Link>
      {done&&other&&<Link to={todayUrl(other.row.topic.id)} className="text-link">再学一个考点<ChevronRight/></Link>}
    </div>
    {done&&<p className="meta day-hint">这组题的作答和分步自评已经记在学习记录中。失分或标记的题会进入错题本。</p>}
  </>
}

function LessonScreen({view,limits,target}:{view:DailyView,limits:Limits,target:StudyTarget}){
  const {data,t,p,h,profile,report,note,save,message}=useRoom()
  const nav=useNavigate()
  const {row}=target
  const {topic,reading,progress}=row
  const id=topic.id
  const {saved,options}=view
  const fixed=saved?.topic===id
  const run=fixed?view.run:undefined
  const stale=fixed&&!!saved.run&&!run
  // Keep the first prompt visible when the live database chooses another lane.
  const [lane,pickLane]=useState<CheckLane>(()=>fixed?saved.lane:target.lane)
  const first=checked(reading,lane,progress.tried?.[lane])
  const [stage,setStage]=useState(()=>run||stale?2:first!=='blank'&&fixed?1:0)
  const [busy,lock]=useState(false)
  const [swap,toggle]=useState(false)
  const alternatives=options.filter(v=>v.row.topic.id!==id)
  const old=note('topic',id)?.read
  const picks=practicePicks(target,data,h,limits,p.includeAnnual)
  const step=(j:number)=>{
    setStage(j)
    if(document.querySelector('.day-switch')!.getBoundingClientRect().top<65)document.querySelector('.day-switch')?.scrollIntoView({block:'start'})
  }
  const pin=async(auto=false)=>{
    if(fixed||auto&&saved||busy)return
    if(!auto)lock(true)
    try{
      await pinLesson(db,t,saved?.id,id,lane)
      if(!auto)message('今天从「'+topic.title+'」开始，其他学习记录已保留。')
    }catch(e){report(e)}finally{if(!auto)lock(false)}
  }
  const begin=async()=>{
    if(busy)return
    lock(true)
    try{
      const next=await beginLesson(db,data,saved?.id,id,lane,picks.map(v=>v.q.id))
      nav('/run/'+next.id)
    }catch(e){report(e)}finally{lock(false)}
  }
  const finishRead=async()=>{
    if(!old)await save('topic',id,{read:true,seen:Date.now()})
    if(!saved)await pin(true)
    step(2)
  }
  const nextLane=lane==='variant'?'basic':'variant'
  const completed=[first!=='blank',!!old,run?.state==='done']
  return <div className="today-screen">
    <div className="between wrap day-breadcrumb">
      <div className="actions"><Link className="text-link" to="/"><ArrowLeft/>首页</Link><span>/</span><strong>今日一课</strong>
        <span>{names[t]} · {calendarLabel(localDay(Date.now()))}</span></div>
      <div className="actions">
        <Link className="text-link" to="/path">复习路线</Link>
        <button onClick={()=>toggle(!swap)} className="btn small" aria-expanded={swap}><RefreshCw/>换一课</button>
      </div>
    </div>
    <details className="daily-how">
      <summary>这节课是怎样选出来的？</summary>
      <p>浏览器每天从本卷的现有讲义和题库里选一个考点，不调用外部 AI。优先看已到期的错题和概念辨析，再考虑上次答错、收藏或读过的内容。无记录时，{names[t]}从{t===1?'导数定义':t===2?'等价无穷小':'边际成本'}开始。</p>
      <p>点“换一课”可自己选考点。练习最多 3 题，避开保留年份和进行中的试卷。想从头读，请用<Link className="text-link accent" to="/course">全程复习</Link>，这里不会移动你的顺序复习书签。</p>
    </details>
    {swap&&<div className="day-swap surface">
      <div className="actions">
        <label htmlFor="today-select">选择考点</label>
        <select id="today-select" value={id} onChange={e=>nav(todayUrl(e.target.value))}>
          {data.chapters.map(c=><optgroup key={c.id} label={subjectName(c.subject,t)+' · '+c.title}>
            {data.topics.filter(tp=>tp.chapter===c.id).map(tp=><option key={tp.id} value={tp.id}>{tp.title}</option>)}
          </optgroup>)}
        </select>
      </div>
      <div className="actions"><span className="meta">也可以学</span>
      {alternatives.slice(0,3).map(a=><Link to={todayUrl(a.row.topic.id)} key={a.row.topic.id} className="text-link accent">{a.row.topic.title}<ChevronRight/></Link>)}
      </div>
    </div>}
    <div className="day-grid">
      <section className="surface day-desk">
        <header className="day-heading">
          <div className="between wrap">
            <Link to={'/chapter/'+topic.chapter} className="eyebrow">{chapterName(topic.chapter)}</Link>
            <div className="row"><ReadingSize/><Star kind="topic" id={id}/></div>
          </div>
          <h1>{topic.title}</h1>
          <div className="between wrap">
            <p className="sub">{fixed?'已选作今天的一课。':saved?'当前为预览，换课后保留之前的作答和笔记。':reason(target)}</p>
            {!fixed&&<button className="text-link accent" onClick={()=>void pin()} disabled={busy}><Target/>{saved?'改学这一课':'设为今日一课'}</button>}
          </div>
        </header>
        <div className="day-switch" role="group" aria-label="本课步骤">
          {['先试一题','图解与例题',run?.state==='done'?'本组回顾':'独立练习'].map((v,i)=><button key={i} onClick={()=>step(i)} aria-pressed={stage===i}>
            <span>{completed[i]?<Check aria-label={['有首答','已读','已完成'][i]}/>:i+1}</span>{v}
          </button>)}
        </div>
        {stage===0?<div className="day-body day-check">
          <div className="between wrap">
            <h2>{laneName[lane]}题</h2>
            <button type="button" onClick={()=>pickLane(nextLane)} className="text-link accent"><RefreshCw/>{lane==='basic'?'换个问法':'回到原理'}</button>
          </div>
          <CheckView key={lane} id={id} reading={reading} lane={lane} ready={()=>void pin(true)}/>
          {first!=='blank'&&<p className="day-feedback">{outcomeLabel[first]}。{first==='ok'?'说说另外两项各自错在哪里，再核对条件。':'对照下方入口，先看条件怎样改变结论。'}</p>}
          <div className="between wrap day-foot">
            {!saved?<span className="meta">记录首答后会记住今天这节课。</span>:<Link to={quizLink(id,lane==='variant')} className="text-link">回讲义看辨析<ArrowUpRight/></Link>}
            <button onClick={()=>step(1)} className="btn primary">看图解和例题<ArrowRight/></button>
          </div>
        </div>:stage===1?<article className="lesson-paper day-lecture">
          <PrincipleSection id={id}><div className="formula-in-lesson"><TopicMath s={topic.formula}/></div></PrincipleSection>
          <Concept id={id} chapter={topic.chapter}/>
          <InsightPanel id={id} full={false}/>
          {topic.walk&&<Example id={id} walk={topic.walk} openAll={false}/>}
          <p className="day-trap"><strong>易错点</strong><Rich s={topic.trap}/></p>
          <div className="between wrap day-foot">
            <button className="text-link" onClick={()=>step(0)}><ArrowLeft/>再辨一次</button>
            <button onClick={()=>void finishRead().catch(()=>{})} className="btn primary">{old?'去练习':'标为已读并练习'}<ArrowRight/></button>
          </div>
        </article>:<div className="day-body">
          {run?<DayReview r={run} items={run.items.map(i=>data.byId.get(i.qid)!)} other={alternatives[0]}/>:
            stale?<><h2>这组题暂时无法打开</h2><p className="sub">练习记录可能已移除，或部分题目受保留年份、考试和题库范围限制。</p>
              <div className="actions">
                <Link to="/records" className="btn">检查学习记录</Link>
                <button className="btn" onClick={()=>void profile(v=>{
                  if(!v.today||v.today.id!==saved?.id||v.today.run!==saved?.run)throw Error('课程已更新，请刷新后重试。')
                  delete v.today.run
                })}>重选练习，保留旧记录</button>
              </div></>:<>
            <h2>独立练习</h2>
            <p className="sub">用纸笔做完一题再核对，解答题按步骤自评。这组不限时，作答会计入学习记录。</p>
            <div className="day-rowlist">
              {picks.map(({q,why,newToTrack},i)=><div key={q.id} className="day-practice-row">
                <span className="day-seq">{i+1}</span>
                <div><h4>{why} · {kinds[q.kind]}</h4>
                  <p className="meta">{q.paper?origin(q):q.focus?'原创专题':'原创随堂题'} · {newToTrack?'本卷种未入卷':'复练'}</p></div><strong>{q.points} 分</strong>
              </div>)}
            </div>
            {picks.length>0?<div className="actions"><button className="btn primary" onClick={()=>void begin()} disabled={busy}><ClipboardCheck/>{!fixed&&saved?'改学本课并开练':'开始练 '+picks.length+' 题'}<ArrowRight/></button>
            <button className="text-link" onClick={()=>step(1)}>回看例题</button></div>:<Link to="/records" className="btn">当前题目已有草稿或正在练习，查看记录</Link>}
            <p className="meta day-hint">选题会避开草稿、进行中的练习和考试、保留年份与回忆版。{p.includeAnnual?'没有合适的真题时用原创题巩固。':'按你的设置仅选原创题。'}</p>
          </>}
        </div>}
      </section>
      <aside className="day-side">
        <div className="surface">
          <Reminders target={target}/>
          {progress.latest&&<div className="day-log">
            <h3>概念复习</h3>
            <p className="meta">最近首答 · {calendarLabel(progress.latest.day)}</p>
            <p>{progress.due?'已到复习日':progress.next?calendarLabel(progress.next)+' 再试一次':'待复习'}</p>
            <Link className="text-link accent" to={'/study/checks?topic='+id}>查看首答记录<ArrowUpRight/></Link>
          </div>}
          <Resources data={data} id={id} limits={limits}/>
        </div>
        <section className="surface pad-sm"><Memo kind="topic" id={id} hint="用自己的话写下，这一步为什么能这样做…"/></section>
        {!fixed&&saved&&<Link to={todayUrl(saved.topic)} className="text-link accent">回到已选的一课<ArrowRight/></Link>}
      </aside>
    </div>
  </div>
}

function Ready({limits,view}:{limits:Limits,view:DailyView}){
  const [params]=useSearchParams()
  const [initial]=useState(view.target.row.topic.id)
  const id=params.get('topic')||initial
  const target=view.options.find(v=>v.row.topic.id===id)
  if(!target)return <Missing title="该考点不在当前卷种范围内"><Link to={todayUrl(view.target.row.topic.id)} className="btn">回到今日一课</Link></Missing>
  return <LessonScreen key={id} target={target} limits={limits} view={view}/>
}
export default function Today(){
  const daily=useDaily()
  const {t}=useRoom()
  if(!daily)return <Loading/>
  return <Ready key={t+daily.day} limits={daily.limits} view={daily.view}/>
}
