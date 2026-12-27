import {useEffect,useRef,useState} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {ArrowDown,ArrowUp,ArrowRight,Check,FilePenLine,Play,Plus,Printer,Shuffle,Timer,Trash2,X} from 'lucide-react'
import {Ask,Crumbs,cx,Empty,Loading,Missing,PageHead,QLink,Section,Segments} from '../ui/Kit'
import {SaveSet,SetsLink} from '../ui/SaveSet'
import {ImportCode,Share} from '../ui/Share'
import {Pager} from '../ui/Filters'
import {BankFilters,CountInput,useBank} from '../ui/Bank'
import {firstHold} from '../core/protection'
import {StudyHold} from '../ui/StudyHold'
import {useRoom} from '../ui/Room'
import {names,kinds,origin,subjectName,type Question,type Subject} from '../core/model'
import {titleOf,uniqueKey} from '../core/library'
import {db} from '../core/store'
import {layout,makeRun,mockInventory,usedInRuns,modes,pointsSum,sample,shuffle,type Source,type Entry} from '../core/run'
import {verifyPaper,paperCode,parseCode} from '../core/exchange'
import {isHidden} from '../core/select'
import {TimeInput} from './Papers'
import type {Profile} from '../core/history'
const pick=[['mix','真题与原创'],['original','仅原创'],['annual','仅真题']] as const
export function Mock(){
  const {t,data,p,h,report,loading}=useRoom()
  const nav=useNavigate()
  const [freshOnly,strict]=useState(false)
  const [includeRecall,recall]=useState(false)
  const [src,source]=useState<Source>()
  const [minutes,set]=useState(180)
  const [pending,lock]=useState(false)
  const [ask,open]=useState(false)
  const choice=src??(p.includeAnnual&&data.hasPapers?'mix':'original')
  const options={freshOnly,includeRecall}
  const stock=mockInventory(t,data.available,choice,usedInRuns(h.recent,t),options)
  const blocked=loading||pending||!!stock.warning
  const generate=async(print=false)=>{
    if(pending)return
    try{
      lock(true)
      const r=await db.drawMock(t,data.all,choice,print?0:minutes,options)
      nav(print?'/print/'+r.id+'/paper':'/run/'+r.id)
    }catch(e){report(e)}
    finally{lock(false);open(false)}
  }
  const plan=layout(t)
  const groups=(subject:Subject)=>plan.filter(i=>i.subject===subject)
  return <>
    <Crumbs items={[[('专项练习'),'/practice'],'全真模拟']}/>
    <PageHead title={names[t]+' · 全真模拟'} sub="按近年卷的题型、顺序和分值抽取 22 道题。题目由本站抽选，难度未经统一标定。"><ImportCode/><Link to="/build" className="btn"><FilePenLine/>自定义组卷</Link></PageHead>
    <div className="study-columns">
      <div className="stack">
        <div className="surface pad stack">
          <div className="between wrap"><h2>试卷蓝图</h2><span className="mint">22 题　·　150 分</span></div>
          <div className="responsive-table"><table className="data-table">
            <thead><tr><th>科目</th><th>单选题</th><th>填空题</th><th>解答题</th><th>分值</th></tr></thead>
            <tbody>{data.subjects.map(s=><tr key={s}><td>{subjectName(s,t)}</td>{['choice','fill','written'].map(k=><td key={k}>{groups(s).filter(i=>i.kind===k).length} 题</td>)}<td>{pointsSum(groups(s))}</td></tr>)}</tbody>
            <tfoot><tr><td>全卷</td><td>10 题</td><td>6 题</td><td>6 题</td><td>150</td></tr></tfoot>
          </table></div>
          <p className="sub">前 16 题每题 5 分。第 17 题 10 分，其余各题 12 分。历史题面可能含原题号和分值，本次作答按系统显示的序号与分值计分。</p>
        </div>
        <div className="surface pad stack">
          <h3>题目来源</h3>
          <div className="actions"><Segments options={pick} value={choice} onChange={source} label="模拟题来源"/></div>
          {choice!=='original'&&(!data.hasPapers?<p className="amber">当前未加载真题，可切换为仅原创。</p>:<>
            <p className="sub">真题从 2008 年及以后抽取。{p.reserved.length?'已排除 '+p.reserved.join('、')+' 年。':'可以提前保留要留作整卷的年份。'}</p>
            {data.bank.some(q=>q.paper?.year===2027)&&<label className="check-line"><input type="checkbox" checked={includeRecall} onChange={e=>recall(e.target.checked)}/>允许抽取 2027 年回忆题</label>}
          </>)}
          <div className="mock-source">
            <label className="check-line"><input type="checkbox" checked={freshOnly} onChange={e=>strict(e.target.checked)}/>只抽从未入卷的题</label>
            <p className="meta">默认优先抽新题，再兼顾不同章节。已开始的练习和试卷都算入卷，未交卷也计入。解答题优先选真题或专题题。</p>
            {!loading&&!stock.warning&&<p className="mint">当前来源还可抽 {stock.sets} 套不重复的完整卷。</p>}
            {!loading&&stock.warning&&<p role="status" className="amber">{stock.warning}。请调整题目来源、保留年份{freshOnly?'或取消未入卷限制':''}。</p>}
          </div>
          <div className="line"/><h3>限时</h3>
          <TimeInput minutes={minutes} set={set}/>
          <div className="actions">
            <button className="btn primary large" disabled={blocked} onClick={()=>open(true)}><Play/>抽题并开始</button>
            <button className="btn large" onClick={()=>void generate(true)} disabled={blocked}><Printer/>存为不限时卷并打印</button>
            <Link to="/papers" className="text-link">管理保留年份 <ArrowRight/></Link>
          </div>
        </div>
      </div>
      <aside className="stack">
        <div className="surface pad stack">
          <h3 className="row"><Timer className="mint"/>考前准备</h3>
          <p className="sub">建议准备草稿纸。可以逐题输入，也可以在纸上演算，交卷前通过答题卡批量录入。</p>
          <p className="sub">离开页面后计时继续，到时自动收卷。交卷后开放参考答案，填空和解答题可逐题自评。</p>
          <p className="sub">选“存为不限时卷并打印”会创建一份作答记录。可从打印页回到同一份卷子录入答案。</p>
        </div>
        {!loading&&<div className="surface pad-sm mock-stock">
          <h3>可用题量</h3>
          <table className="data-table">
            <thead><tr><th>科目与题型</th><th>未入卷</th><th>总计</th></tr></thead>
            <tbody>{stock.rows.map(r=><tr key={r.kind+r.subject} className={r.missing?'amber':''}>
              <td>{r.subject==='p'?'概率':r.subject==='c'?(t===3?'微积分':'高数'):'线代'} · {kinds[r.kind].slice(0,2)}</td><td>{r.remain}</td><td>{r.total}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        <Link to="/records" className="text-link">继续未完成的模拟卷 <ArrowRight/></Link>
      </aside>
    </div>
    {ask&&<Ask title="准备好开始了吗" close={()=>open(false)} confirm={minutes?'开始计时':'生成试卷'} yes={()=>void generate()}>{names[t]}，150 分，{minutes?minutes+' 分钟。计时开始后不能暂停。':'不限时。'}交卷前可以标记和修改答案。</Ask>}
  </>
}
export function Same(){
  const {code=''}=useParams()
  const {t,data,p,loading,begin,switchTrack}=useRoom()
  let parsed:ReturnType<typeof parseCode>
  try{parsed=parseCode(code)}catch(e){return <Missing title={(e as Error).message}><ImportCode/></Missing>}
  if(loading)return <Loading/>
  if(parsed.track!==t)return <Empty title={'这是一张'+names[parsed.track]+'试卷'}><p>当前为{names[t]}。切换后将使用{names[parsed.track]}的学习记录。</p>
    <button className="btn primary" onClick={()=>switchTrack(parsed.track,'/same/'+code)}>切换到{names[parsed.track]}</button></Empty>
  try{verifyPaper(parsed,data.byId,p.reserved)}catch(e){return <Missing title={(e as Error).message}><Link to="/papers" className="text-link">管理保留年份</Link></Missing>}
  const hold=firstHold(parsed.items,data)
  if(hold)return <><StudyHold hold={hold}/>{hold.reason==='exam'&&<Link to={'/print/'+code+'/paper'} className="btn"><Printer/>打印空白题册</Link>}</>
  return <div className="one-formula">
    <PageHead title={parsed.title} sub="题序、分值和计时设置来自同卷码。你的答案和成绩只保存在本机。"/>
    <section className="surface pad stack">
      <h2>{parsed.items.length} 题　·　{pointsSum(parsed.items)} 分　·　{parsed.minutes?parsed.minutes+' 分钟':'不限时'}</h2>
      {parsed.stamp?<div className="row mint"><Check/>题面版本一致</div>:<p className="amber">这是旧版同卷码，无法比对题面版本，请确认双方使用相同题库。</p>}
      <p className="sub">{modes[parsed.mode]}。{parsed.mode==='practice'?'可逐题查看答案。':'交卷后统一开放解析。'}{parsed.minutes>0&&'开始后计时不可暂停。'}</p>
      <div className="actions">
        <button className="btn primary" onClick={()=>begin(parsed.mode,parsed.title,parsed.items,parsed.minutes)}><Play/>独立作答</button>
        <Link to={'/print/'+code+'/paper'} className="btn"><Printer/>打印题册</Link>
      </div>
    </section>
  </div>
}
function draftOf(p:Profile){
  return p.draft??{title:'',minutes:0,weights:{} as Record<string,number>}
}
type Draft=NonNullable<Profile['draft']>
type Edit={title?:string,minutes?:number,weights?:Record<string,number>}
// IDB commits and liveQuery notifications can arrive several keystrokes later.
// Render pending edits right away, then let other tabs' updates through again.
function useDraft(){
  const {p,profile}=useRoom()
  const [patch,pending]=useState<Edit>()
  const [saving,busy]=useState(false)
  const last=useRef(0)
  const stored=draftOf(p)
  useEffect(()=>{
    if(!patch||saving)return
    if((patch.title===undefined||stored.title===patch.title)&&
      (patch.minutes===undefined||stored.minutes===patch.minutes)&&
      Object.entries(patch.weights??{}).every(([k,v])=>!p.tray.includes(k)||stored.weights[k]===v))pending(undefined)
  },[patch,saving,p])
  const edit=(v:Edit)=>{
    const seq=++last.current
    pending(old=>({...old,...v,weights:{...old?.weights,...v.weights}}))
    busy(true)
    void profile(record=>{
      const current=draftOf(record)
      if(v.minutes!==undefined)current.minutes=v.minutes
      if(v.title!==undefined)current.title=v.title
      for(const [k,pts] of Object.entries(v.weights??{}))if(record.tray.includes(k))current.weights[k]=pts
      record.draft=current
    }).then(ok=>{if(last.current===seq){busy(false);if(!ok)pending(undefined)}})
  }
  const draft:Draft={...stored,...patch,weights:{...stored.weights,...patch?.weights}}
  return {draft,edit,saving,reset:()=>pending(undefined)}
}
function ScoreInput({points,num,onChange}:{points:number,num:number,onChange:(v:number)=>void}){
  const {message}=useRoom()
  const [value,show]=useState<string>()
  const valid=(v:string)=>/^\d+$/.test(v)&&+v>=1&&+v<=150
  return <input aria-label={'第 '+num+' 题分值'} type="number" inputMode="numeric" min={1} max={150}
    value={value??points} onChange={e=>{
      const raw=e.target.value
      show(raw)
      if(valid(raw)&&+raw!==points)onChange(+raw)
    }} onBlur={e=>{
      if(!valid(e.target.value))message('每题分值应为 1 至 150 的整数，已恢复有效分值',true)
      show(undefined)
    }}/>
}
export function Build(){
  const {t}=useRoom()
  return <Builder key={t}/>
}
function Builder(){
  const {data,t,p,h,begin,profile,loading,report,tray,message}=useRoom()
  const bank=useBank()
  const [n,count]=useState(5),[ask,open]=useState<'clear'|'start'>()
  const [preview,toggle]=useState(false)
  const [only,show]=useState(()=>bank.f.params.get('tray')==='1')
  const {cur,rows}=bank
  const chosen=p.tray.filter(id=>!isHidden(id,p.reserved)&&!data.holds.has(id)).map(id=>data.byId.get(id)).filter((q):q is Question=>!!q)
  const {draft,edit,saving,reset}=useDraft()
  const totalHidden=p.tray.length-chosen.length
  const ids=new Set(chosen.map(uniqueKey))
  const remaining=100-p.tray.length
  const pool=rows.filter(q=>!ids.has(uniqueKey(q)))
  const add=(arr:Question[])=>{
    if(!arr.length){message('当前范围没有可添加的新题');return}
    void profile(v=>{
      const keys=new Set(v.tray.map(id=>data.byId.get(id)).filter((q):q is Question=>!!q).map(uniqueKey))
      for(const q of arr)if(!keys.has(uniqueKey(q))&&v.tray.length<100&&!isHidden(q.id,v.reserved)){keys.add(uniqueKey(q));v.tray.push(q.id)}
    })
  }
  const updateOrder=(dir:number,index:number)=>void profile(v=>{
    const ordered=v.tray.filter(id=>chosen.some(q=>q.id===id))
    if(dir===0)ordered.splice(0,ordered.length,...shuffle(ordered))
    else{
      const other=index+dir
      if(!ordered[index]||!ordered[other])return
      const q=ordered[other];ordered[other]=ordered[index];ordered[index]=q
    }
    let i=0
    v.tray=v.tray.map(id=>ordered.includes(id)?ordered[i++]:id)
  })
  const entries:Entry[]=chosen.map(q=>({qid:q.id,points:draft.weights[q.id]??q.points}))
  const title=draft.title.trim()||names[t]+' · 自组试卷'
  const code=entries.length?paperCode(makeRun(t,'custom',title,entries,draft.minutes),data.byId):''
  const start=(practice=false)=>{open(undefined);void begin(practice?'practice':'custom',title,entries,practice?0:draft.minutes).catch(report)}
  const clear=()=>{reset();void profile(v=>{v.tray=[];delete v.draft});open(undefined)}
  return <>
    <PageHead title="自定义组卷" sub={names[t]+' · 从下方筛选后手选或随机添题。草稿按卷种保存，可调整题序和分值。'}><ImportCode/><Link className="btn" to="/blueprints"><Shuffle/>专项组卷</Link><Link to="/mock" className="btn"><Timer/>全真模拟</Link><SetsLink/></PageHead>
    <div className="compose-switch"><Segments options={[[ 'pick','选题'],['tray','试卷草稿 ('+chosen.length+')']] as const} label="组卷界面" value={only?'tray':'pick'} onChange={v=>show(v==='tray')}/></div>
    <div className={cx('compose-grid',only&&'show-tray')}>
      <div className="compose-pick">
        <BankFilters bank={bank}/>
        <div className="actions pick-tools">
          <label className="check-line"><input type="checkbox" checked={preview} onChange={e=>toggle(e.target.checked)}/>预览真题</label><span className="push"/>
          <CountInput n={n} set={count} label="添加题数"/>
          <button className="btn small primary" disabled={loading||!n||!pool.length||!remaining} onClick={()=>add(sample(pool,Math.min(n,remaining),h.used))}><Shuffle/>随机加入</button>
          <button className="btn small" disabled={loading||!cur.length||!remaining} onClick={()=>add(cur)}><Plus/>加入本页</button>
        </div>
        {loading?<Loading/>:!rows.length?<Empty title="当前筛选范围没有可用题目"><button className="btn" onClick={bank.reset}>清除筛选</button></Empty>:<div className="surface">{cur.map(q=><QLink q={q} key={q.id} preview={preview}/>)}</div>}
        <Pager page={bank.page} total={rows.length} size={bank.size} onPage={i=>{bank.move(i);window.scrollTo(0,0)}} noun="题"/>
      </div>
      <aside className="surface compose-tray">
        <div className="tray-intro">
          <Section title="试卷草稿" meta={chosen.length+' 题 · '+pointsSum(entries)+' 分'+(saving?'　保存中':'')}>
            <button className="icon" title="打乱顺序" aria-label="打乱顺序" disabled={chosen.length<2} onClick={()=>updateOrder(0,0)}><Shuffle/></button>
            <button className="icon" title="清空草稿" aria-label="清空草稿" disabled={!p.tray.length} onClick={()=>open('clear')}><Trash2/></button>
          </Section>
          {!loading&&<input className="tray-name" maxLength={80} aria-label="试卷名称" placeholder={names[t]+' · 自组试卷'} value={draft.title} onChange={e=>edit({title:e.target.value})}/>}
          {totalHidden>0&&<p className="meta amber">{totalHidden} 题因保留、正在作答或资料未加载而暂时隐藏，不计入本卷。全部可用后才能存为固定题单。</p>}
          {chosen.length>ids.size&&<p className="meta amber">存在早年不同卷中的相同题目，已按手选顺序保留。</p>}
        </div>
        <div className="tray-items">
          {chosen.length?chosen.map((q,j)=><div className="tray-row" key={q.id}>
            <span className="num">{j+1}</span>
            <Link to={'/question/'+q.id}><strong>{titleOf(q.topic)}</strong><small>{q.paper||q.focus||q.personal?origin(q):'原创 · '+kinds[q.kind]}</small></Link>
            <ScoreInput num={j+1} points={entries[j].points} onChange={v=>edit({weights:{[q.id]:v}})}/>
            <button className="icon" disabled={j===0} aria-label={'上移第 '+(j+1)+' 题'} onClick={()=>updateOrder(-1,j)}><ArrowUp/></button>
            <button className="icon" disabled={j===chosen.length-1} aria-label={'下移第 '+(j+1)+' 题'} onClick={()=>updateOrder(1,j)}><ArrowDown/></button>
            <button className="icon" aria-label={'移除第 '+(j+1)+' 题'} onClick={()=>tray(q.id)}><X/></button>
          </div>):<Empty title="从题库选择题目" icon={<FilePenLine/>}>点击题目旁的加号，或按条件随机加入。<br/>每份试卷最多 100 题。</Empty>}
        </div>
        <div className="tray-options stack">
          <TimeInput minutes={draft.minutes} set={v=>edit({minutes:v})}/>
          <div className="actions">
            <button className="btn primary" disabled={loading||!entries.length} onClick={()=>open('start')}><Check/>开始整卷</button>
            <button className="btn" disabled={loading||!entries.length} onClick={()=>start(true)}>逐题练习</button>
            <Share code={code}/>
            <SaveSet title={title} items={entries} minutes={draft.minutes} disabled={loading||saving||totalHidden>0}/>
          </div>
          {code&&<div className="actions">
            <Link to={'/print/'+code+'/paper'} state={{label:title}} className="text-link"><Printer/>打印题册</Link>
            <Link to={'/print/'+code+'/sheet'} state={{label:title}} className="text-link">打印答题卡<ArrowRight/></Link>
          </div>}
        </div>
      </aside>
    </div>
    {ask==='clear'&&<Ask title="清空组卷草稿" confirm="清空" close={()=>open(undefined)} yes={clear} danger>将清除草稿中的全部选题（含隐藏题）、名称和分值设置，已经开始的试卷与学习记录不受影响。</Ask>}
    {ask==='start'&&<Ask title={title} close={()=>open(undefined)} yes={()=>start()} confirm="开始作答">共 {entries.length} 题，满分 {pointsSum(entries)} 分。{draft.minutes?draft.minutes+' 分钟，到时自动交卷。':'不限时。'}交卷后统一核对答案，组卷草稿会保留。</Ask>}
  </>
}
