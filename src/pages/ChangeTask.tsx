import {useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,BookOpen,Check,ChevronDown,Eye,History,NotebookPen,Trash2} from 'lucide-react'
import {Ask,cx,ReadingSize,Star} from '../ui/Kit'
import {AnnualStem} from '../ui/AnnualStem'
import {Rich} from '../ui/Math'
import {useRoom} from '../ui/Room'
import {useStudyDate} from '../ui/study-date'
import {db} from '../core/store'
import {calendarLabel} from '../core/checks'
import {reviewable,solutionLink} from '../core/atlas'
import {changeProgress,changeVerdict,changesUrl,changeLink,updateChange,forgetChange,inReview,passed,type ChangeProgress} from '../core/changes'
import {currentYear,origin,type Question} from '../core/model'
import {titleOf} from '../core/library'
import {mapLink} from '../core/map-url'
import '../styles/step-cards.css'

function Task({q,p,day,embedded}:{q:Question,p:ChangeProgress,day:string,embedded?:boolean}){
  const {data,limits,h,report,message}=useRoom()
  const {state}=useLocation()
  const {task,stamp,draft,today}=p
  const raw:unknown=state?.changes
  const items:string[]=!embedded&&Array.isArray(raw)&&raw.length<=12&&new Set(raw).size===raw.length&&raw.includes(q.id)?
    raw.filter(id=>{
      const item=data.byId.get(id)
      return item?.teaching?.transferStamp&&reviewable(item,data,limits)
    }):[q.id]
  const index=items.indexOf(q.id),next=items[index+1]
  const back=typeof state?.back==='string'&&state.back.startsWith(changesUrl)&&state.back.length<1600?state.back:changesUrl
  const returnRun=h.recent.find(r=>r.id===state?.from&&r.items.some(i=>i.qid===q.id))
  const group=items.length>1
  const progress=items.map(id=>changeProgress(data.byId.get(id)!,h,day)!.today)
  const completed=progress.filter(v=>v&&v.line!==inReview).length
  const solved=progress.filter(v=>v?.line===passed).length
  const saved=draft?.stamp===stamp?draft.text:''
  const [text,set]=useState(saved),[paper,mark]=useState(false)
  const [busy,lock]=useState(false),[erase,ask]=useState<ChangeProgress['log']|ChangeProgress['archive']>(),[read,restore]=useState(false)
  const [status,update]=useState<'saving'|'saved'|'failed'>('saved')
  const writing=useRef(Promise.resolve()),last=useRef(0),failed=useRef(false)
  const working=useRef(false),token=useRef(draft?.token),oldStamp=useRef(p.log?.stamp)
  const anchor=useRef<HTMLDivElement>(null)
  const conflict=status==='failed'
  const version=()=>({day,token:token.current,oldStamp:oldStamp.current})
  const write=(value:string)=>{
    if(working.current)return
    set(value)
    if(failed.current)return
    const at=++last.current
    update('saving')
    writing.current=writing.current.then(async()=>{
      if(failed.current)return
      try{
        const n=await updateChange(db,q,version(),{type:'write',text:value})
        token.current=n.changeDraft?.token
        if(at===last.current)update('saved')
      }catch(e){
        failed.current=true
        update('failed')
        report(e)
      }
    })
  }
  const send=async(event:{type:'reveal'|'peek'}|{type:'grade',ok:boolean})=>{
    if(working.current||failed.current&&event.type!=='grade')return
    working.current=true;lock(true)
    try{
      await writing.current
      if(failed.current&&event.type!=='grade')return
      const current=event.type==='grade'?{day,token:p.draft?.token,oldStamp:p.log?.stamp}:version()
      const n=await updateChange(db,q,current,event)
      token.current=n.changeDraft?.token
      oldStamp.current=n.change?.stamp
      requestAnimationFrame(()=>anchor.current?.scrollIntoView({block:'nearest'}))
    }catch(e){
      if(event.type!=='grade'){failed.current=true;update('failed')}
      report(e)
    }finally{working.current=false;lock(false)}
  }
  const clear=async()=>{
    ask(undefined)
    const expected=erase
    if(!expected||working.current)return
    try{
      await writing.current
      await forgetChange(db,q,expected)
      if(Array.isArray(expected)){message('已清除这道变式的旧版存档');return}
      oldStamp.current=undefined
      if(today){set(saved);mark(false);failed.current=false;update('saved')}
      message('已清除这道变式的作答记录')
    }catch(e){report(e)}
  }
  const toNext=(id:string)=>({to:changeLink(id),state:{changes:items,back}})
  const exam=q.paper!
  const done=today&&today.line!==inReview
  return <div className="step-task change-task">
    {!embedded&&<div className="between wrap step-toolbar">
      <Link className="text-link" to={back}><ArrowLeft/>真题变式</Link>
      <div className="actions">
        {group&&<span className="meta">第 {index+1} / {items.length} 题</span>}
        <ReadingSize/><Star id={q.id} kind="question"/>
      </div>
    </div>}
    <div className="step-spread">
      <section className="surface pad step-problem" id="given">
        <div className="between wrap">
          <h1>{origin(q)}</h1><span className="meta step-note">原题</span>
          <button type="button" className="text-link step-jump" onClick={()=>document.getElementById('change')?.scrollIntoView({block:'start'})}>去变式<ArrowDown/></button>
        </div>
        {exam.year===currentYear&&<p className="amber">考后回忆版，请留意题面修订。</p>}
        {exam.outside&&<p className="amber">原题涉及旧纲，供拓展练习。</p>}
        {exam.debated&&<p className="amber">题设存疑，核对时请参考本题校注。</p>}
        <AnnualStem q={q} eager compact/>
        <div className="step-paper-foot between wrap">
          {returnRun?<Link to={'/run/'+returnRun.id+'?at='+returnRun.items.findIndex(i=>i.qid===q.id)} className="text-link accent">返回本组练习<ArrowRight/></Link>:
            <Link to={'/question/'+q.id} className="text-link accent">回到原题作答<ArrowRight/></Link>}
          <span className="meta">变式自评不影响原题成绩</span>
        </div>
      </section>
      <section className="surface pad step-work" id="change">
        <div className="between wrap"><h2><NotebookPen/>真题变式</h2>
          <button type="button" className="text-link step-jump" onClick={()=>document.getElementById('given')?.scrollIntoView({block:'start'})}><ArrowUp/>看原题</button>
          <span className="meta step-note">根据原题另拟</span>
        </div>
        <div className="step-ask"><Rich s={task[0]}/></div>
        {!today?<div className="change-write">
          <label className="between wrap" htmlFor="change-body"><span>我的思路</span><span className="meta">{text.length} / 1200</span></label>
          <textarea id="change-body" placeholder="想一想，条件变化后，原来的哪一步要重新推？" maxLength={1200} rows={4}
            disabled={busy} value={text} onChange={e=>write(e.target.value)}/>
          {conflict?<div className="change-error">
            <p>这页的输入未能保存。请复制要保留的内容，再读取本机草稿。</p>
            <button className="text-link" onClick={()=>restore(true)}>读取本机草稿<ArrowRight/></button>
          </div>:<span className="meta change-save">{status==='saving'?'正在保存…':
            draft&&draft.stamp!==stamp?'题目有改动，开始作答后旧稿会留在旧版存档中':
            saved&&saved===text?(draft?.day===day?'草稿已保存':'上次草稿 · '+draft?.day):
            text||saved?'核对前请确认本页草稿与本机一致':'输入后自动保存在本机，也可以只在纸上演算'}</span>}
          {draft?.stamp!==stamp&&draft?.text&&<details><summary>查看旧版草稿<ChevronDown/></summary><p className="change-text">{draft.text}</p></details>}
          <label className="check-line"><input type="checkbox" checked={paper} disabled={busy} onChange={e=>mark(e.target.checked)}/>已在纸上完成</label>
          <div className="between wrap change-submit">
            <button className="btn primary" disabled={busy||conflict||!text.trim()&&!paper} onClick={()=>void send({type:'reveal'})}><Check/>核对变式</button>
            <button className="text-link" disabled={busy||conflict} onClick={()=>void send({type:'peek'})}><Eye/>先看解法</button>
          </div>
          <p className="meta">先看解法会记作求助，明天再独立做一次。</p>
        </div>:<div className="change-check" ref={anchor} aria-live="polite">
          {today.text&&<><h3>我的思路</h3><p className="change-text">{today.text}</p></>}
          {text.trim()&&text.trim()!==today.text&&<details><summary>本页其他输入，未计入作答<ChevronDown/></summary><p className="change-text">{text}</p></details>}
          <h3 className="mint">变式解法</h3>
          <div className="change-proof"><Rich s={task[1]}/></div>
          {!done?<div className="change-rate">
            <p>对照思路与结论。漏了条件、只猜对结果或看过提示，都选「需要订正」。</p>
            <div className="actions">
              <button className="btn primary" disabled={busy} onClick={()=>void send({type:'grade',ok:true})}><Check/>独立做对</button>
              <button className="btn" disabled={busy} onClick={()=>void send({type:'grade',ok:false})}>需要订正</button>
            </div>
          </div>:<div className="change-outcome between wrap">
            <strong className={today.line===passed?'mint':'amber'}>{changeVerdict(today.line)}</strong>
            {p.next&&<span className="meta">{calendarLabel(p.next)} 再练</span>}
          </div>}
          <div className="actions step-more">
            <Link className="text-link accent" to={solutionLink(q.id)}>对照原题解析<ArrowRight/></Link>
            {data.topicsMap.has(q.topic)&&!exam.outside&&<Link className="text-link" to={mapLink(q.topic,undefined,[],q.id)}><BookOpen/>{titleOf(q.topic)} · 先修地图</Link>}
          </div>
        </div>}
        {!embedded&&<div className="between wrap step-next">
          {index>0?<Link className="text-link" {...toNext(items[index-1])}><ArrowLeft/>上一题</Link>:<span/>}
          {next?<Link className={cx('btn',!!done&&'primary')} {...toNext(next)}>{done?'下一题':'暂时跳过'}<ArrowRight/></Link>:
            <Link className="btn" to={back}>{group?'返回题单':'按年份选题'}<ArrowRight/></Link>}
        </div>}
      </section>
      {!embedded&&<section className="step-review">
        <div className="between wrap">
          <span>{today?'今日变式 · '+changeVerdict(today.line):p.revised?'内容有更新，请重新练习':p.latest?p.due?'今天可以复习':'已练习 '+p.days.length+' 天':'还没有变式记录'}</span>
          {p.next&&!p.due&&!today&&<span>下次复习　{calendarLabel(p.next)}</span>}
        </div>
        {group&&<><div className="step-list">
          {items.map((k,i)=><Link key={k} {...toNext(k)} aria-current={q.id===k?'step':undefined}
            className={cx(!!progress[i]&&(progress[i].line===passed?'ok':'miss'))}>{i+1}</Link>)}
        </div><p>本组今日已练 {completed} / {items.length}，独立做对 {solved} 道</p></>}
        {p.log&&<details>
          <summary><span><History/>变式作答记录{p.revised?' · 旧版':''}</span><ChevronDown/></summary>
          <p>每天只保存首次核对和自评，最多保留 60 个作答日。当日可补评，隔天可重做。</p>
          {p.log.days.map(v=><p key={v.day}><b>{v.day}　{changeVerdict(v.line)}</b>{v.text&&<span className="change-text">{v.text}</span>}</p>)}
          <button className="text-link red" type="button" disabled={busy} onClick={()=>ask(p.log)}><Trash2/>清除变式记录</button>
        </details>}
        {p.archive&&<details>
          <summary><span><History/>旧版存档 · {p.archive.length} 份</span><ChevronDown/></summary>
          <p>变式有改动，旧版草稿和自评单独保留，不计入当前复习安排。</p>
          {p.archive.map((v,i)=><div key={i}>{'days' in v?
            v.days.map(d=><p key={d.day}><b>{d.day}　{changeVerdict(d.line)}</b>{d.text&&<span className="change-text">{d.text}</span>}</p>):
            <p><b>{v.day}　旧版草稿</b><span className="change-text">{v.text}</span></p>}</div>)}
          <button className="text-link red" type="button" disabled={busy} onClick={()=>ask(p.archive)}><Trash2/>清除旧版存档</button>
        </details>}
      </section>}
    </div>
    {read&&<Ask title="读取本机变式草稿" confirm="读取草稿" close={()=>restore(false)} yes={()=>{
      restore(false);token.current=draft?.token;oldStamp.current=p.log?.stamp;set(saved);mark(false);failed.current=false;update('saved')
    }}>请先复制要保留的内容。本页未保存的思路将替换为本机记录。</Ask>}
    {Array.isArray(erase)&&<Ask title="清除这道变式的旧版存档" danger confirm="清除存档" close={()=>ask(undefined)} yes={()=>void clear()}>
      <p>只删除「{origin(q)}」旧版存档中的草稿和自评。当前作答、复习安排和原题笔记都会保留。</p>
    </Ask>}
    {erase&&!Array.isArray(erase)&&<Ask title="清除这道变式的记录" danger confirm="清除记录" close={()=>ask(undefined)} yes={()=>void clear()}>
      <p>将删除「{origin(q)}」的变式思路、自评和复习日期。当前草稿、原题成绩、小问、收藏和笔记都会保留。</p>
    </Ask>}
  </div>
}
export default function ChangeTask({q,embedded}:{q:Question,embedded?:boolean}){
  const {h}=useRoom(),day=useStudyDate()
  const p=changeProgress(q,h,day)
  return p?<Task key={q.id+p.stamp+day} q={q} p={p} day={day} embedded={embedded}/>:null
}
