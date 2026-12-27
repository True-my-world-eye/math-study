import {useEffect,useMemo,useRef,useState} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,History,Lightbulb,ListChecks,NotebookPen,ScanLine,Trash2,X} from 'lucide-react'
import {chapterName} from '../core/chapters'
import {calendarLabel} from '../core/checks'
import {correctionUrl} from '../core/correction-model'
import {correctionRows,correctionVerdict,firstHint,firstReveal,fitsRepair,forgetCorrection,prioritizeRepairs,repairTabs,submitCorrection,type CorrectionRow} from '../core/corrections'
import {useStudyDate} from '../ui/study-date'
import {localDay} from '../core/history'
import {hasTopic,topicIndex} from '../core/library'
import {names,scopeName,type Track} from '../core/model'
import {db} from '../core/store'
import {ChapterSelect,Pager,Subjects,TopicSelect,useSubjectFilter} from '../ui/Filters'
import {Ask,Crumbs,cx,Dialog,Empty,Loading,Missing,PageHead,ReadingSize,Star} from '../ui/Kit'
import {Rich} from '../ui/Math'
import {useRoom} from '../ui/Room'

type SetList={track:Track,search:string,items:string[],at:number,first:Record<string,number>}
function planOf(raw:SetList|undefined,t:Track,byId:Map<string,CorrectionRow>,topic:string){
  if(!raw||raw.track!==t||!Number.isInteger(raw.at)||raw.at<0||typeof raw.search!=='string'||raw.search.length>320||
    !raw.first||typeof raw.first!=='object'||!Array.isArray(raw.items)||raw.items.length>25||new Set(raw.items).size!==raw.items.length||
    !raw.items.every(id=>byId.has(id))||Object.values(raw.first).some(v=>!Number.isInteger(v)||v<firstHint||v>2))return
  if(topic?topic!==raw.items[raw.at]:raw.at!==raw.items.length)return
  return raw
}
function ReviewLog({row,close}:{row:CorrectionRow,close:(removed?:boolean)=>void}){
  const {t,message,report}=useRoom()
  const {c,p,trail}=row
  const [erase,ask]=useState(false)
  const remove=async()=>{
    if(!trail)return
    try{await forgetCorrection(db,t,c.id,trail);message('这道找错题的记录已清除');close(true)}
    catch(e){close();report(e)}
  }
  if(erase)return <Ask title="清除这道题的找错记录" danger confirm="清除记录" close={()=>ask(false)} yes={()=>void remove()}>
    <p>将清除{names[t]}「{row.topic.title}」的找错首答和复习日期。保留概念辨析、错题、笔记和试卷记录。</p>
  </Ask>
  return <Dialog title={row.topic.title+' · 找错首答'} close={close}>
    <div className="modal-copy"><p className="sub">每个学习日保存第一次选择或求助，最多保留 60 天。展开可核对当时的草稿行。</p>
      {p.revised&&<p className="sub">草稿已更新。旧记录不会参与本版复习，重新作答后将从本版开始记录。</p>}
      {p.days.map(({day,line})=><details className="repair-log" key={day}>
        <summary>{day}<span className={line===c.at?'mint':'amber'}>{correctionVerdict(c,line)}<ChevronRight/></span></summary>
        {line>=0?<p>当时选了第 {line+1} 行　<Rich s={c.lines[line]}/></p>:<p>{line===firstHint?'提示':'修正'}先于独立选择。</p>}
        <p>第一处错误在第 {c.at+1} 行。<Rich s={c.why}/></p>
      </details>)}
    </div>
    <div className="modal-foot"><button className="text-link red" onClick={()=>ask(true)}><Trash2/>清除记录</button><span className="push"/><button className="btn" onClick={()=>close()}>关闭</button></div>
  </Dialog>
}
export function Drill({row,plan,next,back,answer,log,embedded}:{row:CorrectionRow,plan?:SetList,next?:()=>void,back:string,answer?:(v:number)=>void,log?:()=>void,embedded?:boolean}){
  const {t,report,data}=useRoom()
  const {c,p,topic,trail}=row
  const [selected,choose]=useState<number>(),[hint,help]=useState(false),[revealed,show]=useState(false)
  const [busy,setBusy]=useState(false)
  const work=useRef(false),reply=useRef<HTMLDivElement>(null)
  const acted=useRef<number>(undefined)
  const locked=selected===c.at||revealed
  const right=selected===c.at
  const hasExam=data.bank.some(q=>q.paper&&hasTopic(q,c.id))
  const record=async(v:number)=>{
    if(work.current||revealed||v>=0&&locked)return
    work.current=true
    setBusy(true)
    try{
      const now=localDay(Date.now())
      if(acted.current===undefined){
        await submitCorrection(db,t,c,now,v,trail?.stamp)
        acted.current=v
        answer?.(v)
      }
      if(v===firstReveal)show(true)
      else if(v===firstHint)help(true)
      else choose(v)
    }catch(e){report(e)}
    finally{setBusy(false);work.current=false}
  }
  useEffect(()=>{
    if(!hint&&selected===undefined&&!revealed)return
    const el=reply.current
    if(el&&el.getBoundingClientRect().bottom>window.innerHeight-10)el.scrollIntoView({block:'nearest'})
  },[selected,hint,revealed])
  const recorded=plan?.first[c.id]??acted.current
  const tomorrow=p.next&&calendarLabel(p.next)
  return <div className="repair-study">
    {!embedded&&<div className="between wrap repair-tools"><Link to={back} className="text-link"><ArrowLeft/>找错目录</Link><div className="actions"><ReadingSize/><Star kind="topic" id={c.id}/></div></div>}
    <div className="repair-layout">
      <article className="surface pad repair-sheet">
        {!embedded&&<div className="between wrap"><span className="eyebrow">{names[t]} · {chapterName(topic.chapter)}</span>
          <span className="meta">{plan?('第 '+(plan.at+1)+' / '+plan.items.length+' 题'):'单题练习'}</span></div>}
        <h1>从哪一行开始出错？</h1>
        <div className="repair-prompt"><Rich s={c.prompt}/></div>
        <div className="repair-instruction"><ScanLine/>有误的草稿 · 选第一处错误</div>
        <div className="repair-lines" role="group" aria-label="草稿有误，选择最早出错的一行">
          {c.lines.map((s,i)=>{
            const focus=locked&&i===c.at,earlier=locked&&i<c.at,attempt=i===selected&&i!==c.at
            const info=focus?'首错':earlier?'成立':attempt?'你选的行':locked?'后续':''
            return <button key={i} type="button" aria-pressed={selected===i} disabled={busy||locked}
              className={cx(focus&&'fault',earlier&&'sound',attempt&&'tried')} onClick={()=>void record(i)}>
              <span>{i+1}</span><span><Rich s={s}/>{info&&<small>{info}</small>}</span>
            </button>
          })}
        </div>
        <div ref={reply} className="repair-reply" aria-live="polite">
          {!locked&&selected!==undefined&&<p className="repair-feedback amber">{selected<c.at?'第 '+(selected+1)+' 行成立。接着检查下一步是否偷换了条件。':'再往前看。第 '+(selected+1)+' 行已经用到了前面的结论。'}</p>}
          {hint&&!locked&&<p className="repair-feedback"><b>提示</b> <Rich s={c.hint}/></p>}
          {!revealed&&<div className="actions repair-actions">
            {!hint&&!right&&<button className="btn" disabled={busy} onClick={()=>void record(firstHint)}><Lightbulb/>看提示</button>}
            {right&&<p className="mint"><Check/>找到了。试着从第 {c.at+1} 行重写，算完再核对。</p>}
            <button className={cx('btn',right&&'primary')} disabled={busy} onClick={()=>void record(firstReveal)}>{right?'核对修正':'看修正'}<ArrowRight/></button>
          </div>}
          {revealed&&<section className="repair-solution">
            <h2><X/>第 {c.at+1} 行 · {c.type}</h2>
            <p><Rich s={c.why}/></p>
            <h2><Check/>正确写法</h2>
            <p><Rich s={c.fix}/></p>
          </section>}
        </div>
        <div className="between wrap repair-foot">
          {revealed?<Link to={'/topic/'+c.id+'?section=concept'} className="text-link"><BookOpen/>回到考点讲解</Link>:<span className="meta">{acted.current!==undefined?'同日重选保留首答':'先看提示或修正会记为求助'}</span>}
          {next&&<button type="button" className={cx('btn',revealed&&'primary')} disabled={busy} onClick={next}>
            {plan?.at===Number(plan?.items.length)-1?'本组小结':locked||acted.current!==undefined?'下一题':'暂时跳过'}<ArrowRight/>
          </button>}
        </div>
      </article>
      {!embedded&&<aside className="surface pad repair-side"><div className="eyebrow">本题进度</div><h2>{topic.title}</h2>
        <div className="repair-status">
          <span>{p.revised?'草稿已更新':!p.latest?'还没有首答':p.today?'今天已练':p.due?'已到复习日':'下次复习'}</span>
          {p.latest&&<strong>{p.due?'可以重做':tomorrow+(p.today?' 复习':'')}</strong>}
        </div>
        <p className="sub">每天只记第一次选择或求助。答对后跨日再练，逐步延长复习间隔。</p>
        {p.today&&recorded!==undefined&&<p className="repair-day">今日首答 · {correctionVerdict(c,p.today.line)}{recorded!==p.today.line&&'，重选保留首答'}</p>}
        {trail&&<button className="text-link" type="button" onClick={log}><History/>查看首答记录</button>}
        <nav aria-label="本题关联资料">
          <Link to={'/topic/'+c.id+'?section=example'}>分步看例题<ArrowUpRight/></Link>
          <Link to={'/study/checks?topic='+c.id}>辨析与变式<ArrowUpRight/></Link>
          <Link to={'/study/today?topic='+c.id}>同考点上一课<ArrowUpRight/></Link>
          {hasExam&&<Link to={'/papers/solutions?topic='+c.id}>关联真题<ArrowUpRight/></Link>}
        </nav>
      </aside>}
    </div>
  </div>
}
function Summary({plan,byId,again,back}:{plan:SetList,byId:Map<string,CorrectionRow>,again:(ids:string[])=>void,back:string}){
  const rows=plan.items.map(id=>byId.get(id)!)
  const retry=rows.filter(({c})=>plan.first[c.id]!==c.at)
  return <div className="repair-summary">
    <Crumbs items={[[names[plan.track]+' · 知识库','/study'],['找错训练',back],'本组小结']}/>
    <PageHead title={'独立找对 '+(rows.length-retry.length)+' / '+rows.length+' 题'} sub="按这一组里第一次选择或求助统计。今日首答记录单独保留。">
      {retry.length>0&&<button className="btn primary" onClick={()=>again(retry.map(r=>r.c.id))}>再练这 {retry.length} 题<ArrowRight/></button>}
      <Link className="btn" to={back}>返回目录</Link>
    </PageHead>
    <div className="surface">{rows.map(({topic,c})=>{
      const first=plan.first[c.id]
      return <div className="checks-line" key={c.id}>
        <div><span className={cx('meta',first===c.at?'mint':'amber')}>{first===undefined?'未作答':correctionVerdict(c,first)}</span>
          <div className="check-title"><Link to={correctionUrl(c.id)}>{topic.title}<ArrowUpRight/></Link></div></div>
        <Link className="text-link" to={'/topic/'+c.id+'?section=concept'}>看讲解<ChevronRight/></Link>
      </div>
    })}</div>
  </div>
}

export default function Corrections(){
  const {t,loading,data,h,switchTrack}=useRoom()
  const {state,search}=useLocation(),nav=useNavigate(),f=useSubjectFilter()
  const [length,size]=useState(5),[sort,sortBy]=useState('smart'),[page,move]=useState(1)
  const [log,open]=useState('')
  const [resetSlot,reset]=useState(0)
  const day=useStudyDate()
  useEffect(()=>{move(1);open('')},[search,t,sort])
  const rows=useMemo(()=>correctionRows(data,h),[data,h,day])
  const byId=new Map(rows.map(row=>[row.c.id,row]))
  const tab=repairTabs.find(([key])=>key===f.params.get('mode'))?.[0]??'all'
  const id=f.params.get('topic')??''
  const plan=planOf(state?.repair,t,byId,id)
  const back=correctionUrl()+(plan?.search.startsWith('?')?plan.search:'')
  const go=(repair:SetList,replace:boolean)=>nav(correctionUrl(repair.items[repair.at]),{replace,state:{repair}})
  const start=(items:string[])=>go({track:t,items,first:{},at:0,search:plan?.search??search},!!plan)
  const shown=byId.get(log)
  const modal=shown?.trail&&<ReviewLog row={shown} close={(removed=false)=>{open('');if(removed)reset(v=>v+1)}}/>
  if(loading)return <Loading/>
  if(plan&&plan.at===plan.items.length)return <Summary plan={plan} byId={byId} back={back} again={start}/>
  if(id){
    const row=byId.get(id)
    if(!row){
      const tp=topicIndex.get(id),track=tp?Number(tp.scope[0]) as Track:t
      return <Missing title={tp?tp.title+' · 适用于'+scopeName(tp.scope):'没有这道找错题'}>
        <div className="actions">{tp&&track!==t&&<button className="btn primary" onClick={()=>switchTrack(track,correctionUrl(id))}>切换到{names[track]}</button>}
        <Link to={correctionUrl()} className="btn">全部找错题</Link></div>
      </Missing>
    }
    const next=prioritizeRepairs(rows.filter(r=>r.topic.id!==id&&r.topic.chapter===row.topic.chapter))[0]
    const forward=plan?()=>go({...plan,at:plan.at+1},true):next?()=>nav(correctionUrl(next.c.id)):undefined
    const save=(v:number)=>{if(plan&&plan.first[id]===undefined)go({...plan,first:{...plan.first,[id]:v}},true)}
    return <><Drill key={t+id+resetSlot} row={row} plan={plan} answer={save} next={forward} back={back} log={()=>open(id)}/>{modal}</>
  }
  const scoped=rows.filter(({topic})=>f.chapter?topic.chapter===f.chapter:topic.chapter.startsWith(f.subject))
  const matches=scoped.filter(r=>fitsRepair(r,tab))
  const results=sort==='smart'?prioritizeRepairs(matches):matches
  const pack=results.slice(0,length).map(row=>row.c.id)
  const limit=10,n=Math.max(1,Math.min(page,Math.ceil(results.length/limit)))
  return <div className="repair-hub">
    <Crumbs items={[[names[t]+' · 知识库','/study'],'找错训练']}/>
    <PageHead title="找错训练" sub={names[t]+' · '+rows.length+' 份原创草稿。读三行推导，找出第一处错误，再动笔改正。'}>
      <Link className="btn" to="/study/checks"><ListChecks/>概念辨析</Link>
      <Link className="btn" to="/review">错题本</Link>
    </PageHead>
    <div className="between wrap checks-filters"><Subjects f={f}/><div className="actions">
      <ChapterSelect f={f}/><TopicSelect f={f}/>
    </div></div>
    <div className="checks-tabs" role="group" aria-label="按找错复习状态筛选">
      {repairTabs.map(([key,label])=><button key={key} aria-pressed={tab===key} onClick={()=>f.set({mode:key==='all'?'':key})}>
        {label}<b>{scoped.filter(r=>fitsRepair(r,key)).length}</b></button>)}
    </div>
    <div className="checks-grid">
      <aside className="checks-plan surface pad">
        <h2><NotebookPen/>练一组</h2>
        <div className="plan-options">
          <label>出题顺序<select value={sort} onChange={e=>sortBy(e.target.value)}>
            <option value="smart">建议顺序</option><option value="book">教材顺序</option>
          </select></label>
          <label>每组最多<select value={length} onChange={e=>size(+e.target.value)}>
            {[3,5,10,15,20,25].map(m=><option key={m} value={m}>{m} 题</option>)}
          </select></label>
        </div>
        <button type="button" className="btn primary block" disabled={!pack.length} onClick={()=>start(pack)}>
          {pack.length?'开始 '+pack.length+' 题':'暂无匹配题目'}<ArrowRight/></button>
        <p className="meta">优先复习已到期的题，再看错题关联、概念失误和收藏的考点。</p>
        <details><summary>首答和复习日期</summary>
          <p className="sub">每天只记第一次选择或求助。先看提示、看修正或选错行，次日再练。连续在不同学习日独立找对，间隔依次为 1、3、7、14、30、60 天。</p>
          <p className="sub">找错与概念辨析分别记录，不计入考试分数。关联错题取已交卷并完成评分、仍需复习的题，排除保留年份、旧纲题和存疑题。</p>
        </details>
      </aside>
      <section className="checks-index">
        {results.length?<><div className="surface">
          {results.slice((n-1)*limit,n*limit).map(({topic,c,p,trail,errors})=>
            <div key={c.id} className="checks-line">
              <div><div className="meta">{chapterName(topic.chapter)}{errors.length?' · 关联错题 '+errors.length:''}</div>
                <div className="check-title"><Link to={correctionUrl(c.id)}>{topic.title}<ArrowUpRight/></Link></div>
                <span className={cx('meta',p.pending&&'amber',!p.pending&&!!p.latest&&'mint')}>
                  {p.latest?correctionVerdict(c,p.latest.line)+(p.due?' · 已到期':' · '+calendarLabel(p.next!)+' 复习'):p.revised?'已更新，待重练':'未练'}
                </span>
              </div>
              <div className="actions checks-buttons">{trail&&<button type="button" className="text-link" onClick={()=>open(c.id)}><History/>首答</button>}
                <Link className="btn small" to={correctionUrl(c.id)}>读草稿<ChevronRight/></Link>
              </div>
            </div>)}
        </div><Pager total={results.length} size={limit} page={n} noun="题" onPage={v=>{move(v);window.scrollTo(0,0)}}/></>:
          <div className="surface"><Empty title={tab==='due'?'当前范围没有到期的找错题':'当前范围没有匹配题目'}>
            <Link className="btn" to={correctionUrl()}>查看全部找错题</Link>
          </Empty></div>}
      </section>
    </div>
    {modal}
  </div>
}
