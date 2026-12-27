import {useMemo,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,BookOpen,ChevronRight,ClipboardList,FlaskConical,List,Route} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Loading,Missing,PageHead} from '../ui/Kit'
import {type Checkpoint,type PathRow,chooseDiagnostic,diagnosticChapters,pathRows,recommend} from '../core/path'
import {asEntry,type Run} from '../core/run'
import {names,subjectName,type Topic} from '../core/model'
import {showDate} from '../core/history'
import {hasHidden} from '../core/select'
import {hasTopic,titleOf} from '../core/library'
import {relatedMethods} from '../core/methods'
import {bookLinks,pageUrl} from '../core/books'
import {relatedLabs} from '../labs/catalog'

function Diagnosis(){
  const {t,data,h,begin,report}=useRoom()
  const [scope,select]=useState<Checkpoint>('short')
  const [busy,lock]=useState(false)
  const choices:Checkpoint[]=['short','all',...data.subjects]
  const label=(s:Checkpoint)=>s==='short'?'重点章节':s==='all'?'全部章节':subjectName(s,t)
  const count=(s:Checkpoint)=>diagnosticChapters(t,s).length
  const tests=h.recent.filter(r=>r.mode==='diagnosis')
  const active=tests.find(r=>r.state!=='done'),last=tests.find(r=>r.state==='done')
  const start=async()=>{
    if(busy)return
    lock(true)
    try{
      const list=chooseDiagnostic(t,scope,h,data.holds)
      await begin('diagnosis',names[t]+' · '+label(scope)+'摸底',list.map(asEntry))
    }catch(e){report(e)}finally{lock(false)}
  }
  return <section className="surface path-test">
    <div>
      <h2><ClipboardList/>基础摸底</h2>
      <p className="sub">每章一道原创选择或填空，优先挑没练过的题。不限时，自动保存，交卷后看解析和复习建议。</p>
      {(active||last)&&<div className="actions path-resume">
        {active&&<Link className="text-link accent" to={'/run/'+active.id}>{active.state==='active'?'继续上次摸底':'继续摸底自评'} · {active.items.length} 题 <ArrowRight/></Link>}
        {last&&<Link className="text-link" to={'/path?run='+last.id}>上次摸底结果 · {showDate(last.finished??last.updated)} <ArrowUpRight/></Link>}
      </div>}
    </div>
    <div className="actions">
      <select aria-label="摸底范围" value={scope} onChange={e=>select(e.target.value as Checkpoint)}>{choices.map(s=>
        <option key={s} value={s}>{label(s)} · {count(s)} 题</option>)}</select>
      <button className="btn primary" onClick={start} disabled={busy}>{active?'另开一组':'开始摸底'}<ArrowRight/></button>
    </div>
  </section>
}
const statusLabel={fix:'待回看',new:'还没练',practice:'继续练',check:'可自检'}
const scrollTo=(id:string)=>requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'})))
function ChapterSteps({row:v,index,topic,choose,run}:{row:PathRow,index:number,topic:Topic,choose:(id:string)=>void,run?:Run}){
  const {data,t,train,note}=useRoom()
  const [expanded,expand]=useState(false)
  const {chapter:c,step,problems}=v
  const basic=data.original.filter(q=>!data.holds.has(q.id)&&!q.focus&&q.topic===topic.id)
  const annual=data.bank.filter(q=>q.paper&&hasTopic(q,topic.id))
  const method=relatedMethods(t,c.id).length
  const labs=relatedLabs(t,topic.id)
  const lab=labs.find(l=>l.id===topic.id)??labs.find(l=>l.id===topic.walk?.replay?.lab)??labs[0]
  const book=bookLinks(data.books,c.id,topic,t).find(r=>r.b.kind==='讲义')
  return <section className="surface path-detail" id="path-detail">
    <div className="path-intro">
      <div className="between">
        <div className="eyebrow">{subjectName(c.subject,t)}　/　第 {index} 章</div>
        <button className="text-link path-mobile" onClick={()=>scrollTo('path-list')}><List/>选章节</button>
      </div>
      <h2><Link to={'/chapter/'+c.id}>{c.title} <ArrowUpRight/></Link></h2>
      <p>{step.goal}</p>
      {!!v.needs.length&&<div className="actions path-needs"><span>先会这些</span>{v.needs.map(n=><Link key={n.id} to={'/chapter/'+n.id}>{n.title}<ChevronRight/></Link>)}</div>}
    </div>
    {!!problems.length&&<div className="path-errors">
      <div className="between"><h4>{run?'本卷待回看':'错题本待回看'} · {problems.length} 题</h4>
        {problems.length>2&&<button className="text-link" onClick={()=>expand(!expanded)}>{expanded?'收起':'展开全部'}</button>}</div>
      {problems.slice(0,expanded?undefined:2).map(p=><Link key={p.id} to={'/run/'+p.runId+'?at='+p.index}>
        <span>{run?'第 '+(p.index+1)+' 题 · ':''}{titleOf(p.topic)}</span>
        <small>{[p.reason,p.flag?'已标记':'',p.points?'失 '+p.points+' 分':''].filter(Boolean).join(' · ')}</small><ChevronRight/>
      </Link>)}
    </div>}
    <div className="path-steps">
      <div className="path-step">
        <span>1</span>
        <div>
          <div className="between wrap"><h3>看讲义和例题</h3><span className="meta">本章已读 {v.read} / {v.topics.length}</span></div>
          <div className="path-pick">
            <select aria-label="起步考点" value={topic.id} onChange={e=>choose(e.target.value)}>
              {v.topics.map(tp=><option key={tp.id} value={tp.id}>{tp.title}{note('topic',tp.id)?.read?' · 已读':''}</option>)}
            </select>
            <Link className="btn primary" to={'/topic/'+topic.id}>读考点 <ArrowRight/></Link>
          </div>
          <div className="actions path-resources">
            <Link className="text-link accent" to={'/study/today?topic='+topic.id}>辨析与讲练<ArrowUpRight/></Link>
            <Link className="text-link" to={'/topic/'+topic.id+'?section=diagram'}>互动图解<ArrowUpRight/></Link>
            {book&&<Link className="text-link" to={pageUrl(book.b.id,book.n)}><BookOpen/>{book.b.id==='wu27'?'武忠祥基础篇':book.title} · PDF {book.n}</Link>}
            {lab&&<Link className="text-link" to={'/lab/'+lab.id}><FlaskConical/>{lab.title}</Link>}
          </div>
        </div>
      </div>
      <div className="path-step">
        <span>2</span>
        <div>
          <div className="between wrap"><h3>自己做一遍</h3><span className="meta">本章已练 {v.tried.size} 题</span></div>
          <p>先口述思路，再独立写完解答题。{v.written?'本章已有解答题拿到满分，可以试试一题多问。':'核对每一步，记下卡住的地方。'}</p>
          <div className="actions">
            <button disabled={!basic.length} className="btn small" onClick={()=>train(basic,topic.title+' · 随堂练习')}>练 {basic.length} 道基础题</button>
            {!!method&&<Link className="btn small" to={'/methods?chapter='+c.id}>大题专题 · {method} 组</Link>}
            {!!annual.length&&<Link className="text-link" to={'/practice?topic='+topic.id+'&source=annual'}>关联真题 {annual.length} <ArrowRight/></Link>}
          </div>
        </div>
      </div>
      <div className="path-step"><span>3</span><div><h3>合上书自检</h3><p>{step.check}</p></div></div>
    </div>
  </section>
}
export default function StudyPath(){
  const {t,h,data,loading}=useRoom()
  const [params,set]=useSearchParams()
  const runId=params.get('run')
  const run=runId?h.recent.find(v=>v.id===runId):undefined
  const rows=useMemo(()=>pathRows(data,h,run),[data,h,run])
  if(loading)return <Loading/>
  if(runId&&(!run||!rows.length)){
    const hidden=!!run&&hasHidden(run,data.reserved)
    return <Missing title={hidden?'本卷含保留年份的试题':run&&run.state!=='done'?'完成评分后可查看本卷路线':'本卷记录或资料不可用'}>
      <p>{hidden?'请先到历年真题中解除对应年份的保留。':'请核对当前卷种、学习记录和题库范围。'}</p>
      <Link className="btn" to={hidden?'/papers':'/records'}>{hidden?'历年真题':'学习记录'}</Link>
    </Missing>
  }
  const first=recommend(rows)
  const selected=rows.find(v=>v.chapter.id===params.get('chapter'))??first
  const topic=selected.topics.find(v=>v.id===params.get('topic'))??selected.start
  const index=(v:PathRow)=>data.chapters.filter(c=>c.subject===v.chapter.subject).indexOf(v.chapter)+1
  const priority=rows.filter(v=>v.problems.length>0)
  const choose=(v:PathRow,id?:string)=>{
    const next=new URLSearchParams(params)
    next.set('chapter',v.chapter.id)
    if(id)next.set('topic',id)
    else next.delete('topic')
    set(next,{replace:true})
    if(!id&&(matchMedia('(max-width:860px)').matches||document.getElementById('path-detail')!.getBoundingClientRect().top<60))scrollTo('path-detail')
  }
  return <div className="study-path">
    <PageHead title={run?'本卷复习路线':'复习路线'} eyebrow={run&&run.title+'　·　'+showDate(run.finished??run.updated,true)}
      sub={run?'按本卷主考点归到 '+rows.length+' 章，'+(priority.length?priority.length+' 章有失分或标记题。':'全部拿到满分且没有标记。')+'已读、已练为累计记录。':
        names[t]+' · '+rows.length+' 章。可以从第一章开始，也可以先做一组题，看看哪里最值得花时间。'}>
      {run?<><Link className="btn" to={'/run/'+run.id+'?view=report'}>返回成绩单</Link><Link className="btn" to="/path"><Route/>看全部章节</Link></>:
        <><Link className="btn" to="/scope">考试范围</Link><Link className="btn" to="/study">知识库<ArrowRight/></Link></>}
    </PageHead>
    {!run&&<Diagnosis key={t}/>}
    <div className="path-grid">
      <div className="path-list" id="path-list">
        <div className="between path-recommend"><h2>{run?'本卷涉及的章节':'章节顺序'}</h2>
          <button className="text-link accent" onClick={()=>choose(first)}>{priority.length?'先补薄弱章':'回到建议起点'}<ArrowRight/></button>
        </div>
        {data.subjects.map(s=>{
          const group=rows.filter(v=>v.chapter.subject===s)
          if(!group.length)return null
          return <section className="surface path-subject" key={s}>
            <h3>{subjectName(s,t)} <small>{group.length} 章</small></h3>
            {group.map(v=><button key={v.chapter.id} className={cx('path-row',v.state)} aria-pressed={selected===v} onClick={()=>choose(v)}>
              <span>{String(index(v)).padStart(2,'0')}</span>
              <span>{v.chapter.title}</span>
              <small>{v.problems.length?v.problems.length+' 题待回看':statusLabel[v.state]}</small>
              <ChevronRight/>
            </button>)}
          </section>
        })}
        <p className="meta">{run?'待回看只看本卷的失分和标记题。':'待回看跟随错题本，已移出的题不会再列出。'}本章练过至少三道不同题，且有一道未标记的解答题得满分，才提示「可自检」。</p>
      </div>
      <ChapterSteps key={selected.chapter.id} row={selected} index={index(selected)} topic={topic} choose={id=>choose(selected,id)} run={run}/>
    </div>
  </div>
}
