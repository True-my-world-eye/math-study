import {Link,useLocation,useNavigate,useParams,useSearchParams} from 'react-router-dom'
import {useEffect,useMemo,useState,useRef} from 'react'
import {website} from '../core/edition'
import {ShelfPicker} from '../ui/ShelfPicker'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronDown,ChevronRight,Copy,Eye,FlaskConical,ListTree,Lightbulb,Maximize,Minimize,PenLine,TriangleAlert,Printer,Search} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {useFocusMode} from '../ui/Layout'
import {cx,Crumbs,Dialog,Missing,More,Section,Star,ReadingSize,Memo,QLink,Segments} from '../ui/Kit'
import {Rich,TopicMath} from '../ui/Math'
import {Concept,CheckConcept} from '../ui/Classroom'
import {ReplayLink} from '../ui/ReplayLink'
import {MethodLinks} from '../ui/MethodLinks'
import {PrincipleSection} from '../ui/Principle'
import {primaryOf,mainBooks} from '../core/primary'
import {principle} from '../core/principles'
import {printedFor} from '../core/printed'
import {mapLink,mapPath} from '../core/map-url'
import {RelatedReading} from '../ui/ChapterReading'
import {WorkbookLinks} from './Workbooks'
import {scopeName,subjectName,type Walk,type Topic} from '../core/model'
import {tablesOf,sheetLink} from '../core/reference'
import {relatedLabs} from '../labs/catalog'
import {bookLinks,pageUrl} from '../core/books'
import {practice,topicPractice} from '../core/practice'
import {topicIndex,hasTopic} from '../core/library'
import {chapterName} from '../core/chapters'
import {insightOf} from '../core/insights'
import {db} from '../core/store'
import {courseOrder,courseLink,catalogLink,setCoursePosition,courseReason,startLessonPractice,unfinishedLesson} from '../core/course'

export function CopyFormula({topic}:{topic:Pick<Topic,'formula'>}){
  const {message}=useRoom()
  const [manual,show]=useState(false)
  const copy=async()=>{
    try{await navigator.clipboard.writeText(topic.formula);message('已复制 LaTeX 公式')}
    catch{show(true)}
  }
  return <><button type="button" className="icon" title="复制 LaTeX" aria-label="复制 LaTeX" onClick={()=>void copy()}><Copy/></button>
    {manual&&<Dialog title="手动复制公式" close={()=>show(false)}>
      <div className="modal-copy stack"><p>浏览器未允许写入剪贴板。请选择下方的 LaTeX 代码复制。</p>
        <textarea data-focus readOnly rows={4} aria-label="LaTeX 代码" value={topic.formula} onFocus={e=>e.target.select()}/></div>
    </Dialog>}
  </>
}
type Depth='brief'|'read'|'full'
function initialDepth(guided=false):Depth{
  if(guided){
    try{const v=localStorage.getItem('room:courseDepth');return v==='brief'||v==='read'?v:'full'}catch{return 'full'}
  }
  try{const v=localStorage.getItem('room:depth');return v==='brief'||v==='full'?v:'read'}catch{return 'read'}
}
export function Example({id,walk,openAll}:{id:string,walk:Walk,openAll:boolean}){
  const [open,toggle]=useState(openAll),[hint,peek]=useState(openAll)
  const [count,set]=useState(openAll?walk.steps.length:0)
  const reveal=(n:number)=>{set(n);toggle(n>0);if(!n)peek(false)}
  return <div className="example-block">
    <div className="between wrap"><h2>例题</h2>
      <div className="actions">
        {!open&&<button className="text-link" onClick={()=>peek(!hint)} aria-expanded={hint}><Lightbulb/>{hint?'收起提示':'给我提示'}</button>}
        <button className="text-link" onClick={()=>reveal(open?0:walk.steps.length)} aria-expanded={open}>{open?'收起解法':'查看解法'}<ChevronDown className={cx(open&&'flip')}/></button>
      </div>
    </div>
    <p className="worked-prompt"><Rich s={walk.prompt}/></p>
    {hint&&<div className="worked-hint"><Lightbulb/><p><Rich s={walk.hint}/></p></div>}
    {open&&<div className="example-solve">
      {walk.steps.slice(0,count).map((step,i)=><div className="worked-line" key={i}><span>{i+1}</span><p><Rich s={step}/></p></div>)}
      {count===walk.steps.length&&<div className="worked-summary"><Rich s={walk.takeaway}/>{walk.replay&&<ReplayLink id={id} config={walk.replay} walk/>}</div>}
    </div>}
    {count<walk.steps.length&&<div className="actions step-controls">
      <button className="text-link" onClick={()=>reveal(count+1)}>{count?'下一步':'分步看解法'} <ArrowRight/></button>
      {count>0?<><span className="meta">{count} / {walk.steps.length}</span><button className="text-link" onClick={()=>reveal(walk.steps.length)}>展开余下步骤</button></>:null}
    </div>}
  </div>
}
export function InsightPanel({id,full}:{id:string,full:boolean}){
  const x=insightOf(id)
  const [open,expand]=useState(full)
  const [visible,toggle]=useState(false)
  if(!x)return null
  return <section className="insight">
    <button className="insight-toggle" onClick={()=>expand(!open)} aria-expanded={open}>
      <span>{x.title}</span><small>{open?'收起':'展开推导'}<ChevronDown className={cx(open&&'flip')}/></small>
    </button>
    {open&&<div className="insight-body">
      {x.body.map((s,i)=>s.startsWith('=')?<div className="deduction" key={i}><TopicMath s={s.slice(1)}/></div>:<p key={i}><Rich s={s}/></p>)}
      <div className="insight-check">
        <div className="between wrap"><h3>再想一步</h3><button onClick={()=>toggle(!visible)} aria-expanded={visible} className="text-link accent">{visible?'收起答案':'核对思路'}<ChevronDown className={cx(visible&&'flip')}/></button></div>
        <p><Rich s={x.question}/></p>
        {visible&&<p className="insight-answer"><Rich s={x.answer}/></p>}
      </div>
    </div>}
  </section>
}
// Store only the expanded supplement's viewport offset for a direct return
// from another book. No keywords, personal notes or file handles are stored.
const bookReturns=new Map<string,number>()
const sectionSelectors=new Map([
  ['concept','.concept'],['pitfall','.trap'],['book','.principle'],['more','.reader-supplement'],['diagram','.example-figure'],['check','.concept-test'],
  ['why','.insight'],['example','.example-block'],['tasks','.lesson-practice'],['papers','.lesson-papers']
])
// A lazy figure and the math fonts above a target may change its position.
// Realign only during navigation. Any deliberate input returns control immediately.
function useLessonJump(id:string,section:string|null,restore?:number,bookOffset?:number){
  const root=useRef<HTMLElement>(null),{key}=useLocation()
  useEffect(()=>{
    const page=root.current,selector=sectionSelectors.get(bookOffset!==undefined?'more':section??'')
    if(!page||!selector&&restore===undefined)return
    const el=selector?page.querySelector<HTMLElement>(selector):page
    if(!el)return
    let frame=0,stopped=false,timer=0
    const events=['pointerdown','keydown','wheel','touchstart']
    const stop=()=>{
      stopped=true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      watch.disconnect()
      for(const e of events)window.removeEventListener(e,stop,true)
    }
    const align=()=>{
      if(!stopped){
        cancelAnimationFrame(frame)
        frame=requestAnimationFrame(()=>{
          if(stopped||!el.isConnected)return
          if(bookOffset!==undefined)window.scrollBy({top:el.getBoundingClientRect().top-bookOffset,behavior:'instant'})
          else if(restore!==undefined)window.scrollTo({top:restore,behavior:'instant'})
          else el.scrollIntoView({block:'start',behavior:'instant'})
          if(!page.querySelector('.example-figure [data-diagram-pending]'))stop()
        })
      }
    }
    const settled=()=>void document.fonts.ready.then(align)
    const watch=new MutationObserver(settled)
    const figure=page.querySelector('.example-figure')
    if(figure&&figure.querySelector('[data-diagram-pending]'))watch.observe(figure,{childList:true,subtree:true})
    for(const e of events)window.addEventListener(e,stop,{capture:true,passive:true})
    timer=window.setTimeout(stop,4000)
    settled()
    return stop
  },[id,section,key,restore,bookOffset])
  return root
}
function LessonContents({tp}:{tp:Topic}){
  const {data,t,note,save,message,h,p,report,loaded,openSearch}=useRoom()
  const nav=useNavigate()
  const [params,changeParams]=useSearchParams()
  const {state,key}=useLocation()
  const returnMap=typeof state?.returnMap==='string'&&state.returnMap.startsWith(mapPath+'?')?state.returnMap:null
  const guided=params.get('course')==='1'
  const [saving,busy]=useState(false)
  const id=tp.id
  const c=data.chapters.find(ch=>ch.id===tp.chapter)!
  const ordered=courseOrder(data),unit=ordered.unitOf(id)
  const items=guided?unit.topics:data.topics.filter(v=>v.chapter===c.id)
  const series=guided?ordered.topics:data.topics
  const position=series.indexOf(tp)
  const prev=series[position-1],next=series[position+1]
  const view=(target:string)=>guided?courseLink(target):'/topic/'+target
  const finish=async()=>{
    if(saving)return
    busy(true)
    try{nav(await setCoursePosition(db,data,id,true))}
    catch(e){report(e)}
    finally{busy(false)}
  }
  useEffect(()=>{
    if(!guided||!loaded)return
    void setCoursePosition(db,data,id).catch(report)
  },[guided,id,t,loaded,report])
  const matched=practice(data).byTag.get(id)??[]
  const original=data.original.filter(q=>!data.holds.has(q.id)&&q.topic===id&&!q.focus)
  const related=data.bank.filter(q=>q.paper&&hasTopic(q,id)).sort((a,b)=>b.paper!.year-a.paper!.year||a.paper!.no-b.paper!.no)
  const section=params.get('section')
  const marker=state?.resume
  const returning=!guided&&marker?.track===t&&!p.course?.end&&p.course?.at===marker.id&&data.topicsMap.get(marker.id)
  const restore=guided&&!section&&state?.resumeAt===id&&Number.isFinite(state.y)&&state.y>0?state.y:undefined
  const entry=[t,id,guided,key].join(':')
  const backOffset=useMemo(()=>bookReturns.get(entry),[entry])
  useEffect(()=>{bookReturns.delete(entry)},[entry])
  const anchor=useLessonJump(id,section,restore,backOffset)
  const variant=section==='check'&&params.get('version')==='variant'
  const target=section==='why',example=section==='example'
  const directed=section==='concept'||section==='pitfall'||section==='book'||section==='check'||section==='diagram'||section==='tasks'||section==='papers'
  const [chosenDepth,chooseDepth]=useState<Depth>(()=>initialDepth(guided))
  const depth=target||example?'full':directed&&chosenDepth!=='full'?'read':chosenDepth
  const selectDepth=(v:Depth)=>{
    if(target||example||directed)changeParams(guided?{course:'1'}:{},{replace:true,state})
    chooseDepth(v)
    try{localStorage.setItem(guided?'room:courseDepth':'room:depth',v)}catch{/* browser storage is optional */}
  }
  const links=tp.walk?.links.map(id=>data.topicsMap.get(id)).filter((v):v is Topic=>!!v)??[]
  const read=!!note('topic',id)?.read
  const toggle=()=>void save('topic',id,{read:!read}).then(()=>message(read?'已取消已读标记':'已标为读过')).catch(()=>{})
  const [focus,setFocus]=useFocusMode()
  const [outline,show]=useState(false)
  const [wide,setWide]=useState(()=>window.matchMedia('(min-width: 1231px)').matches)
  useEffect(()=>{
    const m=window.matchMedia('(min-width: 1231px)')
    const size=()=>setWide(m.matches)
    m.addEventListener('change',size)
    return ()=>m.removeEventListener('change',size)
  },[])
  const sideNote=wide&&!focus
  const memo=<Memo kind="topic" id={id} key={id}/>
  useEffect(()=>{show(false);setTimeoutScroll()},[focus])
  useEffect(()=>{setTimeoutScroll();void save('topic',id,{seen:Date.now()}).catch(()=>{});show(false)},[id,save])
  const tools=relatedLabs(t,id)
  const tables=tablesOf(t,id)
  const fromTable=tables.find(({s})=>s.id===state?.table)?.s
  const fromRow=fromTable?.rows.find(r=>r.topic===id&&r.id===state?.row)
  const backToTable=fromTable&&fromRow?sheetLink(fromTable,fromRow):undefined
  const source=primaryOf(id)!
  const readingPages=bookLinks(data.books,c.id,tp,t).filter(r=>r.b.kind==='讲义'&&r.b.id!==source.book)
  const printed=printedFor(id)
  const alternatives=printed.pages.filter(b=>!b.title.startsWith(mainBooks[source.book].author))
  const qs=original
  const currentRun=unfinishedLesson(h.recent,id,guided)
  const blockedRun=currentRun?.items.some(i=>data.holds.has(i.qid))
  const start=async()=>{
    try{nav('/run/'+await startLessonPractice(db,data,id,guided))}
    catch(e){report(e)}
  }
  const latest=h.recent.find(r=>r.lesson?.topic===id&&r.state==='done'&&!r.items.some(i=>data.holds.has(i.qid)))
  const shortcuts=[['concept','概念与用途'],['diagram','互动图解'],['pitfall','易错点与辨误'],['check','概念辨析'],['why','推导与追问'],['example','例题解析'],['tasks','随堂练习']]
  shortcuts.push(['more','其他教材与课程'])
  if(related.length)shortcuts.push(['papers','关联真题'])
  function setTimeoutScroll(){
    const target=document.querySelector<HTMLElement>('.toc-item[aria-current]'),box=target?.closest('.lesson-toc')
    if(box&&target)box.scrollTop=target.offsetTop-box.clientHeight*.42
  }
  const contents=<>
    <Link className="toc-heading" to={guided?catalogLink(unit.chapter.id):'/chapter/'+c.id}><span>{guided?unit.chapter.title:c.title}</span><ArrowUpRight/></Link>
    {items.map((v,i)=><Link className="toc-item" key={v.id} to={view(v.id)} aria-current={v===tp?'page':undefined}><span className="num">{String(i+1).padStart(2,'0')}</span>{v.title}{note('topic',v.id)?.read&&<Check/>}</Link>)}
    <Link className="toc-return" to={guided?catalogLink(unit.chapter.id):'/study'}><ArrowLeft/>{guided?'复习目录':'全部章节'}</Link>
  </>
  const outlineMenu=outline&&<nav className="surface mobile-outline" onClick={e=>{if((e.target as Element).closest('a'))show(false)}}>{contents}</nav>
  return <div className={cx('lesson',focus&&'focused')}>
    <div className="reader-head">
      {focus?<Link className="text-link" to={'/chapter/'+c.id}><ArrowLeft/>{c.title}</Link>:
        <Crumbs items={[[subjectName(c.subject,t),'/study?subject='+c.subject],[c.title,'/chapter/'+c.id],tp.title]}/>}
      <div className="row">
        <button className="btn small mobile-toc" aria-expanded={outline} onClick={()=>show(v=>!v)}><BookOpen/>本章目录</button>
        {focus&&<button type="button" className="icon lesson-search" onClick={()=>openSearch()} title="全站搜索 Ctrl K" aria-label="搜索"><Search/></button>}
        <ReadingSize/>
        <button className="btn small" onClick={setFocus}>{focus?<><Minimize/>退出专注</>:<><Maximize/>专注阅读</>}</button>
      </div>
      {focus&&outlineMenu}
    </div>
    {guided&&<div className="course-reader">
      <Link to={catalogLink(unit.chapter.id)}><BookOpen/>全程复习</Link>
      <span>第 {position+1} / {series.length} 节</span>
      <div className="read-bar"><span style={{width:(position+1)*100/series.length+'%'}}/></div>
      <Link to={'/topic/'+id}>切换到查阅</Link>
    </div>}
    {!focus&&outlineMenu}
    <div className="lesson-grid">
      {!focus&&<nav className="lesson-toc">{contents}</nav>}
      <article className="stack lesson-body" ref={anchor}>
        <div className="surface lesson-paper" data-topic={id}>
          <div className="between wrap lesson-info">
            {returning?<Link to={courseLink(returning.id)} state={{resumeAt:returning.id,y:marker.y}} className="text-link accent resume-course"><ArrowLeft/>继续顺读 · {returning.title}</Link>:
              <div className="eyebrow">{guided?'本单元':'考点'} {items.indexOf(tp)+1} / {items.length}　·　{scopeName(tp.scope)}</div>}
            <div className="row"><button className={cx('text-link',read&&'mint')} aria-pressed={read} onClick={toggle}>{read?<Check/>:<Eye/>}{read?'已读':'标为已读'}</button><Star kind="topic" id={id}/></div>
          </div>
          <h1>{tp.title}</h1>
          {guided&&courseReason(id)&&<p className="course-context">{courseReason(id)}</p>}
          <div className="depth-row between wrap">
            <Segments label="讲义详略" value={depth} onChange={selectDepth} options={[['brief','考前速查'],['read','考点精读'],['full','完整讲解']]}/>
            <div className="actions lesson-locate">
              <div className="jump-menu" title="定位本节内容">
              <ListTree aria-hidden/>
              <select aria-label="定位本节内容" value="" onChange={e=>{if(e.target.value)changeParams({section:e.target.value,...guided?{course:'1'}:{}},{replace:true,state})}}>
                <option value="" disabled>跳到本节…</option>
                {shortcuts.map(([anchor,label])=><option value={anchor} key={anchor}>{label}</option>)}
              </select>
              </div>
              <Link className="text-link print-topic" aria-label="打印本页" to={'/print/notes/'+c.id+'?topic='+id}><Printer/><span>打印本页</span></Link>
            </div>
          </div>
          <PrincipleSection id={id} brief={depth==='brief'} book={section==='book'} bookPage={section==='book'?Number(params.get('page')):undefined}
            onClose={()=>changeParams(guided?{course:'1'}:{},{replace:true,state})}>
            <div className="formula-in-lesson">
              <div className="between"><span>关键公式</span><div className="row"><CopyFormula topic={tp}/><Star kind="formula" id={id}/></div></div>
              <TopicMath s={tp.formula}/>
              {backToTable&&fromTable&&<Link className="text-link accent" to={backToTable} state={{resume:marker}}><ArrowLeft/>速查 · {fromTable.title}</Link>}
            </div>
          </PrincipleSection>
          {depth!=='brief'&&<Concept key={id} id={id} chapter={tp.chapter}/>}
          <h2>解题思路</h2><p><Rich s={tp.guide}/></p>
          <div className="trap"><TriangleAlert/><div><strong>容易出错的地方</strong><p><Rich s={tp.trap}/></p><p className="boundary"><b>辨误</b><Rich s={principle(id).boundary}/></p></div></div>
          {depth!=='brief'&&<CheckConcept key={'check:'+id+':'+depth+':'+section+':'+variant} variant={variant} id={id} section={section} full={depth==='full'}/>}
          {depth!=='brief'&&<InsightPanel key={'why:'+id+':'+depth+':'+target} id={id} full={depth==='full'}/>}
          {depth!=='brief'&&tp.walk&&<Example id={tp.id} walk={tp.walk} key={'example:'+id+':'+depth+':'+example} openAll={depth==='full'}/>}
          {tools.length>0&&<div className="actions inline-links">
            {tools.map(lab=><Link className="text-link accent" key={lab.id} to={'/lab/'+lab.id}><FlaskConical/>{lab.title}<ArrowUpRight/></Link>)}
          </div>}
          <details className="reader-supplement" key={entry} open={section==='more'||backOffset!==undefined} onClickCapture={e=>{
            const a=(e.target as Element).closest('a')
            if(!a||a.target||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
            bookReturns.set(entry,e.currentTarget.getBoundingClientRect().top)
            if(bookReturns.size>40)bookReturns.delete(bookReturns.keys().next().value!)
          }}>
            <summary>其他教材与课程</summary>
            {readingPages.length>0&&<div className="side-links">
              {readingPages.map(({b,n,precise,title,related})=><Link key={b.id+'-'+n} to={pageUrl(b.id,n)}>{b.id==='wu26'||b.id==='wu27'?b.title+' · '+b.edition:title}
                <span>{related?'相关例题 ':precise?'':'章首 '}PDF {n} <ArrowUpRight/></span></Link>)}
            </div>}
            {!readingPages.length&&alternatives.length>0&&<div className="other-volumes">
              {alternatives.map(b=><p key={b.title}><span>{b.title} · {b.edition}</span>
                <strong>{printed.help?'先修页':source.kind==='相关原页'?'相关例题':'正文'} {b.n} 页</strong></p>)}
              {printed.help&&<p>{printed.help.why}</p>}
            </div>}
            <div className="actions">
              {website&&!data.books.length?<ShelfPicker key={id} inline after={()=>{
                requestAnimationFrame(()=>anchor.current?.querySelector('.reader-supplement')?.scrollIntoView({block:'start'}))
              }}/>:<Link className="text-link" to="/books"><BookOpen/>教材书架<ChevronRight/></Link>}
              <Link className="text-link mobile-print-topic" to={'/print/notes/'+c.id+'?topic='+id}>打印本页<Printer/></Link>
            </div>
            {website&&!data.books.length&&<p className="meta shelf-hint">文件在电脑的「成品」→「仅本机使用」中。仅在当前标签页按需读取，无需上传。</p>}
            <RelatedReading chapter={c.id} topic={id} paper={false}/>
            <WorkbookLinks chapter={c.id} topic={tp}/>
          </details>
          <div className="actions lesson-cross">
            <Link className="text-link accent" to={returnMap??mapLink(id)} title={returnMap?'返回刚才的回查路径':'从本节往前查'}>先修地图<ChevronRight/></Link>
            {links.length>0&&<span>关联考点</span>}
            {links.map(item=><Link key={item.id} to={'/topic/'+item.id}>{item.title}<ChevronRight/></Link>)}
          </div>
          <div className="lesson-nav">
            {prev?<Link to={view(prev.id)} title={prev.title}><ArrowLeft/><span><small>上一个考点</small>{prev.title}</span></Link>:<div/>}
            {next?<Link to={view(next.id)} title={next.title}><span><small>{guided?(ordered.unitOf(next.id)===unit?'下一节':'下一单元'):next.chapter===c.id?'下一个考点':'下一章'}</small>{next.title}</span><ArrowRight/></Link>:<Link to={guided?'/course':'/study'}>返回目录 <ArrowRight/></Link>}
          </div>
          {guided?<div className="course-next">
            <button type="button" className="btn primary" disabled={!loaded||saving} onClick={()=>void finish()}>{next?'读完并进入下一节':'读完并查看进度'}<ArrowRight/></button>
            <span>下方可先练习，单独翻页会保留未读状态。</span>
          </div>:<Link to={courseLink(id)} className="text-link accent course-join"><BookOpen/>从本节开始全程复习<ArrowRight/></Link>}
        </div>
        <div className="surface pad lesson-practice">
          <Section title="随堂练习" meta={qs.filter(q=>h.used.has(q.id)).length+' / '+qs.length+' 已练'}>
            <button disabled={!loaded||!qs.length||blockedRun} className="btn small primary" onClick={()=>void start()}><PenLine/>{currentRun?currentRun.state==='grading'?'继续自评':'继续随堂练习':'开始练习'}</button>
          </Section>
          {blockedRun&&<p className="meta">你的随堂练习中有题正在考试，交卷后可继续。</p>}
          {latest&&<Link to={'/run/'+latest.id+'?view=report'} className="text-link lesson-score">上次随堂成绩 · 全对 {latest.items.filter(i=>i.points===i.earned).length} / {latest.items.length} 题<ChevronRight/></Link>}
          <div className="lesson-pick"><Link className="text-link accent" to={'/custom?topic='+id}>自选关联考点、题型与年份<ChevronRight/></Link>
            <Link className="text-link" to={'/study/corrections?topic='+id}>找出第一处错误<ChevronRight/></Link>
            <Link className="text-link" to={'/mine?new=1&topic='+id}><PenLine/>给这个考点录题</Link></div>
          {!qs.length&&<p className="meta">本节练习正在考试中，交卷后可查看。</p>}
          {qs.map(q=><QLink key={q.id} q={q}/>)}
          {data.personal.some(q=>q.topic===id&&!q.personal?.archived&&!data.holds.has(q.id))&&<div className="lesson-own">
            <Section title="我的题目"><Link className="text-link accent" to={'/custom?topic='+id+'&source=personal'}>只练这些题<ArrowRight/></Link></Section>
            {data.personal.filter(q=>q.topic===id&&!q.personal?.archived&&!data.holds.has(q.id)).slice(0,5).map(q=><QLink key={q.id} q={q}/>)}
          </div>}
        </div>
        {matched.length>0&&<section className="surface pad lesson-textbooks">
          <div className="between wrap"><h2>教材里的同类题</h2><Link className="text-link accent" to={topicPractice(id)}>查看 {matched.length} 题 <ChevronRight/></Link></div>
          <div className="actions">
            {(['drill','workbook'] as const).map(key=>{
              const group=matched.filter(v=>v.resource===key)
              return group.length>0?<Link key={key} className="btn" to={topicPractice(id)+'&source='+(key==='drill'?'j':'z')}>{key==='drill'?'660 题':'1000 题'} · {group.length} 道 <ArrowRight/></Link>:null
            })}
            {matched.some(v=>v.tags[0]===id)&&<Link className="text-link" to={topicPractice(id)+'&main=1'}>只练主考题<ChevronRight/></Link>}
          </div>
        </section>}
        <MethodLinks chapter={c.id} topic={id}/>
        {related.length>0&&<section className="surface pad lesson-papers">
          <Section title="关联真题" meta={related.length+' 题'}><More to={'/practice?topic='+id+'&source=annual'}>查看全部</More></Section>
          {related.slice(0,5).map(q=><QLink key={q.id} q={q} compact/>)}
        </section>}
        {!sideNote&&<div className="surface pad">{memo}</div>}
        {guided&&<div className="course-tail surface pad">
          <Link className="text-link" to={catalogLink(unit.chapter.id)}>复习目录</Link>
          <button type="button" className="btn primary" onClick={()=>void finish()} disabled={saving}>
            {next?'读完并继续 · '+next.title:'读完并查看全程进度'}<ArrowRight/>
          </button>
        </div>}
      </article>
      {!focus&&<aside className="lesson-links stack">
        {sideNote&&<div className="surface pad-sm">{memo}</div>}
        <details key={id} className="surface side-links chapter-tools">
          <summary>本章复习工具</summary>
          {tables.filter(({s})=>!backToTable||s!==fromTable).map(({s,r})=><Link to={sheetLink(s,r)} key={s.id}>速查 · {s.title}<ChevronRight/></Link>)}
          <Link to={'/formulas?chapter='+c.id}>公式手册<ChevronRight/></Link>
          <Link to={'/study/today?topic='+id}>用这个考点上一课<ChevronRight/></Link>
          <Link to={'/study/figures?chapter='+c.id+'&at='+id}>本章图解<ChevronRight/></Link>
          <Link to={'/study/checks?chapter='+c.id}>概念辨析<ChevronRight/></Link>
          <Link to={'/flash?chapter='+c.id}>公式自测<ChevronRight/></Link>
          {related.length>0&&<Link to={'/papers/solutions?topic='+id}>真题研读<ChevronRight/></Link>}
          <Link to={'/practice?chapter='+c.id}>专项练习<ChevronRight/></Link>
          <Link to={'/blueprints?target=t-'+id}>从此考点组卷<ChevronRight/></Link>
        </details>
      </aside>}
    </div>
  </div>
}
export default function Lesson(){
  const {data,switchTrack}=useRoom(),{id=''}=useParams()
  const [query]=useSearchParams()
  const tp=data.topicsMap.get(id)
  if(!tp){
    const other=topicIndex.get(id)
    return other?<Missing title={other.title+' · 不在当前卷种范围内'}><p>{chapterName(other.chapter)}，适用于{scopeName(other.scope)}。</p><button className="btn" onClick={()=>switchTrack(Number(other.scope[0]) as 1|2|3,'/topic/'+id)}>切换卷种并阅读</button></Missing>:<Missing/>
  }
  return <LessonContents key={query.get('course')==='1'?'guided':'reference'} tp={tp}/>
}
