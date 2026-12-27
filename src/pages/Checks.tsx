import {useEffect,useMemo,useRef,useState} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,Clock3,History,ListChecks,Shuffle,Trash2} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {CheckView,outcomeLabel} from '../ui/Classroom'
import {ChapterSelect,Pager,Subjects,TopicSelect,useSubjectFilter} from '../ui/Filters'
import {Ask,Crumbs,cx,Dialog,Empty,Loading,Missing,PageHead,ReadingSize,Star} from '../ui/Kit'
import {Rich} from '../ui/Math'
import {calendarLabel,checkLabel,checkLanes,checkRows,checked,checkTabs,eligible,forgetChecks,laneName,orderedChecks,probeFor,type CheckRow} from '../core/checks'
import {figureUrl} from '../core/figures'
import {readingAt,classroomLink,checksUrl,quizLink} from '../core/classroom'
import {useStudyDate} from '../ui/study-date'
import {type CheckLane} from '../core/history'
import {chapterName} from '../core/chapters'
import {hasTopic,titleOf,topicIndex} from '../core/library'
import {names,origin,scopeName,type Track} from '../core/model'
import {db} from '../core/store'

type Slot={id:string,lane:CheckLane,stamp:string,value?:number}
type Round={track:Track,slots:Slot[],at:number}
function slot(row:CheckRow,lane?:CheckLane):Slot{
  return {id:row.topic.id,lane:lane??row.progress.suggest,stamp:row.reading.stamp}
}
// Only keep a short working queue in the history entry. Daily records always come
// from IndexedDB. Opening a link never records an answer.
function validRound(r:Round|undefined,t:Track,rows:Map<string,CheckRow>){
  return r&&r.track===t&&Array.isArray(r.slots)&&r.slots.length>0&&r.slots.length<=50&&
    Number.isInteger(r.at)&&r.at>=0&&r.at<=r.slots.length&&r.slots.every(s=>s&&s.stamp&&rows.get(s.id)?.reading.stamp===s.stamp&&
      checkLanes.includes(s.lane)&&(s.value===undefined||Number.isInteger(s.value)&&s.value>=-1&&s.value<=2))?r:undefined
}
function RecordDialog({row,close}:{row:CheckRow,close:()=>void}){
  const {t,message,report}=useRoom()
  const {topic,log,reading}=row
  const groups=log?[log,...log.archive??[]]:[]
  const [confirm,ask]=useState(false)
  const erase=async()=>{
    try{
      if(!log)return
      await forgetChecks(db,t,topic.id,log)
      message('已清除「'+topic.title+'」的概念首答')
      close()
    }catch(e){close();report(e)}
  }
  if(confirm)return <Ask title="清除这组概念首答" danger close={()=>ask(false)} confirm="清除首答" yes={()=>void erase()}>
    <p>清除{names[t]}「{topic.title}」两道概念题的首答和复习日期，包括旧版题目记录。保留本考点的笔记、收藏、公式自测、错题和试卷记录。</p>
  </Ask>
  return <Dialog title={topic.title} close={close} cls="checks-log">
    <div className="modal-copy">
      <p className="sub">每题每天只记第一次选择或先看解析，最多保留最近 60 个学习日。展开可查看当时选了什么。</p>
      {groups.map(group=>{
        const old=group.stamp!==reading.stamp,source=readingAt(topic.id,group.stamp)
        return <section key={group.stamp}>
          {old&&<p className="sub">旧版题目 · 不计入当前复习{source?'':'。已无对应题面，仅保留日期。'}</p>}
          {group.days.map(d=><div key={d.day} className="checks-day">
        <h3>{d.day}</h3>
        {checkLanes.map(lane=>{
          const value=d[lane]
          if(value===undefined||!source)return null
          const probe=probeFor(source,lane)
          const choice=probe.choices[value]
          const result=checked(source,lane,value)
          return <details key={lane}>
            <summary><span>{laneName[lane]}题</span><span className={result==='ok'?'mint':'amber'}>{outcomeLabel[result]} <ChevronRight/></span></summary>
            <div><p><Rich s={probe.ask}/></p>
              {choice&&<><p className="meta">当时选择　<Rich s={choice.text}/></p><p><Rich s={choice.why}/></p></>}
              <Link to={quizLink(topic.id,lane==='variant')} className="text-link accent">{old?'打开新版题目':'回到本题与讲义'} <ArrowUpRight/></Link>
            </div>
          </details>
        })}
          </div>)}
        </section>
      })}
    </div>
    <div className="modal-foot"><button className="text-link red" onClick={()=>ask(true)}><Trash2/>清除这组首答</button>
      <span className="push"/><button className="btn" onClick={close}>关闭记录</button></div>
  </Dialog>
}
function NextSteps({row,lane,retry}:{row:CheckRow,lane:CheckLane,retry:()=>void}){
  const {data}=useRoom(),{topic,reading,errors}=row
  const annual=data.bank.some(q=>q.paper&&hasTopic(q,topic.id))
  return <div className="concept-next">
    <div className="between wrap"><h3>{topic.title}</h3><div className="actions"><Link className="text-link" to={figureUrl(topic.id)}>看图解<ArrowUpRight/></Link><Link className="text-link accent" to={classroomLink(topic.id)}><BookOpen/>读讲解<ArrowUpRight/></Link></div></div>
    <div className="actions">
      <button type="button" className="btn small" onClick={retry}><Shuffle/>{lane==='basic'?'试一道变式':'再辨原理'}</button>
      <Link to={'/topic/'+topic.id+'?section=example'} className="text-link">分步看例题<ChevronRight/></Link>
      <Link to={'/study/corrections?topic='+topic.id} className="text-link">找出第一处错误<ChevronRight/></Link>
      <Link to={'/practice?topic='+topic.id} className="text-link">同考点练习<ChevronRight/></Link>
      {annual&&<Link to={'/papers/solutions?topic='+topic.id} className="text-link">看关联真题<ChevronRight/></Link>}
    </div>
    {errors.length>0&&<div className="actions"><span className="meta">来自错题</span>
      {errors.slice(0,3).map(id=><Link className="text-link" key={id} to={'/question/'+id}>{origin(data.byId.get(id)!)}<ArrowUpRight/></Link>)}
    </div>}
    {!!reading.needs.length&&<div className="actions"><span className="meta">先修回顾</span>
      {reading.needs.map(k=><Link key={k} className="text-link" to={classroomLink(k)}>{titleOf(k)}<ArrowUpRight/></Link>)}
    </div>}
  </div>
}
type Setter=(round?:Round)=>void
function RoundView({round,byId,go}:{round:Round,byId:Map<string,CheckRow>,go:Setter}){
  const {slots,at,track}=round
  const target=useRef<HTMLDivElement>(null)
  useEffect(()=>{window.scrollTo(0,0);target.current?.focus({preventScroll:true})},[at])
  const current=slots[at]
  const row=current&&byId.get(current.id)
  const done=slots.filter(x=>x.value!==undefined)
  const need=done.filter(x=>checked(byId.get(x.id)!.reading,x.lane,x.value)!=='ok')
  const next=(i:number)=>go({...round,at:i})
  const answered=(value:number)=>{
    if(current?.value===undefined)go({...round,slots:slots.map((q,i)=>i===at?{...q,value}:q)})
  }
  const other=()=>{
    const lane=current.lane==='variant'?'basic':'variant'
    const exists=slots.findIndex(x=>x.id===current.id&&x.lane===lane)
    if(exists>=0){next(exists);return}
    if(slots.length>=50){go({track,at:0,slots:[slot(row!,lane)]});return}
    const add=slots.slice()
    add.splice(at+1,0,slot(row!,lane))
    go({track,at:at+1,slots:add})
  }
  const keyFor=(s:Slot)=>s.id+'-'+s.lane
  return <div className="checks-round" ref={target} tabIndex={-1}>
    <div className="between check-round-head"><button className="text-link" onClick={()=>go()}><ArrowLeft/>返回辨析目录</button>
      <ReadingSize/></div>
    {row?<div className="surface pad">
      <div className="between wrap"><span className="eyebrow">{names[track]} · {chapterName(row.topic.chapter)} · {laneName[current.lane]}题</span><span className="meta">{at+1} / {slots.length}</span></div>
      <div className="check-meter">{slots.map((s,i)=><button key={keyFor(s)} aria-current={i===at?'step':undefined}
        className={cx(s.value!==undefined&&'done')} aria-label={'第 '+(i+1)+' 题'} onClick={()=>next(i)}/>)}</div>
      <h1 className="sr-only">概念辨析，第 {at+1} 题</h1>
      <CheckView key={keyFor(current)} reading={row.reading} id={current.id} lane={current.lane} ready={answered}/>
      <div className="between check-move">
        <button className="text-link" disabled={!at} onClick={()=>next(at-1)}><ArrowLeft/>上一题</button>
        <Star kind="topic" id={current.id}/>
        <button className={cx('btn',current.value!==undefined&&'primary')} onClick={()=>next(at+1)}>
          {current.value===undefined?'先跳过':at+1===slots.length?'看本组回顾':'下一题'}<ArrowRight/></button>
      </div>
      {current.value!==undefined&&<NextSteps row={row} lane={current.lane} retry={other}/>}
    </div>:<div className="surface pad">
      <div className="eyebrow">{names[track]} · 概念辨析</div>
      <h1>本组回顾</h1>
      <p className="sub">试过 {done.length} 题，其中 {need.length} 题建议回看。这里显示本组每题的第一次操作，当天复习安排仍按今日首次记录。</p>
      <div className="check-recap">
        {slots.map((s,i)=>{
          const item=byId.get(s.id)!,result=checked(item.reading,s.lane,s.value)
          return <div className="between wrap" key={keyFor(s)}>
            <button className="text-link" onClick={()=>next(i)}>{i+1}. {item.topic.title} · {laneName[s.lane]}题<ChevronRight/></button>
            <div className="actions"><span className={cx('meta',result==='blank'?'muted':result==='ok'?'mint':'amber')}>{outcomeLabel[result]}</span>
              <Link className="text-link" to={classroomLink(s.id)}>读讲解<ArrowUpRight/></Link></div>
          </div>
        })}
      </div>
      <div className="actions">
        {done.length<slots.length&&<button className="btn primary" onClick={()=>next(slots.findIndex(s=>s.value===undefined))}>补做跳过的题<ArrowRight/></button>}
        <button className={cx('btn',done.length===slots.length&&'primary')} onClick={()=>go()}>回到辨析目录<ArrowRight/></button>
      </div>
    </div>}
  </div>
}

function Entry({row,open,log}:{row:CheckRow,open:(lane:CheckLane)=>void,log:()=>void}){
  const {topic,reading,progress:p,errors}=row
  return <div className="checks-line">
    <div>
      <div className="actions"><span className={cx('meta',p.pending||p.due?'amber':p.passed?'mint':'')}>{checkLabel(row)}</span>
        {p.next&&<span className="meta"><Clock3/>{calendarLabel(p.next)}{p.due?' 到期':' 复习'}</span>}
        {!!errors.length&&<span className="meta">{errors.length} 题待复习</span>}
        {!p.latest&&<span className="meta">{chapterName(topic.chapter)}</span>}
      </div>
      <div className="actions check-title"><Link to={classroomLink(topic.id)}>{topic.title}<ArrowUpRight/></Link></div>
      <p className="sub"><Rich s={reading.title}/></p>
    </div>
    <div className="actions checks-buttons">
      {row.log&&<button className="text-link" onClick={log}><History/>记录</button>}
      {checkLanes.map(lane=><button className={cx('btn small',lane===p.suggest&&'suggest')} key={lane} onClick={()=>open(lane)}>
        {p.tried?.[lane]!==undefined&&<Check aria-label="今日已试"/>}{laneName[lane]}题</button>)}
    </div>
  </div>
}

export default function Checks(){
  const {t,h,data,loading,switchTrack}=useRoom()
  const f=useSubjectFilter()
  const {pathname,search,state}=useLocation(),nav=useNavigate()
  const [limit,size]=useState(5)
  const [showLog,log]=useState<CheckRow>()
  const [sort,order]=useState<'priority'|'book'>('priority')
  const [strategy,version]=useState<'auto'|CheckLane>('auto')
  const [page,move]=useState(1)
  const today=useStudyDate()
  const rows=useMemo(()=>checkRows(data,h),[data,h,today])
  const byId=new Map(rows.map(row=>[row.topic.id,row]))
  const current=validRound(state?.checkRound,t,byId)
  const go:Setter=(round)=>nav(pathname+search,{replace:!!current,state:round?{checkRound:round}:null})
  const mode=checkTabs.find(([v])=>v===f.params.get('mode'))?.[0]??'all'
  const raw=f.params.get('topic')
  const scoped=rows.filter(({topic})=>f.topic?topic.id===f.topic:f.chapter?topic.chapter===f.chapter:topic.chapter.startsWith(f.subject))
  const filtered=scoped.filter(row=>eligible(row,mode))
  const results=sort==='book'?filtered:orderedChecks(filtered)
  const pack=results.slice(0,limit).map(r=>slot(r,strategy==='auto'?undefined:strategy))
  const pageSize=10,n=Math.max(1,Math.min(page,Math.ceil(results.length/pageSize)))
  useEffect(()=>move(1),[search,t,sort])
  if(loading)return <Loading/>
  if(current)return <RoundView round={current} byId={byId} go={go}/>
  if(raw&&!f.topic){
    const tp=topicIndex.get(raw),track=tp?Number(tp.scope[0]) as Track:t
    return <Missing title={tp?tp.title+' · 适用于'+scopeName(tp.scope):'未找到这个考点'}>
      <div className="actions">{tp&&<button className="btn primary" onClick={()=>switchTrack(track,checksUrl(raw))}>切换到{names[track]}</button>}
      <Link to={checksUrl()} className="btn">全部辨析</Link></div>
    </Missing>
  }
  return <div className="checks-hub">
    <Crumbs items={[[names[t]+' · 知识库','/study'],'概念辨析']}/>
    <PageHead title="概念辨析" sub={names[t]+' · '+rows.length+' 个考点，'+(rows.length*2)+' 道短题。每个考点都能换个问法再试一次。'}>
      <Link className="btn" to="/study/figures">互动图解</Link>
      <Link className="btn" to="/study/corrections">找错训练</Link>
      <Link className="btn" to="/flash">公式默写</Link>
      <Link className="btn" to="/review">错题本</Link>
    </PageHead>
    <div className="between wrap checks-filters"><Subjects f={f}/><div className="actions"><ChapterSelect f={f}/><TopicSelect f={f}/></div></div>
    <div className="checks-tabs" role="group" aria-label="按概念复习状态筛选">
      {checkTabs.map(([id,title])=><button key={id} aria-pressed={mode===id} onClick={()=>f.set({mode:id==='all'?'':id})}>
        {title}<b>{scoped.filter(r=>eligible(r,id)).length}</b></button>)}
    </div>
    <div className="checks-grid">
      <aside className="checks-plan surface pad">
        <h2><ListChecks/>练一组</h2>
        <div className="plan-options">
          <label>选题顺序<select value={sort} onChange={e=>order(e.target.value==='book'?'book':'priority')}>
            <option value="priority">建议顺序</option><option value="book">教材顺序</option>
          </select></label>
          <label>题目版本<select value={strategy} onChange={e=>version(e.target.value as typeof strategy)}>
            <option value="auto">交替出题</option><option value="basic">只练辨析</option><option value="variant">只练变式</option>
          </select></label>
          <label>每组最多<select value={limit} onChange={e=>size(+e.target.value)}>{[3,5,10,15,20].map(m=><option key={m} value={m}>{m} 题</option>)}</select></label>
        </div>
        <button className="btn primary block" onClick={()=>go({track:t,slots:pack,at:0})} disabled={!pack.length}>
          {pack.length?'开始 '+pack.length+' 题':'暂无匹配题目'}<ArrowRight/></button>
        <p className="meta">每个考点出一题。建议先练到期的，再看错题关联和已读未测的考点。</p>
        <details><summary>怎样记录和复习</summary>
          <p className="sub">每题每天只记首答。不计入考试和错题成绩。先看解析或首次选错，次日再试。</p>
          <p className="sub">两种问法都答对、连续两个学习日首答无误后，复习间隔依次延长到 3、7、14、30、60 天。同日重选不增加天数。</p>
          <p className="sub">关联错题取已完成作答中仍待复习的失分题与标记题。保留年份、旧纲和存疑题不参与推荐。</p>
        </details>
      </aside>
      <section className="checks-index">
        {results.length?<><div className="surface">
          {results.slice((n-1)*pageSize,n*pageSize).map(row=><Entry row={row} key={row.topic.id} log={()=>log(row)}
            open={lane=>go({track:t,at:0,slots:[slot(row,lane)]})}/>)}
        </div><Pager total={results.length} page={n} size={pageSize} noun="个考点" onPage={v=>{move(v);window.scrollTo(0,0)}}/></>:
        <div className="surface"><Empty title={mode==='due'?'当前范围没有到期的概念题':mode==='errors'?'当前范围没有待复习的关联错题':'没有符合条件的考点'}>
          <button className="btn" onClick={()=>f.set({mode:'',topic:'',subject:'',chapter:''})}>查看全部考点</button>
        </Empty></div>}
      </section>
    </div>
    {showLog&&<RecordDialog row={showLog} close={()=>log(undefined)}/>}
  </div>
}
