import {Link,useParams} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,FlaskConical,Layers3,ListOrdered,PenLine,Printer,RotateCcw,TriangleAlert} from 'lucide-react'
import {HoldLink} from '../ui/StudyHold'
import {useRoom} from '../ui/Room'
import {Add,Crumbs,cx,Empty,Missing,More,PageHead,QLink,ReadingSize,SearchBox,Section,Star} from '../ui/Kit'
import {Subjects,ChapterSelect,useSubjectFilter} from '../ui/Filters'
import {Rich} from '../ui/Math'
import {names,stages,subjectName,scopeName,type Method,type Question} from '../core/model'
import {titleOf} from '../core/library'
import {exercisesOf,methodChapter,methodMatches,methodOf,methodPapers,methodsFor,progressOf} from '../core/methods'
import {chapterName} from '../core/chapters'
import {complete,statusTitle} from '../core/run'
import {relatedLabs} from '../labs/catalog'

function Card({unit:m}:{unit:Method}){
  const {h}=useRoom()
  const p=progressOf(m,h)
  return <Link to={'/methods/'+m.id} className="surface method-card">
    <div className="between">
      <span className="meta">{chapterName(methodChapter(m))}</span>
      <span className={cx('meta',p.retry.length?'amber':p.reviewed>0&&'mint')}>{p.retry.length?'错题 '+p.retry.length:p.full===3?'最近均满分':'已评 '+p.reviewed+'/3'}</span>
    </div>
    <div className="between"><h3>{m.title}</h3><ChevronRight/></div>
    <ol>{exercisesOf(m).map(({id,focus},i)=>{
      const v=p.scores[i]
      return <li key={id}>
        <span className={cx(v&&(complete(v.latest.i)?'passed':'again'))}>{v&&complete(v.latest.i)?<Check/>:i+1}</span>
        {focus!.title}
      </li>
    })}</ol>
  </Link>
}

export function Methods(){
  const {data,h,t}=useRoom()
  const f=useSubjectFilter()
  const search=f.params.get('q')??'',status=f.params.get('status')??''
  const all=methodsFor(t)
  const reviewed=all.reduce((a,m)=>a+progressOf(m,h).reviewed,0)
  const shown=all.filter(m=>(!f.subject||m.subject===f.subject)&&(f.topic?m.topics.includes(f.topic):!f.chapter||methodChapter(m)===f.chapter)&&methodMatches(m,h,status,search))
  const clear=()=>f.set({subject:'',chapter:'',topic:'',status:'',q:''})
  const recent=h.recent.find(r=>r.mode==='practice'&&r.state!=='done'&&shown.some(m=>m.items.length===r.items.length&&m.items.every((id,i)=>id===r.items[i].qid)))
  return <>
    <Crumbs items={[[ '专项练习','/practice'],'大题专题']}/>
    <PageHead title="大题专题" sub={names[t]+' · '+all.length+' 组，每组从起步到综合练 3 题。已评分 '+reviewed+' / '+all.length*3+' 题。'}>
      <Link className="btn" to="/practice?source=method"><ListOrdered/>按题目筛选</Link>
    </PageHead>
    <div className="method-filters">
      <Subjects f={f}/>
      <div className="actions">
        <ChapterSelect f={f}/>
        <select value={status} onChange={e=>f.set({status:e.target.value})} aria-label="专题进度">
          <option value="">全部进度</option><option value="fresh">含未练题</option>
          <option value="retry">含错题</option><option value="full">最近均满分</option>
        </select>
        <SearchBox value={search} onChange={q=>f.set({q})} placeholder="搜索专题、考点或题干"/>
      </div>
    </div>
    {f.topic&&<div className="actions method-limit">涉及 {titleOf(f.topic)} 的专题<button className="text-link accent" onClick={()=>f.set({chapter:'',topic:''})}>移除限制</button></div>}
    {recent&&<Link className="method-resume" to={'/run/'+recent.id}><span><b>{statusTitle(recent)}</b>　{recent.title}</span><strong>继续 <ArrowRight/></strong></Link>}
    {shown.length?data.subjects.map(s=>{
      const sub=shown.filter(m=>m.subject===s)
      return sub.length>0&&<section className="method-group" key={s}>
        <Section title={subjectName(s,t)} meta={sub.length+' 组 · '+sub.length*3+' 题'}/>
        <div className="grid cols3">{sub.map(m=><Card unit={m} key={m.id}/>)}</div>
      </section>
    }):<Empty title="这个范围内没有符合条件的专题"><button className="btn" onClick={clear}>清除筛选</button></Empty>}
  </>
}

function Exercise({q}:{q:Question}){
  const {h,data}=useRoom()
  const hold=data.holds.get(q.id)
  if(hold)return <article className="method-exercise between wrap"><span>正在考试，交卷后可练本题</span><HoldLink hold={hold}/></article>
  const v=h.reviews.get(q.id)
  const f=q.focus!
  return <article className="method-exercise" data-stage={f.stage}>
    <div className="method-title">
      <span>{stages[f.stage]}</span>
      <h3><Link to={'/question/'+q.id}>{f.title}</Link></h3>
      <Star kind="question" id={q.id}/><Add id={q.id}/>
    </div>
    <p><Rich s={q.prompt}/></p>
    <div className="between wrap">
      {v?<Link className={cx('text-link',complete(v.latest.i)?'mint':'amber')} to={'/run/'+v.latest.r.id+'?at='+v.latest.index}>上次 {v.latest.i.earned} / {v.latest.i.points} 分 <ArrowUpRight/></Link>:<span className="meta">12 分 · {q.steps.length} 个评分步骤</span>}
      <Link className="btn small" to={'/question/'+q.id}>单题练习 <ArrowRight/></Link>
    </div>
  </article>
}
export function MethodPage(){
  const {id=''}=useParams(),{data,h,t,train}=useRoom()
  const m=methodOf(t,id)
  if(!m)return <Missing title="当前卷种没有这个专题"><Link to="/methods" className="btn">返回大题专题</Link></Missing>
  const chapter=methodChapter(m)
  const papers=methodPapers(m,data)
  const all=exercisesOf(m)
  const qs=all.filter(q=>!data.holds.has(q.id))
  const stats=progressOf(m,h)
  const {reviewed}=stats,retry=stats.retry.filter(id=>!data.holds.has(id)),fresh=stats.fresh.filter(id=>!data.holds.has(id))
  const action=qs.length===3?'三题连练':qs.length?'练其余 '+qs.length+' 题':'交卷后可练'
  const recent=h.recent.find(r=>r.mode==='practice'&&r.state!=='done'&&r.items.length===all.length&&qs.length===all.length&&all.every((q,i)=>r.items[i].qid===q.id))
  const next=methodsFor(t).find(v=>v.subject===m.subject&&v.id>m.id)
  const labs=[...new Map(m.topics.flatMap(tp=>relatedLabs(t,tp)).map(l=>[l.id,l])).values()].slice(0,4)
  const start=()=>void train(qs,m.title+' · '+action)
  return <>
    <div className="reader-head">
      <Crumbs items={[[ '大题专题','/methods'],[subjectName(m.subject,t),'/methods?subject='+m.subject],chapterName(chapter)]}/>
      <ReadingSize/>
    </div>
    <PageHead title={m.title} sub={<>{scopeName(m.scope)}　·　3 道原创解答题，共 36 分。按步骤自评，分值供练习参考。</>}>
      <Link to={'/print/method-'+m.id+'/paper'} className="btn"><Printer/>打印本组</Link>
      {recent?<Link className="btn primary" to={'/run/'+recent.id}>继续{recent.state==='grading'?'评分':'作答'}<ArrowRight/></Link>:<button className="btn primary" disabled={!qs.length} onClick={start}><PenLine/>{action}</button>}
    </PageHead>
    <div className="study-columns method-page">
      <div className="stack">
        <section className="surface pad method-guide">
          <div className="row"><Layers3/><h2>怎样下手</h2></div>
          <p><Rich s={m.cue}/></p>
          <ol>{m.guide.map(([label,s],i)=><li key={label}><span>{String(i+1).padStart(2,'0')}</span><div><h3>{label}</h3><p><Rich s={s}/></p></div></li>)}</ol>
          <div className="trap"><TriangleAlert/><p><Rich s={m.trap}/></p></div>
        </section>
        <section className="surface pad method-tasks">
          <Section title="由浅入深" meta={'已评分 '+reviewed+'/3'}/>
          {all.map(q=><Exercise q={q} key={q.id}/>)}
          <div className="actions">
            <button disabled={!qs.length} onClick={start} className="btn primary"><PenLine/>{recent?'另开一组':action}</button>
            {fresh.length>0&&fresh.length<qs.length&&<button className="btn" onClick={()=>train(qs.filter(q=>fresh.includes(q.id)),m.title+' · 未练题')}>只练未做的 {fresh.length} 题</button>}
            {retry.length>0&&<button className="btn" onClick={()=>train(qs.filter(q=>retry.includes(q.id)),m.title+' · 错题重练','retry')}><RotateCcw/>重练 {retry.length} 道错题</button>}
          </div>
        </section>
        {papers.length>0&&<section className="surface pad method-annual">
          <Section title="关联真题" meta="按考点关联"/>
          {papers.map(q=><QLink q={q} key={q.id} compact/>)}
        </section>}
        <div className="between wrap method-end">
          <Link className="text-link" to="/methods">全部专题</Link>
          {next&&<More to={'/methods/'+next.id}>下一组 · {next.title}</More>}
        </div>
      </div>
      <aside className="stack">
        <div className="surface side-links">
          <h3><BookOpen/>回到考点</h3>
          {m.topics.map(topic=><Link to={'/topic/'+topic} key={topic}>{titleOf(topic)}<ChevronRight/></Link>)}
        </div>
        {labs.length>0&&<div className="surface side-links">
          <h3><FlaskConical/>相关实验与计算</h3>
          {labs.map(l=><Link key={l.id} to={'/lab/'+l.id}>{l.title}<ArrowUpRight/></Link>)}
        </div>}
        <div className="surface side-links">
          <h3><Printer/>纸上练习</h3>
          <Link to={'/print/method-'+m.id+'/sheet'}>答题卡<ArrowUpRight/></Link>
          <Link to={'/print/method-'+m.id+'/answers'}>分步解析<ArrowUpRight/></Link>
          <p>单独打印或查看解析不会写入成绩。</p>
        </div>
      </aside>
    </div>
  </>
}
