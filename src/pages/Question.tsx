import {useReviewLimits} from '../ui/CompareLink'
import {reviewable} from '../core/atlas'
import {lazy,useEffect,useRef,useState} from 'react'
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom'
import {ArrowRight,ArrowUp,Check,Eye,FilePenLine,History,RotateCcw} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,Crumbs,Loading,Memo,Missing,ReadingSize,Section} from '../ui/Kit'
import {SaveSet} from '../ui/SaveSet'
import {StudyHold} from '../ui/StudyHold'
import {Locked} from '../ui/Bank'
import {Explanation,ItemHeading,MorePractice,Response,SourceLine} from '../ui/Exercise'
import {methodOf} from '../core/methods'
import {titleOf} from '../core/library'
import {origin,type Question} from '../core/model'
import {answered,asEntry,type Item} from '../core/run'
import {db} from '../core/store'
import {showTime,type SingleAnswer} from '../core/history'
import {paperLink,questionYear} from '../core/select'
const ChangeTask=lazy(()=>import('./ChangeTask'))
const StepTask=lazy(()=>import('./StepTask'))
function Single({q,preview=false,at}:{q:Question,preview?:boolean,at?:number}){
  const {h,train,t,note,report,p}=useRoom()
  const nav=useNavigate()
  const n=note('question',q.id)
  const initial=():Item=>({...asEntry(q),response:n?.pending?.response??'',paperWork:!!n?.pending?.paperWork,flag:!!n?.pending?.flag})
  const [i,set]=useState(initial)
  const [state,status]=useState<'saving'|'saved'|'failed'>('saved')
  const [reset,discard]=useState(false)
  const [read,restore]=useState(false)
  const revision=useRef(n?.revision)
  const writes=useRef(Promise.resolve()),last=useRef(0)
  const conflict=state==='failed'
  const pack=(v:Item):SingleAnswer=>({response:v.response,paperWork:!!v.paperWork,flag:v.flag})
  const write=(next:Item)=>{
    if(busy)return
    set(next)
    if(conflict)return
    const id=++last.current
    status('saving')
    writes.current=writes.current.then(async()=>{
      try{
        const saved=await db.single(t,q,revision.current,pack(next))
        revision.current=saved.token
        if(id===last.current)status('saved')
      }catch(e){if(id===last.current){status('failed');report(e)}}
    })
  }
  const [peek,toggle]=useState(preview)
  const solution=useRef<HTMLElement>(null)
  const task=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!preview||at!==undefined)return
    const frame=requestAnimationFrame(()=>solution.current?.scrollIntoView({block:'start'}))
    return ()=>cancelAnimationFrame(frame)
  },[preview,at])
  const inspect=()=>{
    toggle(!peek)
    if(!peek)requestAnimationFrame(()=>solution.current?.scrollIntoView({block:'start'}))
  }
  const [ask,open]=useState(false)
  const [busy,lock]=useState(false)
  const history=h.reviews.get(q.id)?.history??[]
  const submit=async()=>{
    if(busy)return
    lock(true);open(false)
    try{
      await writes.current
      const result=await db.single(t,q,revision.current,pack(i),q.paper||q.focus||q.personal?origin(q):titleOf(q.topic)+' · 单题练习')
      revision.current=result.token
      nav('/run/'+result.run!.id)
    }catch(e){status('failed');report(e)}finally{lock(false)}
  }
  return <>
    <div className="reader-head">
      <Crumbs items={q.paper?[[('历年真题'),'/papers'],[q.paper.year+' 年',paperLink(q.paper)],origin(q)]:q.focus?[['大题专题','/methods'],[methodOf(t,q.focus.method)?.title??'专题','/methods/'+q.focus.method],q.focus.title]:[['专项练习','/practice'],titleOf(q.topic)]}/>
      <div className="actions">
        <SaveSet title={titleOf(q.topic)+' · 专项练习'} items={[asEntry(q)]} label="加入题单" cls="text-link accent" addOnly/>
        {p.tray.length>0&&<Link to="/build" className="text-link accent"><FilePenLine/>已选 {p.tray.length} 题</Link>}
        {!q.teaching?.stem&&<ReadingSize/>}
      </div>
    </div>
    <div className="study-columns">
      <div className="stack">
        <section className="surface question-piece" ref={task}>
          <ItemHeading q={q} i={i}/>
          <h1 className="sr-only">{q.paper||q.focus||q.personal?origin(q):titleOf(q.topic)}</h1>
          <Response q={q} i={i} answer={response=>write({...i,response})} paper={()=>write({...i,paperWork:!i.paperWork})} practice={!peek}/>
          {conflict&&!busy&&<div className="info-copy amber">
            <p>本页作答与本机记录发生冲突或保存失败。请先复制要保留的作答。</p>
            <button className="text-link" onClick={()=>restore(true)}>重新读取本机草稿 <ArrowRight/></button>
          </div>}
          <div className="actions single-controls">
            <button disabled={busy||conflict} className="btn primary" onClick={()=>{if(!answered(i))open(true);else void submit()}}><Check/>提交本题</button>
            <button className="btn" aria-expanded={peek} onClick={inspect}><Eye/>{peek?'收起解析':'只看解析'}</button>
            <label className="check-line"><input type="checkbox" checked={i.flag} disabled={busy} onChange={e=>write({...i,flag:e.target.checked})}/>标记本题，满分也复习</label>
            </div>
          <div className="actions draft-indicator">
            <span className="meta">{state==='saving'?'正在保存…':conflict?'本页作答未保存':n?.pending?'单题草稿已保存 · '+showTime(n.pending.time):n?.inkAt?'已保存演算草稿':'作答时自动保存草稿'}　提交后才计分</span>
            {n?.pending&&<button className="text-link" disabled={busy||state==='saving'||conflict} onClick={()=>discard(true)}>清空单题草稿</button>}
          </div>
        </section>
        {peek&&<section ref={solution} className="surface question-piece solved">
          <Section title="参考解析" meta="仅浏览">{q.teaching?.stem&&<ReadingSize/>}<button className="text-link" onClick={()=>task.current?.scrollIntoView({block:'start'})}><ArrowUp/>返回题面</button></Section>
          <Explanation q={q} response={i.response} at={at}/>
          <button className="text-link accent" onClick={()=>{toggle(false);task.current?.scrollIntoView({block:'start'})}}><ArrowUp/>合上解析，回到作答</button>
        </section>}
        <section className="surface pad stack">
          <SourceLine q={q}/>
          <MorePractice q={q}/>
        </section>
      </div>
      <aside className="stack">
        <section className="surface pad-sm"><Memo id={q.id} kind="question"/></section>
        <section className="surface side-links">
          <h3><History/>练习记录</h3>
          {history.length?history.slice(0,6).map(({r,i,index})=><Link key={r.id} to={'/run/'+r.id+'?at='+index}>{showTime(i.gradedAt??r.updated)}<span>{i.earned} / {i.points} 分 <ArrowRight/></span></Link>):<p>还没有作答记录。</p>}
          {!!history.length&&<button className="btn small block" onClick={()=>train([q],titleOf(q.topic)+' · 重练','retry')}><RotateCcw/>单独重练</button>}
        </section>
      </aside>
    </div>
    {reset&&<Ask title="清空当前单题草稿" close={()=>discard(false)} confirm="清空草稿" danger yes={()=>{
      discard(false);write({...asEntry(q),response:'',flag:false,paperWork:false})
    }}>清空未提交的答案和标记。演算草稿、个人笔记、过往成绩与整卷进度保留。</Ask>}
    {read&&<Ask title="读取本机草稿" close={()=>restore(false)} confirm="读取草稿" yes={()=>{
      restore(false);revision.current=n?.revision;set(initial());status('saved')
    }}>确认已复制要保留的内容。本页未保存的作答将替换为当前本机记录。</Ask>}
    {ask&&<Ask title="此题尚未作答" close={()=>open(false)} confirm="按未作答提交" yes={()=>void submit()}>提交将计为零分。在纸上或演算区完成解答时，请先勾选自评。仅需核对时，可用“只看解析”。</Ask>}
  </>
}
function StartWithGuide({q}:{q:Question}){
  const {data}=useRoom()
  const limits=useReviewLimits()
  const [params]=useSearchParams()
  const number=Number(params.get('step')??-1)
  const at=Number.isInteger(number)&&number>=0&&number<(q.teaching?.steps.length??0)?number:undefined
  if(!limits)return <Loading/>
  if(!reviewable(q,data,limits))return <Missing title="这道题暂时无法研读"><Link to="/records" className="btn">查看进行中的试卷</Link></Missing>
  return <Single key={q.id+'-'+at} q={q} preview at={at}/>
}
export default function QuestionPage(){
  const [params]=useSearchParams()
  const {id=''}=useParams(),{data,p,loading}=useRoom()
  const q=data.byId.get(id)
  if(loading)return <Loading/>
  if(p.reserved.includes(questionYear(id)))return <Locked year={questionYear(id)}/>
  const hold=data.holds.get(id)
  if(hold)return <StudyHold hold={hold}/>
  if(q?.paper&&params.get('view')==='change')return q.teaching?.transferStamp?<ChangeTask q={q}/>:<Missing title="当前资料没有这道题的变式"><Link className="btn" to={'/question/'+id}>原题作答</Link><Link className="btn" to="/papers/solutions?view=changes">查看可用变式</Link></Missing>
  if(q?.paper&&params.get('view')==='step')return q.teaching?.card?<StepTask q={q}/>:<Missing title="这道题暂时没有关键一步"><Link className="btn" to={'/question/'+id}>原题作答</Link><Link className="btn" to="/papers/solutions?view=steps">查看可用题目</Link></Missing>
  if(q?.paper&&params.get('view')==='guide')return <StartWithGuide q={q}/>
  return q?<Single q={q} key={q.id}/>:<Missing title="试题不在当前卷种或真题还未加载"/>
}
