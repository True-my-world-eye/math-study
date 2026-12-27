import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {ArrowRight,BookOpenCheck,CalendarDays,ChevronLeft,ChevronRight,Clock3,Shuffle} from 'lucide-react'
import {
  agendaUrl,batchSizes,canMix,dateText,labels,makeMix,midnight,mix,mixSize,nextText,readMix,
  readyOriginals,startRetry,type Mix,type Retry,type Schedule,type ShortTask,type Task
} from '../core/agenda'
import {futureDay,validDay} from '../core/checks'
import {chapterName} from '../core/chapters'
import {isExtended,titleOf} from '../core/library'
import {names} from '../core/model'
import {db} from '../core/store'
import {useAgenda} from '../ui/use-agenda'
import {useRoom} from '../ui/Room'
import {cx,Empty,Loading,PageHead} from '../ui/Kit'
import {ChapterSelect,Pager,Subjects,useSubjectFilter,type Filters} from '../ui/Filters'
import '../styles/agenda.css'

const Mixed=lazy(()=>import('./Mixed'))
const entries=Object.entries(labels)
const dow=['日','一','二','三','四','五','六']
const shortDay=(d:string)=>Number(d.slice(5,7))+'/'+Number(d.slice(8))
function Week({s,rows,date,f}:{s:Schedule,rows:Task[],date:string,f:Filters}){
  const day=f.params.get('week')??''
  const start=validDay(day)&&day>='1970-01-08'&&day<'9998'?day:date||s.today
  const days=Array.from({length:7},(_,i)=>futureDay(start,i))
  const years=start.slice(0,4)+(days[6].slice(0,4)===start.slice(0,4)?'':'–'+days[6].slice(0,4))
  const counts=days.map(d=>rows.filter(v=>v.day===d).length)
  const max=Math.max(...counts,1)
  const shift=(by:number)=>f.set({week:futureDay(start,by),day:date?futureDay(date,by):f.params.get('day')??''})
  return <section className="surface agenda-week" aria-label="七天复习安排">
    <div className="between wrap">
      <h2><CalendarDays/>{years} 年　{shortDay(start)} – {shortDay(days[6])}</h2>
      <div className="row">
        <button className="icon" aria-label="前七天" onClick={()=>shift(-7)}><ChevronLeft/></button>
        <button className="text-link" onClick={()=>f.set({week:'',day:s.today})}>今天</button>
        <button className="icon" aria-label="后七天" onClick={()=>shift(7)}><ChevronRight/></button>
      </div>
    </div>
    <div className="agenda-days">{days.map((d,i)=>{
      const weekday=dow[new Date(midnight(d)).getDay()],n=counts[i]
      return <button key={d} className={cx(d===s.today&&'current')} aria-pressed={date===d}
        aria-label={dateText(d)+' 周'+weekday+'，'+n+' 项'+(d===s.today?'，今天':'')}
        onClick={()=>f.set({week:start,day:date===d?'':d})}>
        <span>{d===s.today?'今天':'周'+weekday}</span>
        <strong>{shortDay(d)}</strong>
        <span className="agenda-hist"><i style={{height:n?Math.max(10,100*n/max)+'%':'0%'}}/></span>
        <b>{n||'–'}</b>
      </button>
    })}</div>
    <p className="meta">点日期看待复习项。逾期项在原日期显示。</p>
  </section>
}
function Row({v,s,start,attempt,busy}:{v:Task,s:Schedule,start:(m:Mix)=>void,attempt:(rows:Retry[])=>void,busy:boolean}){
  const locked=s.protectedStep.has(v.key),waiting=s.protectedStep.get(v.key)
  const q=v.kind==='mistake'||v.kind==='step'||v.kind==='change'?v.q:undefined
  const extra=q&&isExtended(q)
  const retry=v.kind==='mistake'?(v.resume||(v.draft?'/question/'+v.draft:'')):waiting
  const title=q&&!q.paper&&!q.focus?titleOf(v.topic)+' · '+v.title:v.title
  const study='/topic/'+v.topic+'?section=concept'
  const to=q?'/question/'+q.id+(v.kind==='step'?'?view=step':v.kind==='change'?'?view=change':''):v.kind==='formula'?'/formula/'+v.topic:study
  return <div className="agenda-row" data-task={v.kind}>
    <div className="agenda-when"><span className={cx(v.due&&'mint')}>{nextText(v,s.today)}</span>
      <span>{v.day<s.today?'已逾期':v.due?'已到期':v.day===s.today?'今天稍后':'待复习'}</span>
    </div>
    <div className="agenda-info">
      <span className="meta">{labels[v.kind]} · {chapterName(v.chapter)}{extra?' · 拓展题':''}</span>
      <h3>{title}</h3>
      <p className="meta">{v.previous}{locked&&' · 原题重做后再练'}</p>
    </div>
    {retry?<Link className="btn small" to={retry}>{retry.startsWith('/run/')?'继续练习':'继续草稿'}</Link>:
      locked?<span className="meta">先做原题</span>:
      !v.due?<Link className="text-link" to={to}>{v.kind==='change'?'看变式':v.kind==='step'?'看小问':q?'看原题':v.kind==='formula'?'看公式':'看讲解'}<ChevronRight/></Link>:
      v.kind==='mistake'?<button className="btn small" disabled={busy} onClick={()=>attempt([v])}>重做原题</button>:
      <button className="btn small" onClick={()=>start(makeMix([v],s))}>单独练<ChevronRight/></button>}
  </div>
}
function Board({s}:{s:Schedule}){
  const {t,report,data}=useRoom()
  const {search}=useLocation(),nav=useNavigate(),f=useSubjectFilter()
  const [page,move]=useState(1)
  const [size,setSize]=useState(5)
  const [busy,lock]=useState(false)
  const anchor=useRef<HTMLDivElement>(null)
  useEffect(()=>move(1),[search,t])
  const kind=f.params.get('kind')??'',when=f.params.get('day')??''
  const mode=entries.some(([k])=>k===kind)?kind:''
  const date=validDay(when)?when:''
  const all=when==='all'
  const matches=(v:Task)=>(!mode||mode===v.kind)&&(f.chapter?v.chapter===f.chapter:v.chapter.startsWith(f.subject))
  const planned=s.planned.filter(matches)
  const due=planned.filter(v=>v.due)
  const later=planned.filter(v=>!v.due&&v.day===s.today)
  const tasks=date?planned.filter(v=>v.day===date):all?planned:due
  const ready=due.filter((v):v is ShortTask=>canMix(v,s))
  const fresh=s.tasks.filter((v):v is ShortTask=>matches(v)&&!v.at&&canMix(v,s))
  const retries=readyOriginals(due,size)
  const held=due.filter(v=>s.protectedStep.has(v.key))
  const resume=due.filter(v=>v.kind==='mistake'&&(v.resume||v.draft))
  const start=(m:Mix)=>{if(m.items.length)nav(agendaUrl+search,{state:{agenda:m}})}
  const attempt=async(rows:Retry[])=>{
    if(busy)return
    lock(true)
    try{const run=await startRetry(db,data,rows);nav('/run/'+run.id)}
    catch(e){report(e)}
    finally{lock(false)}
  }
  const limit=9,n=Math.max(1,Math.min(page,Math.ceil(tasks.length/limit)))
  const next=planned.find(v=>!v.due)
  const filtered=f.subject||mode
  const reset=()=>f.set({kind:'',subject:'',chapter:'',topic:'',day:'',week:''})
  const period=date?(date.slice(0,4)===s.today.slice(0,4)?'':date.slice(0,4)+' 年 ')+dateText(date)+'的安排':all?'全部安排':'现在到期'
  const upcoming=()=>next&&f.set({day:next.day,week:''})
  return <div className="agenda">
    <PageHead title="复习日历" sub={names[t]+' · '+dateText(s.today)+'　已到期 '+due.length+' 项，今天稍后 '+later.length+' 项。'}>
      <Link className="btn" to="/study/today"><BookOpenCheck/>今日一课</Link>
      <Link className="btn" to="/review">错题本</Link>
    </PageHead>
    <div className="between wrap agenda-filters">
      <Subjects f={f}/>
      <div className="actions">
        {mode==='change'&&<Link className="text-link accent" to="/papers/solutions?view=changes">选变式<ChevronRight/></Link>}
        <ChapterSelect f={f}/>
        <select aria-label="复习类型" value={mode} onChange={e=>f.set({kind:e.target.value})}>
          <option value="">全部类型</option>
          {entries.map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select>
        {filtered&&<button className="text-link" onClick={reset}>清空筛选</button>}
      </div>
    </div>
    <div className="agenda-layout">
      <Week s={s} rows={planned} date={date} f={f}/>
      <aside className="surface pad agenda-plan">
        <h2><Shuffle/>今日混练</h2>
        <p className="sub">概念、找错、公式、真题小问和变式交替练。先做最早到期的，跳过会留在原计划。</p>
        <div className="between wrap">
          <label htmlFor="mix-size">每组最多</label>
          <select id="mix-size" value={size} onChange={e=>setSize(+e.target.value)}>{batchSizes.map(n=><option key={n} value={n}>{n} 项</option>)}</select>
        </div>
        {!!ready.length&&<button className="btn primary block agenda-start" onClick={()=>start(mix(ready,s,false,size))}>混练到期 {mixSize(ready,size)} 项<ArrowRight/></button>}
        {!!retries.length&&<button className={cx('btn block agenda-retry',!ready.length&&'primary')} disabled={busy} onClick={()=>void attempt(retries)}>重练原题 {retries.length} 道<ArrowRight/></button>}
        {!ready.length&&!retries.length&&<span className="meta">{due.length?'请先处理未完成的原题':'当前没有到期任务'}</span>}
        {!!fresh.length&&<button className={cx('btn block agenda-fresh',!due.length&&'primary')} onClick={()=>start(mix(fresh,s,true,size))}>选未练的 {mixSize(fresh,size)} 项<ArrowRight/></button>}
        {!!resume.length&&<button className="text-link accent" onClick={()=>f.set({day:'',kind:'mistake'})}>继续未完成原题 {resume.length} 道<ChevronRight/></button>}
        {!!held.length&&<p className="meta">有 {held.length} 项关联到期原题或草稿，先留给你独立重做。</p>}
        <details><summary>出题与复习规则</summary>
          <p>组题采用上方科目、章节和类型。日期只筛选清单。未练项目需单独选择，不补入到期组。</p>
          <p>概念、找错、小问和变式每天保留首次判断或求助。答对后按 1、3、7、14、30、60 天逐步延长，概念题需跨日做过两种问法。失误或求助，次日再练。</p>
          <p>忘记公式，10 分钟后再试。错题按评分或标记时间安排，跨日独立全对三次移出。原题独立作答并评分，混练不算卷面成绩。</p>
          <p>新题避开保留卷、考试中的题及对应同题。小问与变式按每日练习设置选新题，排除回忆版及拓展题。变式只从本卷做过的原题选新，同一原题的小问和变式分组练。</p>
        </details>
      </aside>
      <section className="agenda-list" ref={anchor}>
        <div className="between wrap">
          <h2>{period} <span className="meta">{tasks.length} 项</span></h2>
          <div className="actions">
            <button aria-pressed={!all&&!date} className={cx('pill',!all&&!date&&'on')} onClick={()=>f.set({day:'',week:''})}>现在到期</button>
            <button aria-pressed={all} className={cx('pill',all&&'on')} onClick={()=>f.set({day:'all',week:''})}>全部安排</button>
          </div>
        </div>
        {tasks.length?<><div className="surface">
          {tasks.slice((n-1)*limit,n*limit).map(v=><Row key={v.key} v={v} s={s} start={start} attempt={rows=>void attempt(rows)} busy={busy}/>)}
        </div><Pager size={limit} page={n} total={tasks.length} noun="项" onPage={p=>{move(p);anchor.current?.scrollIntoView()}}/></>:
          <div className="surface"><Empty title={date?'这一天没有待复习项':!planned.length?'还没有复习安排':'现在没有到期项'}>
            <p className="sub">{date?'换一天，或查看全部安排。':next?'下次复习在 '+nextText(next,s.today)+'。':filtered?'可以切换到其他章节或类型。':'练一组新题，系统会根据你的作答排出下一次复习。'}</p>
            {filtered?<button className="btn" onClick={reset}>查看全部范围</button>:
              next?<button className="btn" onClick={upcoming}><Clock3/>下一次复习</button>:<Link className="btn" to="/study">按章节学习</Link>}
          </Empty></div>}
        {!!tasks.length&&!all&&!date&&!!next&&<button className="text-link agenda-after" onClick={upcoming}><Clock3/>下一次复习　{nextText(next,s.today)}<ChevronRight/></button>}
      </section>
    </div>
  </div>
}
export default function Agenda(){
  const {state,search}=useLocation(),{loading}=useRoom()
  const s=useAgenda()
  if(loading)return <Loading/>
  if(!state?.agenda)return <Board s={s}/>
  const saved=readMix(state.agenda,s)
  if(!saved)return <div className="surface"><Empty title="请重新选题"><p className="sub">日期、卷种、题目或可练范围发生了变化。已保存的作答可在对应记录里查看。</p>
    <Link className="btn" replace to={agendaUrl+search}>返回复习日历</Link></Empty></div>
  return <Suspense fallback={<Loading/>}><Mixed s={s} {...saved}/></Suspense>
}
