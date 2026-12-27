import {useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,BookOpen,Check,ChevronDown,Eye,ListChecks,Trash2} from 'lucide-react'
import {Ask,cx,ReadingSize,Star} from '../ui/Kit'
import {AnnualStem} from '../ui/AnnualStem'
import {Rich} from '../ui/Math'
import {useRoom} from '../ui/Room'
import {useStudyDate} from '../ui/study-date'
import {db} from '../core/store'
import {calendarLabel,optionOrder} from '../core/checks'
import {firstReveal} from '../core/decision'
import {reviewable,solutionLink} from '../core/atlas'
import {stepProgress,stepVerdict,stepsUrl,stepLink,recordStep,forgetStep,type StepProgress} from '../core/step-cards'
import {currentYear,origin,type Question} from '../core/model'
import {titleOf} from '../core/library'
import '../styles/step-cards.css'

function Task({q,p,day,embedded}:{q:Question,p:StepProgress,day:string,embedded?:boolean}){
  const {data,limits,h,report,message}=useRoom()
  const {state}=useLocation()
  const {card}=p,guide=q.teaching!,line=guide.steps[card.at]
  const order=optionOrder(card.stamp,'basic',day)
  const raw:unknown=state?.steps
  const items:string[]=Array.isArray(raw)&&raw.length<=12&&new Set(raw).size===raw.length&&raw.includes(q.id)?
    raw.filter(id=>{
      const item=data.byId.get(id)
      return item?.teaching?.card&&reviewable(item,data,limits)
    }):[q.id]
  const index=items.indexOf(q.id),next=items[index+1]
  const back=typeof state?.back==='string'&&state.back.startsWith(stepsUrl)&&state.back.length<1600?state.back:stepsUrl
  const returnRun=h.recent.find(r=>r.id===state?.from&&r.items.some(i=>i.qid===q.id))
  const group=items.length>1
  const progress=items.map(id=>stepProgress(data.byId.get(id)!,h,day)!)
  const completed=progress.filter(v=>v.today).length
  const solved=progress.filter(v=>v.today&&v.card.choices[v.today.line]?.correct).length
  const [choice,pick]=useState<number>()
  const [tried,mark]=useState<number[]>([])
  const [options,show]=useState(false)
  const [erase,ask]=useState(false),[busy,setBusy]=useState(false)
  const working=useRef(false),anchor=useRef<HTMLDivElement>(null)
  const chosen=choice!==undefined&&choice>=0?card.choices[choice]:undefined
  const open=!!chosen?.correct||choice===firstReveal
  const paper=q.paper!
  const doPick=async(i:number)=>{
    if(open||working.current||tried.includes(i))return
    setBusy(true);working.current=true
    try{
      await recordStep(db,q,day,i,p.trail?.stamp)
      mark(s=>[...s,i])
      pick(i);show(true)
    }catch(e){report(e)}
    finally{working.current=false;setBusy(false)}
  }
  const clear=async()=>{
    ask(false)
    if(!p.trail)return
    try{
      await forgetStep(db,q,p.trail)
      pick(undefined);show(false);mark([])
      message('已清除本题的关键一步记录')
    }catch(e){report(e)}
  }
  useEffect(()=>{
    if(!options)return
    const box=anchor.current
    if(box&&box.getBoundingClientRect().bottom>innerHeight-18)box.scrollIntoView({block:'nearest'})
  },[options,choice])
  const toNext=(id:string)=>({to:stepLink(id),state:{steps:items,back}})
  return <div className="step-task">
    {!embedded&&<div className="between wrap step-toolbar">
      <Link className="text-link" to={back}><ArrowLeft/>关键一步</Link>
      <div className="actions">
        {group&&<span className="meta">第 {index+1} / {items.length} 题</span>}
        <ReadingSize/><Star id={q.id} kind="question"/>
      </div>
    </div>}
    <div className="step-spread">
      <section className="surface pad step-problem" id="given">
        <div className="between wrap">
          <h1>{origin(q)}</h1><span className="meta step-note">原题</span>
          <button type="button" className="text-link step-jump" onClick={()=>document.getElementById('one-step')?.scrollIntoView({block:'start'})}>去小问<ArrowDown/></button>
        </div>
        {paper.year===currentYear&&<p className="amber">考后回忆版，请留意题面和解答修订。</p>}
        <AnnualStem q={q} eager compact/>
        <div className="step-paper-foot between wrap">
          {returnRun?<Link to={'/run/'+returnRun.id+'?at='+returnRun.items.findIndex(i=>i.qid===q.id)} className="text-link accent">返回本组练习<ArrowRight/></Link>:
            <Link to={'/question/'+q.id} className="text-link accent">回到原题作答<ArrowRight/></Link>}
          <span className="meta">小问作答单独记录</span>
        </div>
      </section>
      <section className="surface pad step-work" id="one-step">
        <div className="between wrap"><h2>关键一步</h2>
          <button type="button" className="text-link step-jump" onClick={()=>document.getElementById('given')?.scrollIntoView({block:'start'})}><ArrowUp/>看原题</button>
          <span className="meta step-note">不计入卷面得分</span>
        </div>
        <div className="step-ask"><Rich s={card.ask}/></div>
        {!options?<div className="step-prep">
          <p className="sub">先在纸上写下你的判断，再用三个选项核对。</p>
          <button type="button" className="btn primary" onClick={()=>show(true)}><ListChecks/>展开小问选项</button>
        </div>:<div className="step-choices" role="group" aria-label="小问选项">
          {order.map((i,j)=>{
            const v=card.choices[i],right=open&&v.correct,bad=tried.includes(i)&&!v.correct
            return <button type="button" key={i} disabled={busy||open||bad} aria-pressed={choice===i}
              className={cx(right&&'is-right',bad&&'is-missed')} onClick={()=>void doPick(i)}>
              <span>{j+1}</span>
              <span><Rich s={v.text}/>{right?<small>正确</small>:bad&&<small>已排除</small>}</span>
            </button>
          })}
        </div>}
        <div className="step-response" aria-live="polite" ref={anchor}>
          {!open&&chosen&&<div className="step-miss">
            <h3>第 {order.indexOf(choice!)+1} 项的问题</h3><Rich s={chosen.why}/>
          </div>}
          {open?<div className="step-hit">
            <h3><Check/>{choice===firstReveal?'判断依据':tried.length>1?'这次选对了':'选对了'}</h3>
            <Rich s={card.choices.find(c=>c.correct)!.why}/>
          </div>:<div className="between wrap step-reveal">
            <span className="meta">{chosen?'可以换一项再试':'每天只记小问的第一次选择或求助'}</span>
            <button className="text-link" disabled={busy} onClick={()=>void doPick(firstReveal)}><Eye/>看依据</button>
          </div>}
        </div>
        {open&&<>
          <details className="step-details">
            <summary>另外两项为什么不成立<ChevronDown/></summary>
            {order.map((i,j)=>!card.choices[i].correct&&<p key={i}><b>{j+1}</b><Rich s={card.choices[i].why}/></p>)}
          </details>
          <details className="step-details">
            <summary>对照讲解第 {card.at+1} 步<ChevronDown/></summary>
            <h3><Rich s={line.title}/></h3><p><Rich s={line.body}/></p>
            <Link className="text-link accent" to={solutionLink(q.id,card.at)}>从这里继续推演<ArrowRight/></Link>
          </details>
          <div className="actions step-more">
            {data.topicsMap.has(q.topic)&&<Link className="text-link" to={'/topic/'+q.topic+'?section=concept'}><BookOpen/>{titleOf(q.topic)}</Link>}
            <Link className="text-link" to={solutionLink(q.id)}>看完整解析<ArrowRight/></Link>
          </div>
        </>}
        {!embedded&&<div className="between wrap step-next">
          {index>0?<Link className="text-link" {...toNext(items[index-1])}><ArrowLeft/>上一题</Link>:<span/>}
          {next?<Link className={cx('btn',open&&'primary')} {...toNext(next)}>{(choice!==undefined||p.today)?'下一题':'暂时跳过'}<ArrowRight/></Link>:
            group?<Link className="btn" to={back}>返回题单<ArrowRight/></Link>:<Link className="btn" to={back}>按年份选题<ArrowRight/></Link>}
        </div>}
      </section>
      {!embedded&&<section className="step-review">
        <div className="between wrap">
          <span>{p.today?'今日小问 · '+stepVerdict(card,p.today.line):p.revised?'题面或小问有更新，请重新练习':p.latest?p.due?'今天可以复习':'已练习 '+p.days.length+' 天':'还没有小问首答'}</span>
          {p.next&&!p.due&&<span>下次复习　{calendarLabel(p.next)}</span>}
        </div>
        {group&&<><div className="step-list">
          {items.map((k,i)=><Link key={k} {...toNext(k)} aria-current={q.id===k?'step':undefined}
            className={cx(!!progress[i].today&&(progress[i].card.choices[progress[i].today!.line]?.correct?'ok':'miss'))}>{i+1}</Link>)}
        </div><p>本组今日已练 {completed} / {items.length}，首选正确 {solved} 道</p></>}
        {p.trail&&<details><summary>小问首答记录<ChevronDown/></summary>
          <p>同一天重选会保留第一次判断。最多保存最近 60 个作答日。查看原题答案不记作小问首答。</p>
          {p.days.map(({day:d,line:n})=><p key={d}><b>{d}　{stepVerdict(card,n)}</b>{n!==firstReveal&&<>　<Rich s={card.choices[n].text}/></>}</p>)}
          <button className="text-link red" type="button" onClick={()=>ask(true)}><Trash2/>清除小问记录</button>
        </details>}
      </section>}
    </div>
    {erase&&<Ask title="清除本题的小问记录" danger confirm="清除记录" close={()=>ask(false)} yes={()=>void clear()}>
      <p>只清除「{origin(q)}」的关键一步首答和复习日期。原题作答、成绩、笔记与收藏会保留。</p>
    </Ask>}
  </div>
}
export default function StepTask({q,embedded}:{q:Question,embedded?:boolean}){
  const {h}=useRoom(),day=useStudyDate()
  const p=stepProgress(q,h,day)
  return p?<Task key={q.id+p.card.stamp+day} q={q} p={p} day={day} embedded={embedded}/>:null
}
