import {useState} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {ArrowRight,FilePenLine,Flag,Printer,RefreshCw,RotateCcw,Route} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Section} from '../ui/Kit'
import {Share} from '../ui/Share'
import {SaveSet} from '../ui/SaveSet'
import {names,subjectName,kinds,origin} from '../core/model'
import {type Item,answered,complete,duration,earnedSum,pointsSum,practiceMode,scored,type Run} from '../core/run'
import {activeDay} from '../core/today'
import {titleOf} from '../core/library'
import {ratio,showTime} from '../core/history'
import {chapterName} from '../core/chapters'
import {atLesson,courseOrder,lessonReturn,setCoursePosition} from '../core/course'
import {db} from '../core/store'

function LessonResult({lesson,done,missed}:{lesson:NonNullable<Run['lesson']>,done:boolean,missed:boolean}){
  const {data,p,report}=useRoom()
  const nav=useNavigate()
  const [saving,set]=useState(false)
  const current=atLesson(p,lesson)
  const list=courseOrder(data).topics
  const next=list[list.findIndex(tp=>tp.id===lesson.topic)+1]
  const finish=async()=>{
    set(true)
    try{nav(await setCoursePosition(db,data,lesson.topic,true,true))}
    catch(e){report(e)}
    finally{set(false)}
  }
  return <section className="lesson-result surface">
    <div><b>{titleOf(lesson.topic)}</b>
      <p>{!done?'有题待自评。可以先核对例题，再回来评定步骤。':missed?'回到例题，对照失分的步骤，再试一次。':'随堂练习已完成，可以回看本节或继续选题。'}</p>
    </div>
    <div className="actions">
      <Link className="text-link" to={lessonReturn(p,lesson,'example')}>回看例题</Link>
      <Link className="text-link" to={lessonReturn(p,lesson)}>回到本节</Link>
      {current&&done?<button className="btn primary" disabled={saving} onClick={()=>void finish()}>
        {next?'读完并继续 · '+next.title:'读完并查看全程进度'}<ArrowRight/></button>:
        <Link className="btn" to={lesson.guided&&!current?'/course':'/custom?topic='+lesson.topic}>{lesson.guided&&!current?'回到复习目录':'再选几题'}<ArrowRight/></Link>}
    </div>
  </section>
}

export function Report({r,go}:{r:Run,go:(n:number)=>void}){
  const {data,t,train,begin,p}=useRoom()
  const all=r.items,earned=earnedSum(all),total=pointsSum(all)
  const correct=all.filter(complete).length
  const marked=all.filter(i=>i.flag)
  const [tab,show]=useState('全部')
  const filters:Record<string,(i:Item)=>boolean>={'全部':()=>true,'失分':i=>scored(i)&&!complete(i),'标记':i=>i.flag,'未作答':i=>!answered(i),'待自评':i=>!scored(i)}
  const visible=all.map((item,j)=>({item,j})).filter(v=>filters[tab](v.item))
  const lost=all.filter(i=>scored(i)&&!complete(i))
  const pending=all.findIndex(i=>!scored(i)),done=pending<0
  const pointsLeft=pointsSum(all.filter(i=>!scored(i)))
  const missed=all.filter(i=>!answered(i)).length
  const time=duration(((r.handed??Date.now())-r.created)/1000)
  const subjectRows=data.subjects.map(s=>({name:subjectName(s,t),items:all.filter(i=>data.byId.get(i.qid)!.chapter.startsWith(s))})).filter(v=>v.items.length)
  const chapterLoss=data.chapters.map(c=>({c,qs:lost.filter(i=>data.byId.get(i.qid)!.chapter===c.id)})).filter(v=>v.qs.length)
    .map(v=>({...v,value:pointsSum(v.qs)-earnedSum(v.qs)})).sort((a,b)=>b.value-a.value)
  return <div className="report">
    <div className="page-head">
      <div className="heading"><div className="eyebrow">{done?'成绩单':'评分进度'}　·　{r.expired?'到时交卷':showTime(r.handed??r.updated)+' 交卷'}</div><h1>{r.title}</h1></div>
      <div className="actions">
        {p.today&&activeDay(p)?.run===r.id&&<Link to={'/study/today?topic='+p.today.topic} className="btn small">回到今日一课</Link>}
        <SaveSet title={r.title} items={r.items} minutes={r.deadline?Math.floor((r.deadline-r.created)/60000):0} label="保存整份题单"/>
        <Share run={r}/>
        <Link to={'/print/'+r.id+'/answers'} className="btn small"><Printer/>打印解析</Link>
        {!done?<button className="btn primary" onClick={()=>go(pending)}>继续自评 <ArrowRight/></button>:
          <button className="btn" onClick={()=>go(0)}>逐题复盘 <ArrowRight/></button>}
      </div>
    </div>
    <section className="surface score-panel">
      <div className="score-main"><span>{done?'本卷得分':'已评得分'}</span><strong>{earned} <small>/ {total}</small></strong></div>
      <div><span>全对题数</span><b>{correct} <small>/ {all.length}</small></b></div>
      <div><span>失分题</span><b>{lost.length}</b></div>
      <div><span>未作答</span><b>{missed}</b></div>
      <div><span>作答用时</span><b>{time}</b></div>
    </section>
    {!done&&<div className="info-copy amber">{pointsLeft} 分尚未评定。完成所有题目的自评后，再查看完整得分。</div>}
    {r.lesson&&<LessonResult lesson={r.lesson} done={done} missed={lost.length>0}/>}
    {done&&!r.lesson&&<div className="report-path">
      <Link to={'/path?run='+r.id} className="btn primary"><Route/>查看本卷复习路线 <ArrowRight/></Link>
      <span className="meta">{r.mode==='diagnosis'?'每章只抽一道基础题，结果仅用于选起点。':lost.length||marked.length?'按本卷失分和标记题定位到讲义、例题与练习。':'逐章检查能否独立写出完整过程。'}</span>
    </div>}
    <div className="report-columns">
      <div className="surface pad">
        <Section title="逐题结果" meta="点击题目查看解析或调整分数"/>
        <div className="actions result-filter" role="group" aria-label="按结果筛选">{Object.entries(filters).map(([k,f])=>{
          const n=all.filter(f).length
          return <button key={k} className={cx('pill',tab===k&&'on')} aria-pressed={tab===k} onClick={()=>show(k)} disabled={!n}>{k} {n}</button>
        })}</div>
        <div className="result-list">{visible.map(({item:i,j})=>{
          const q=data.byId.get(i.qid)!
          return <button key={i.qid} className="result-row" onClick={()=>go(j)}>
            <span className="num">{j+1}</span><span className="tiny-tag">{kinds[q.kind]}</span>
            <span className="result-title">{q.focus?.title??titleOf(q.topic)}<small>{i.flag&&<><Flag fill="currentColor"/>已标记 · </>}{q.paper||q.personal?origin(q):q.focus?titleOf(q.topic):chapterName(q.chapter)}</small></span>
            <span className="meta reason">{i.reason??(i.mark==='self'?'自评':!answered(i)?'未作答':'')}</span>
            <span className={cx('earned',complete(i)?'mint':'amber')}>{scored(i)?i.earned+' / '+i.points:'待自评'}</span>
            <ArrowRight/>
          </button>
        })}</div>
      </div>
      <aside className="stack">
        <div className="surface pad stack">
          <h3>按科目看得分</h3>
          {subjectRows.map(v=><div className="subject-ratio" key={v.name}>
            <div className="between"><span>{v.name}</span><b>{earnedSum(v.items)} / {pointsSum(v.items)}</b></div>
            <div className="read-bar"><span style={{width:ratio(earnedSum(v.items),pointsSum(v.items))}}/></div>
          </div>)}
          <p className="meta">{all.some(i=>i.mark==='self')?'成绩包含自行评定的分数，仅供复习参考。':'按当前作答和参考答案核对，支持逐题调整。'}</p>
        </div>
        {(lost.length>0||marked.length>0)&&<div className="surface pad stack">
          <h3>优先复习</h3>
          <div>{chapterLoss.slice(0,5).map(({c,value})=><Link key={c.id} className="loss-link" to={'/chapter/'+c.id}><span>{c.title}</span><small>失 {value} 分</small></Link>)}</div>
          {lost.length>0&&<button className="btn primary" onClick={()=>train(lost.map(i=>data.byId.get(i.qid)!),names[t]+' · 本卷错题重练','retry')}><RotateCcw/>重练本卷错题 ({lost.length})</button>}
          {lost.length>0&&<SaveSet cls="btn" title={r.title+' · 失分题'} items={lost} label="失分题存为题单"/>}
          {marked.length>0&&<button className="btn" onClick={()=>train(marked.map(i=>data.byId.get(i.qid)!),names[t]+' · 标记题重练','retry')}><Flag/>重练标记题 ({marked.length})</button>}
          {marked.length>0&&<p className="meta">标记题在评分后收入错题本，满分题仍按满分统计。</p>}
          {done&&r.lesson&&<Link to={'/path?run='+r.id} className="text-link">查看本卷复习路线 <ArrowRight/></Link>}
          <Link to="/review" className="text-link">查看错题本 <ArrowRight/></Link>
        </div>}
        <div className="surface pad stack">
          {r.mix&&<Link to={'/custom?repeat='+r.id} className="btn"><RefreshCw/>按原条件换一组</Link>}
          {r.pattern&&<Link to={'/blueprints?repeat='+r.id} className="btn"><RefreshCw/>按相同范围再组一套</Link>}
          <button className="btn" onClick={()=>begin(practiceMode(r.mode)?'practice':r.mode,r.title,all.map(i=>({qid:i.qid,points:i.points})),0,r.year)}><RefreshCw/>原卷重做 · 不限时</button>
          <Link to={'/print/'+r.id+'/paper'} className="btn"><Printer/>空白题册</Link>
          <Link to={'/print/'+r.id+'/sheet'} className="btn"><FilePenLine/>答题卡</Link>
          <Link to="/records" className="text-link">学习记录 <ArrowRight/></Link>
        </div>
      </aside>
    </div>
  </div>
}
