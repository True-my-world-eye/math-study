import {useState,useEffect,useRef} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {useLiveQuery} from 'dexie-react-hooks'
import {ArrowLeft,ArrowRight,Check,ChevronLeft,ChevronRight,Flag,Grid3X3,ListChecks,NotebookPen} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,cx,Dialog,Loading,Memo,Missing,ReadingSize,Section} from '../ui/Kit'
import {isPick,lettersFor,ItemHeading,Response,Explanation,MorePractice,SourceLine,Grade} from '../ui/Exercise'
import {AnswerCard,Duration,QuickInput,type Apply} from '../ui/AnswerCard'
import {Share} from '../ui/Share'
import {firstHold} from '../core/protection'
import {StudyHold} from '../ui/StudyHold'
import {Locked} from '../ui/Bank'
import {Report} from './Report'
import {db} from '../core/store'
import {names,origin} from '../core/model'
import {answered,practiceMode,scored,modes,type Operation,type Run} from '../core/run'
import {isHidden,questionYear} from '../core/select'
import {activeDay} from '../core/today'
import {titleOf} from '../core/library'
import {lessonReturn} from '../core/course'

type Pop='finish'|'reveal'|'quick'|'card'|'memo'
function Session({r}:{r:Run}){
  const {data,t,p,report,message}=useRoom()
  const [params,setParams]=useSearchParams()
  const [pop,show]=useState<Pop>()
  const [saving,progress]=useState(0)
  const [view,display]=useState<'sheet'|'report'|null>(null)
  const [failure,failed]=useState(false)
  const mount=useRef(true)
  const practice=practiceMode(r.mode),active=r.state==='active',done=r.state==='done'
  const j=r.cursor,item=r.items[j],q=data.byId.get(item.qid)!
  const frozen=item.openedAt!==undefined
  const missed=r.items.filter(i=>!answered(i)&&!i.openedAt).length
  const pending=r.items.filter(i=>i.openedAt&&!scored(i)).length
  const score=!!r.handed&&(view==='report'||(!practice&&done&&view!=='sheet')||params.get('view')==='report')
  const apply:Apply=async (ops,expected)=>{
    progress(n=>n+1)
    try{
      const next=await db.actMany(r.id,Array.isArray(ops)?ops:[ops],data.byId,undefined,expected)
      if(mount.current)failed(false)
      return next
    }catch(e){report(e);failed(true)}
    finally{if(mount.current)progress(n=>Math.max(0,n-1))}
  }
  useEffect(()=>{mount.current=true;return ()=>{mount.current=false}},[])
  const close=()=>show(undefined)
  const go=(index:number)=>{
    if(index<0||index>=r.items.length)return
    close();display('sheet')
    if(params.has('view')||params.has('at'))setParams({},{replace:true})
    void apply({type:'go',index})
    window.scrollTo(0,0)
  }
  const openReport=()=>{close();display('report');window.scrollTo(0,0)}
  const finish=()=>{if(active)show('finish');else openReport()}
  const submit=async()=>{
    close()
    const next=await apply({type:'submit'})
    if(next?.state==='done')openReport()
    else if(next?.state==='grading'){display('sheet');message('已交卷，请对照解析完成自评')}
  }
  const reveal=()=>{close();void apply({type:'reveal',index:j})}
  const grade=async(value:number,rubric?:number[],cause?:typeof item.reason)=>{
    const ops:Operation[]=[{type:'grade',index:j,value,rubric}]
    if(cause!==item.reason)ops.push({type:'reason',index:j,value:cause})
    const next=await apply(ops)
    if(!next)return
    if(!practice&&next.state==='done'&&!done)openReport()
    else if(next.cursor===j)message('已记 '+value+' 分')
  }
  const answer=(value:string)=>void apply({type:'answer',index:j,value})
  useEffect(()=>{
    if(params.has('at')){
      const target=Number(params.get('at'))
      if(Number.isInteger(target)&&target>=0&&target<r.items.length)go(target)
    }
  },[r.id,params])
  useEffect(()=>{if(!active&&(pop==='quick'||pop==='finish'||pop==='reveal'))close()},[active,pop])
  useEffect(()=>{if(!active)window.scrollTo(0,0)},[active,j])
  useEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(score||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.repeat||pop||document.querySelector('dialog[open]')||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
      if(e.key==='ArrowLeft'){e.preventDefault();go(j-1)}
      if(e.key==='ArrowRight'){e.preventDefault();go(j+1)}
      if(isPick(q)&&!frozen&&!item.paperWork&&active){
        const letter=/^[1-4]$/.test(e.key)?lettersFor(q)[Number(e.key)-1]:e.key.toUpperCase()
        if(lettersFor(q).includes(letter)){e.preventDefault();answer(letter)}
      }
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  })
  const nextUnseen=r.items.findIndex((i,k)=>k!==j&&(!scored(i)&&(!i.openedAt||!active||practice)))
  const card=<AnswerCard r={r} go={go} quick={()=>show('quick')} finish={finish}/>
  const cardButton=<button className="btn small card-mobile-toggle" onClick={()=>show('card')}><Grid3X3/>答题卡</button>
  const last=j===r.items.length-1
  if(score)return <Report r={r} go={go}/>
  return <div className="session">
    <div className="session-heading">
      <div className="session-heading-left">
        {r.lesson?<Link className="text-link" to={lessonReturn(p,r.lesson)}><ArrowLeft/>回到本节</Link>:p.today&&activeDay(p)?.run===r.id?<Link className="text-link" to={'/study/today?topic='+p.today.topic}><ArrowLeft/>今日一课</Link>:<Link className="text-link" to="/records" title="返回学习记录"><ArrowLeft/>学习记录</Link>}
        <span className="session-separator">/</span>
        <h1>{r.title}</h1>
        <span className="tiny-tag">{active?modes[r.mode]:done?'复盘':'自评'}</span>
      </div>
      <div className="actions">
        <Duration r={r}/>
        <span className={cx('saved-state',failure&&'red')}>{failure?'保存失败':saving?'保存中':'已保存'}</span>
        {cardButton}
        <button className="btn small" onClick={finish}>{active?practice?'结束练习':'交卷':done?'查看成绩单':'评分进度'}</button>
      </div>
    </div>
    {r.expired&&<div className="info-copy amber">限时已到，本卷已自动交卷。{!done&&'请核对尚未评分的题目。'}</div>}
    {r.state==='grading'&&<div className="grading-strip"><ListChecks/>还有 {pending} 题需要对照解析自行评分。<button className="text-link accent" onClick={()=>go(r.items.findIndex(i=>!scored(i)))}>前往待评题<ArrowRight/></button></div>}
    <div className="session-columns">
      <div className="stack" key={q.id}>
        <section className="surface question-piece">
          <div className="between session-item-head">
            <ItemHeading q={q} i={item} number={j+1} exam={!practice&&active}/>
            <button className={cx('btn small flag-btn',item.flag&&'marked')} title="标记后即使拿到满分也会进入错题本" aria-label={item.flag?'取消标记':'标记本题'} aria-pressed={item.flag} onClick={()=>void apply({type:'flag',index:j})}><Flag fill={item.flag?'currentColor':'none'}/><span>{item.flag?'已标记':'标记'}</span></button>
          </div>
          {practice&&<div className="question-caption">{q.paper||q.focus||q.personal?origin(q):'原创练习 · '+titleOf(q.topic)}</div>}
          <Response q={q} i={item} run={r.id} practice={practice} answer={answer} paper={()=>void apply({type:'paperWork',index:j})}/>
          <div className="test-nav">
            <button className="btn" disabled={j===0} onClick={()=>go(j-1)}><ChevronLeft/>上一题</button>
            <span className="meta">{j+1} / {r.items.length}</span>
            <span className="push"/>
            {practice&&!frozen&&<button className="btn primary" onClick={()=>answered(item)?reveal():show('reveal')}><Check/>核对本题</button>}
            {!last?<button className={cx('btn',(!practice||frozen)&&'primary')} onClick={()=>go(j+1)}>下一题<ChevronRight/></button>:
              done?<button className="btn primary" onClick={openReport}>成绩单 <ArrowRight/></button>:
              practice&&nextUnseen>=0?<button className="btn" onClick={()=>go(nextUnseen)}>待练题<ChevronRight/></button>:
              active&&!practice?<button className="btn primary" onClick={finish}>交卷 <ArrowRight/></button>:null}
          </div>
        </section>
        {frozen&&<section className="surface question-piece solved">
          <Section title="参考解析"><ReadingSize/></Section>
          <Explanation key={q.id} q={q} points={item.points} earned={item.rubric} response={item.response}/>
          <Grade i={item} q={q} onGrade={(v,w,c)=>void grade(v,w,c)} onReason={value=>void apply({type:'reason',index:j,value})} advance={r.state==='grading'&&pending>1}/>
        </section>}
        {frozen&&<section className="surface pad stack">
          <SourceLine q={q}/>
          <MorePractice q={q}/>
          <div className="line"/><Memo kind="question" id={q.id}/>
        </section>}
        {frozen&&<div className="actions after-solving">
          {j>0&&<button className="btn" onClick={()=>go(j-1)}><ChevronLeft/>上一题</button>}
          <span className="push"/>
          {done&&<button className="btn" onClick={openReport}>查看成绩单</button>}
          {!last&&<button className="btn primary" onClick={()=>go(j+1)}>下一题<ChevronRight/></button>}
        </div>}
      </div>
      <aside className="test-side">
        <section className="surface pad card-panel">{card}</section>
        <div className="accessory-row">
          <ReadingSize/>
          {practice||!active?<button className="text-link" onClick={()=>show('memo')}><NotebookPen/>笔记</button>:<span className="meta">{names[t]}</span>}
          <Share run={r}/>
        </div>
        <p className="hotkeys">左右方向键切题，A–D 或 1–4 选择。{!practice&&active&&'请按当前题号和分值作答，交卷后查看解析。'}</p>
      </aside>
    </div>
    {pop==='card'&&<Dialog title="题号与操作" close={close} cls="mini-card"><div className="pad card-panel">{card}</div></Dialog>}
    {pop==='quick'&&active&&<QuickInput r={r} apply={apply} close={close}/>}
    {pop==='memo'&&<Dialog title="本题记录" close={close}><div className="pad"><Memo kind="question" id={q.id}/></div></Dialog>}
    {pop==='finish'&&active&&<Ask title={practice?'结束本组练习':'确认交卷'} close={close} yes={()=>void submit()} confirm="确认提交">
      <p>{missed>0?'还有 '+missed+' 道题未作答，提交后这些题按零分计。':'本卷已全部作答。'}提交后不能再修改答案，可以对照解析调整得分。</p>
      {r.items.some(i=>i.flag)&&<p>标记的题在评分后会收入错题本，得分照常计算。</p>}
      {missed>0&&<p>在纸上做过的题目可先到“批量录入答案”中标记。</p>}
    </Ask>}
    {pop==='reveal'&&<Ask title="还没填写答案" close={close} yes={reveal} confirm="按未作答核对">本题将按零分计入练习记录。若在纸上完成，请先勾选纸上作答。</Ask>}
  </div>
}
export default function SessionPage(){
  const {id=''}=useParams(),{h,loading,p,data,switchTrack,loaded}=useRoom()
  const r=h.recent.find(r=>r.id===id)
  const other=useLiveQuery(async()=>loaded&&!r?(await db.runs.get(id))?.track??null:null,[loaded,!!r,id])
  if(loading||!r&&other===undefined)return <Loading/>
  if(!r&&other&&other!==data.track)return <Missing title={'此记录属于'+names[other]}><button className="btn primary" onClick={()=>switchTrack(other,'/run/'+id)}>切换并继续</button></Missing>
  if(!r)return <Missing title="没有找到这条本机作答记录"/>
  const locked=r.items.find(i=>isHidden(i.qid,p.reserved))
  if(locked)return <Locked year={questionYear(locked.qid)}/>
  if(r.items.some(i=>!data.byId.has(i.qid)))return <Missing title="此卷需要尚未加载的题目资料"><Link className="text-link" to="/settings">检查本机资料与离线管理</Link></Missing>
  const hold=(r.state!=='active'||practiceMode(r.mode))&&firstHold(r.items,data)
  if(hold)return <StudyHold hold={hold}/>
  return <Session key={r.id} r={r}/>
}
