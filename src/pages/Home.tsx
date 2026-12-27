import {draftTime} from '../core/history'
import {Link,useSearchParams} from 'react-router-dom'
import {lazy,Suspense,useEffect,useRef} from 'react'
import {ArrowRight,ArrowUpRight,Bookmark,BookMarked,BookOpen,BookOpenCheck,CalendarDays,Check,ChevronRight,Clock3,FilePenLine,FolderOpen,Layers3,LibraryBig,LockKeyhole,PenLine,Route,Search,SlidersHorizontal,SquareFunction,Timer} from 'lucide-react'
import {useInstalledUpdate} from '../ui/useInstalledUpdate'
import {useRoom} from '../ui/Room'
import {cx,More,SubjectArt} from '../ui/Kit'
import {subjectName} from '../core/model'
import {DailySpot} from '../ui/Daily'
import {statusTitle} from '../core/run'
import {localDay} from '../core/history'
import {hasHidden,isHidden} from '../core/select'
import {topicIndex} from '../core/library'
import {courseLink,courseProgress} from '../core/course'
import {openingOf,resourcesLink} from '../core/readings'
import {website,withExams} from '../core/edition'

const AgendaCount=lazy(()=>import('../ui/AgendaCount'))
const quick=[
  [Route,'复习路线','/path'],[SquareFunction,'公式速查','/tables'],[BookOpenCheck,'考点自测','/flash'],
  [Layers3,'大题专题','/methods'],[Timer,'全真模拟','/mock'],
  website?[FolderOpen,'学习资源','/resources'] as const:[LibraryBig,'教材书架','/books'] as const
] as const
const number=(v:number)=>String(v).padStart(2,'0')

function Directory(){
  const {data,t,note,p}=useRoom()
  const [params,choose]=useSearchParams()
  const line=params.get('chapter')??(p.course&&!p.course.end?data.topicsMap.get(p.course.at)?.chapter:undefined)
  const active=data.chapters.find(c=>c.id===line)??data.chapters[0]
  const chapters=data.chapters.filter(c=>c.subject===active.subject)
  const topics=data.topics.filter(tp=>tp.chapter===active.id)
  const scroll=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const nav=scroll.current,el=nav?.querySelector<HTMLElement>('[aria-pressed=true]')
    if(nav&&el&&(el.offsetTop<nav.scrollTop||el.offsetTop+el.offsetHeight>nav.scrollTop+nav.clientHeight))nav.scrollTop=el.offsetTop
  },[active])
  const pick=(chapter:string)=>choose({chapter},{replace:true})
  const subject=active.subject
  return <section className="hub-directory" aria-label="按章查找考点">
    <div className="hub-line">
      <div><h1>考点目录</h1><span>{data.chapters.length} 章 · {data.topics.length} 个考点</span></div>
      <More to="/study">完整知识库</More>
    </div>
    <div className="hub-book surface">
      <div className="hub-subjects">
        <div role="group" aria-label="按科目查找">{data.subjects.map(s=>
          <button key={s} aria-pressed={subject===s} onClick={()=>pick(data.chapters.find(c=>c.subject===s)!.id)}>
            <span className="subject-long">{subjectName(s,t)}</span>
            <span className="subject-short">{s==='p'?'概率统计':subjectName(s,t)}</span>
            <small>{data.topics.filter(v=>v.chapter.startsWith(s)).length}</small>
          </button>)}</div>
        <Link className="text-link" to="/scope">考试范围<ArrowUpRight/></Link>
      </div>
      <div className="hub-content">
        <div className="hub-chapters" ref={scroll} role="group" aria-label="选择章节">
          {chapters.map((c,i)=><button key={c.id} aria-pressed={c===active} onClick={()=>pick(c.id)}>
            <small>{number(i+1)}</small><span>{c.title}</span><ChevronRight/>
          </button>)}
        </div>
        <div className="hub-topic-list" key={active.id}>
          <label className="choose-chapter">切换章节
            <select value={active.id} onChange={e=>pick(e.target.value)}>
              {chapters.map((c,i)=><option key={c.id} value={c.id}>{number(i+1)}　{c.title}</option>)}
            </select>
          </label>
          <div className="hub-chapter">
            <div><Link to={'/chapter/'+active.id}><h2>{active.title}</h2><ArrowUpRight/></Link>
              <p>{active.goal}</p></div>
            <SubjectArt s={subject}/>
          </div>
          <div className="hub-topic-grid" style={{gridTemplateRows:'repeat('+Math.ceil(topics.length/2)+',auto)'}}>
            {topics.map((tp,i)=>{
              const read=note('topic',tp.id)?.read
              return <Link key={tp.id} to={'/topic/'+tp.id} title={tp.title+(read?' · 已读':'')}>
                {read?<Check aria-label="已读"/>:<span>{number(i+1)}</span>}<b>{tp.title}</b>
              </Link>
            })}
          </div>
          {topics.length<14&&<Link className="hub-question" to={resourcesLink(active.id)}>
            <span>本章一问<ArrowUpRight/></span><b>{openingOf(active.id).title}</b>
          </Link>}
          <div className="hub-foot">
            <Link to={'/chapter/'+active.id}><BookOpen/>本章导读</Link>
            <Link to={'/custom?chapter='+active.id}><PenLine/>练本章</Link>
            <Link to={'/study/figures?chapter='+active.id}>看图解<ChevronRight/></Link>
          </div>
        </div>
      </div>
    </div>
  </section>
}

function HomeCourse(){
  const {data,t,p,h,loaded}=useRoom()
  const {current,total,count,action,pos,unit}=courseProgress(data,h,p)
  return <section className="surface hub-course" aria-label="全程复习书签" aria-busy={!loaded}>
    <div className="hub-panel-header"><h2><Link to="/course">全程复习</Link></h2><More to="/course">课程目录</More></div>
    <div className="hub-current">
      {loaded?<div><span>{subjectName(unit.chapter.subject,t)}　/　第 {pos+1} 节</span>
        <h3>{current.title}</h3></div>:<div><span>复习书签</span><h3>正在读取进度…</h3></div>}
      <svg width="69" height="69" viewBox="0 0 74 74" aria-hidden="true">
        <circle cx="37" cy="37" r="30" fill="none" stroke="var(--line2)" strokeWidth="4"/>
        <circle cx="37" cy="37" r="30" fill="none" stroke="currentColor" strokeWidth="4" pathLength="100" strokeDasharray={count*100/total+' 100'} transform="rotate(-90 37 37)"/>
        <text x="37" y="42" textAnchor="middle" fill="currentColor" fontSize="15" fontWeight="600">{loaded?Math.floor(count*100/total)+'%':'…'}</text>
      </svg>
    </div>
    <div className="between">
      {loaded?<Link className="btn primary" to={courseLink(current.id)}>{action}<ArrowRight/></Link>:
        <button className="btn primary" type="button" disabled>读取中…</button>}
      <span>{loaded?'已读 '+count+' / '+total:'共 '+total} 节</span>
    </div>
  </section>
}

function HomeYears(){
  const {data,loading}=useRoom()
  return <section className="surface hub-papers">
    <div className="hub-panel-header"><h2><Link to="/papers">历年真题</Link></h2>
      <More to="/papers">全部年份</More>
    </div>
    {data.hasPapers?<><div className="home-caption">
      <span>{data.years.length} 年 · {data.annual.length.toLocaleString('en-US')} 题</span><span><i className="gold-dot"/> 2027 回忆版</span>
    </div>
      <div className="home-years">{data.years.slice(0,8).map(y=>{
        const locked=data.reserved.includes(y)
        return <Link to={'/paper/'+y} key={y} title={y+(locked?' · 已保留':y===2027?' · 回忆版':' 年真题')} className={cx(locked&&'reserved')}>
          {y}{locked?<LockKeyhole/>:y===2027?<sup title="回忆版"/>:null}
        </Link>
      })}</div>
      <div className="hub-year-links"><Link to="/papers/solutions">分步解析</Link><Link to="/papers/solutions?view=pairs">跨年对照</Link><Link to="/papers/distribution">考点分布</Link></div>
    </>:<Link className="home-no-local" to="/papers">{loading?'正在读取历年真题':website&&!withExams?'通用版未附历年题面':'真题未加载，查看资料说明'}<ArrowRight/></Link>}
  </section>
}
function HomePractice(){
  const {p,data}=useRoom()
  const chosen=p.tray.filter(id=>!isHidden(id,p.reserved)&&!data.holds.has(id)&&data.byId.has(id)).length
  return <section className="surface hub-practice">
    <div className="hub-panel-header"><h2><Link to="/custom">自定义练习</Link></h2><More to="/practice">全部题库</More></div>
    <p>{data.hasPapers?'历年真题与 ':''}{data.original.length} 道原创题。<Link to="/mine" className="accent">自己录题</Link>　<Link to="/sets" className="accent">我的题单</Link></p>
    <div className="hub-modes">
      <Link className="btn" to="/custom"><SlidersHorizontal/>按条件选题</Link>
      <Link className="btn" to="/build"><FilePenLine/>手动组卷{chosen?' ('+chosen+')':''}</Link>
    </div>
  </section>
}
export default function Home(){
  const {openSearch,t,h,p,data}=useRoom()
  const worker=useInstalledUpdate()
  const mistakes=h.mistakes.filter(v=>data.byId.has(v.id)&&!data.holds.has(v.id)&&!isHidden(v.id,p.reserved))
  const recent=h.recent.find(r=>!hasHidden(r,p.reserved)&&r.state!=='done'&&r.items.every(i=>data.byId.has(i.qid)))
  const draft=[...h.marks.values()].filter(n=>n.kind==='question'&&draftTime(n)&&!data.holds.has(n.id)&&!isHidden(n.id,p.reserved)&&data.byId.has(n.id)).sort((a,b)=>draftTime(b)-draftTime(a))[0]
  const resume=draft&&draftTime(draft)>=(recent?.updated??0)?draft:undefined
  const last=Array.from(h.marks.values()).filter(n=>n.kind==='topic'&&n.seen&&topicIndex.has(n.id)).sort((a,b)=>b.seen!-a.seen!)[0]
  const today=h.trials.filter(x=>!hasHidden(x.r,p.reserved)&&localDay(x.time)===localDay(Date.now())).length
  return <div className="home hub">
    <div className="quickbar">
      <button className="global-query" onClick={()=>openSearch()}><Search/><span>搜索考点、公式或真题，试试“洛必达”或“2026-17”</span><kbd>Ctrl K</kbd></button>
      <Link className="btn home-agenda" to="/agenda"><CalendarDays/>复习日历
        {!!(h.marks.size||mistakes.length)&&<Suspense><AgendaCount/></Suspense>}
      </Link>
      <Link className="btn" to="/review"><BookMarked/>错题本{mistakes.length>0&&<span className="counter">{mistakes.length}</span>}</Link>
      <Link className="btn" to="/saved"><Bookmark/>我的收藏</Link>
    </div>
    {worker&&<div className="continue-strip" role="status">
      <div className="row"><strong>离线版有更新</strong><span>学习记录会保留</span></div>
      <Link className="text-link accent" to="/settings?tab=offline">查看更新<ArrowRight/></Link>
    </div>}
    {(resume||recent)&&<div className="continue-strip">
      <div className="row"><Clock3/>{resume?<><span>单题草稿</span><strong>{topicIndex.get(data.byId.get(resume.id)!.topic)?.title}</strong></>:recent?<><span>{statusTitle(recent)}</span><strong>{recent.title}</strong><span>第 {recent.cursor+1} / {recent.items.length} 题</span></>:<></>}</div>
      {today>0&&<span className="today">今天已练 {today} 题</span>}
      <Link className="text-link accent" to={resume?'/question/'+resume.id:'/run/'+recent!.id}>{resume?'继续这道题':recent?.state==='grading'?'继续自评':'继续作答'}<ArrowRight/></Link>
    </div>}

    <div className="hub-main" key={t}>
      <Directory/>
      <HomeCourse/>
      <div className="hub-mobile-links"><Link to="/papers">历年真题<ArrowRight/></Link><Link to="/custom">自定义练习<ArrowRight/></Link></div>
      <HomeYears/>
      <HomePractice/>
    </div>
    {last&&<div className="hub-recent"><Clock3/>最近查看过 <Link to={'/topic/'+last.id}>{topicIndex.get(last.id)?.title}<ArrowUpRight/></Link></div>}
    <div className="hub-line hub-more"><div><h2>复习工具</h2></div><More to="/labs">实验与工具</More></div>
    <div className="tool-shortcuts">{quick.map(([I,label,to])=><Link key={label} to={to}><I/>{label}</Link>)}</div>
    <DailySpot/>
  </div>
}
