import {useEffect,useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BarChart3,BookMarked,ChevronRight,Clock3,Database,History,Trash2} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,Crumbs,cx,Empty,Loading,PageHead,Section,Segments} from '../ui/Kit'
import {Pager} from '../ui/Filters'
import {activity,unreserved,resolveNote} from '../core/review'
import {draftTime,statistics,localDay,ratio,showTime,type History as HistoryData} from '../core/history'
import {answered,complete,earnedSum,modes,pointsSum,scored,statusTitle,type Run} from '../core/run'
import {names,subjectName} from '../core/model'
import {chapterById,chapterName} from '../core/chapters'
import {db} from '../core/store'

const views=[['recent','作答记录'],['chapters','章节分析'],['weekly','近期趋势']] as const
type View=typeof views[number][0]
function Timetable({h}:{h:HistoryData}){
  const [state,filter]=useState('')
  const [mode,change]=useState('')
  const [at,move]=useState(1)
  const [remove,ask]=useState<Run>()
  const {message,report}=useRoom()
  const rows=h.recent.filter(r=>(!state||r.state===state)&&(!mode||r.mode===mode))
  const size=12,page=Math.max(1,Math.min(at,Math.ceil(rows.length/size)))
  useEffect(()=>move(1),[state,mode])
  const discard=async()=>{
    if(!remove)return
    try{await db.discardRun(remove);ask(undefined);message('已删除这次作答')}catch(e){report(e)}
  }
  return <>
    <div className="actions record-filter">
      <select aria-label="作答状态" value={state} onChange={e=>filter(e.target.value)}><option value="">全部状态</option><option value="active">进行中</option><option value="grading">待自评</option><option value="done">已完成</option></select>
      <select aria-label="练习形式" value={mode} onChange={e=>change(e.target.value)}><option value="">全部形式</option>{Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <span className="push"/><span className="meta">共 {rows.length} 次</span>
    </div>
    {rows.length?<><div className="surface history-list">
      {rows.slice((page-1)*size,page*size).map(r=>{
        const done=r.state==='done'
        const progress=r.state==='active'?r.items.filter(i=>answered(i)||i.openedAt).length:r.items.filter(scored).length
        const path='/run/'+r.id+(done?'?view=report':'')
        return <div className="history-entry" key={r.id}>
          <Link to={path} className="history-open">
            <div className="history-kind"><span className={cx('tiny-tag',!done&&'on')}>{statusTitle(r)}</span></div>
            <div className="history-title"><strong>{r.title}</strong>
              <span>{modes[r.mode]}　·　{showTime(r.created)}{r.expired?'　·　到时交卷':r.deadline&&!r.handed?'　·　截止 '+showTime(r.deadline):''}</span>
            </div>
            <div className={cx('history-score',done&&'mint')}>{done?earnedSum(r.items)+' / '+pointsSum(r.items)+' 分':progress+' / '+r.items.length+(r.state==='grading'?' 已评':' 已答')}</div>
            <div className="history-next text-link">{done?'成绩单':r.state==='grading'?'继续自评':'继续作答'}<ChevronRight/></div>
          </Link>
          <button className="icon" title="删除这次记录" aria-label={'删除 '+r.title+' 的作答记录'} onClick={()=>ask(r)}><Trash2/></button>
        </div>
      })}
    </div><Pager total={rows.length} page={page} size={size} onPage={n=>{move(n);window.scrollTo(0,0)}} noun="次"/></>:<div className="surface"><Empty icon={<History/>} title="还没有相应的作答记录"><p>题目、进度与自评会保存在本机，关闭页面后可在这里继续。</p><Link className="btn" to="/practice">去练习<ArrowRight/></Link></Empty></div>}
    {remove&&<Ask title="删除这次作答记录" danger close={()=>ask(undefined)} confirm="删除本次记录" yes={()=>void discard()}>
      <p>{remove.title}（{showTime(remove.created)}）中的答案、演算与评分将被删除，错题本和统计随之更新。已有收藏与个人笔记保留。</p>
      <p>本操作无法撤销，需要留存时请先导出备份。</p>
    </Ask>}
  </>
}
function ChapterAnalysis({h}:{h:HistoryData}){
  const {data,t}=useRoom()
  const [recent,set]=useState(false)
  const windowed=recent?h.trials.filter(v=>Date.now()-v.time<=30*86400000):h.trials
  const rows=statistics(windowed,data.byId)
  const hidden=windowed.filter(x=>!data.byId.has(x.i.qid)).length
  return <div className="stack">
    <div className="between wrap">
      <p className="sub">按已评分题目的得分率从低到高排列，含重复练习。样本很少时需结合原题判断。</p>
      <label className="check-line"><input type="checkbox" checked={recent} onChange={()=>set(!recent)}/>只看近 30 天</label>
    </div>
    {hidden>0&&<p className="meta amber">有 {hidden} 条评分因缺少本机原题暂未归入章节。</p>}
    {!rows.length?<Empty title="评分后可查看章节分析" icon={<BarChart3/>}/>:<div className="surface responsive-table"><table className="data-table chapter-analysis">
      <thead><tr><th>科目与章节</th><th>已评</th><th>全对</th><th>得分</th><th>得分率</th><th>复习</th></tr></thead>
      <tbody>{rows.map(s=>{
        const ch=chapterById.get(s.chapter)!
        const inside=data.chapters.includes(ch)
        return <tr key={s.chapter}><td><span className="meta">{subjectName(ch.subject,t)}</span><br/>{inside?<Link to={'/chapter/'+s.chapter}>{ch.title}</Link>:chapterName(s.chapter)+' · 旧纲'}</td>
          <td>{s.attempts}</td><td>{s.correct}</td><td>{s.score} / {s.points}</td>
          <td><div className="row mini-rate"><div className="read-bar"><span style={{width:ratio(s.score,s.points)}}/></div><span>{ratio(s.score,s.points)}</span></div></td>
          <td>{inside?<Link to={'/practice?chapter='+s.chapter} className="text-link accent">练习<ArrowRight/></Link>:<span className="meta">旧纲</span>}</td>
        </tr>
      })}</tbody>
    </table></div>}
  </div>
}
function Trend({h}:{h:HistoryData}){
  const rows=activity(h)
  const [current,choose]=useState(rows.length-1)
  const largest=Math.max(1,...rows.map(r=>r.total))
  const day=rows[current]
  const timeline=h.recent.filter(r=>r.state==='done'&&(r.mode==='mock'||r.mode==='paper'||r.mode==='custom')).sort((a,b)=>(b.handed??b.created)-(a.handed??a.created)).slice(0,10).reverse()
  return <div className="stack">
    <div className="surface pad stack">
      <Section title="近 14 天的已评题量" meta={rows.reduce((n,v)=>n+v.total,0)+' 题'}/>
      <div className="chart-days">{rows.map((r,j)=><button key={r.date} aria-pressed={j===current} onClick={()=>choose(j)} title={r.date+'　'+r.total+' 题'}>
        <span>{r.total||''}</span><i style={{height:Math.max(1,r.total/largest*130)}}/><small>{r.date.slice(5).replace('-','/')}</small>
      </button>)}</div>
      <p className="sub">{day.date}　已评 {day.total} 题，全对 {day.correct} 题。{day.points>0&&'得分率 '+ratio(day.score,day.points)+'。'}</p>
    </div>
    <div className="surface pad stack">
      <Section title="最近十次整卷" meta="按交卷记录显示得分率"/>
      {timeline.length?timeline.map(r=><Link className="trend-row" key={r.id} to={'/run/'+r.id+'?view=report'}>
        <div><span>{r.title}</span><span className="meta">{showTime(r.handed??r.created)}</span></div>
        <div className="read-bar"><span style={{width:ratio(earnedSum(r.items),pointsSum(r.items))}}/></div>
        <span>{earnedSum(r.items)} / {pointsSum(r.items)} 分</span>
      </Link>):<p className="sub">完成真题整卷、模拟考试或自组试卷后，可在这里对照成绩。</p>}
      <p className="meta">各卷难度、年份和计分方式可能不同，重复做题也会影响得分。</p>
    </div>
  </div>
}
export default function Records(){
  const {data,h:raw,t,loading,p}=useRoom()
  const [view,set]=useState<View>('recent')
  const h=useMemo(()=>unreserved(raw,data),[raw,data])
  const today=h.trials.filter(v=>localDay(v.time)===localDay(Date.now())).length
  const points=pointsSum(h.trials.map(v=>v.i)),earned=earnedSum(h.trials.map(v=>v.i))
  const drafts=[...h.marks.values()].filter(n=>n.kind==='question'&&draftTime(n)&&!data.holds.has(n.id)&&data.byId.has(n.id)).sort((a,b)=>draftTime(b)-draftTime(a))
  const open=h.recent.filter(r=>r.state!=='done')
  const solved=h.trials.filter(v=>complete(v.i)).length
  return <>
    <Crumbs items={['学习记录']}/>
    <PageHead title={names[t]+' · 学习记录'} sub="统计按每次评分计算，包括未答零分、纸上自评和重练。仅浏览题面或解析不计入。">
      <Link className="btn" to="/blueprints"><BookMarked/>组卷预设{p.presets?.length?' ('+p.presets.length+')':''}</Link>
      <Link className="btn" to="/settings"><Database/>备份与恢复</Link>
      <Link className="btn" to="/agenda">复习日历</Link>
      <Link className="btn primary" to="/review"><BookMarked/>错题本</Link>
    </PageHead>
    {loading?<Loading/>:<>
      <div className="surface record-stats">
        {[[today,'今日已评'],[h.trials.length,'累计已评'],[h.used.size,'不同题目'],[ratio(solved,h.trials.length),'全对率'],[ratio(earned,points),'得分率']].map(([v,k])=><div key={k}><small>{k}</small><b>{v}</b></div>)}
      </div>
      {!!open.length&&<div className="between wrap surface pad-sm resume-panel record-resume"><div className="row"><Clock3/>有 {open.length} 份进行中或待自评的记录</div><Link className="text-link accent" to={'/run/'+open[0].id}>继续最近一次 <ArrowRight/></Link></div>}
      {drafts.length>0&&<details className="surface draft-progress">
        <summary>未提交的单题草稿 · {drafts.length} 题</summary>
        {drafts.map(n=><Link key={n.id} to={'/question/'+n.id}><span>{resolveNote(n,data).name}</span><small>{n.inkAt?'含演算 · ':''}{showTime(draftTime(n))}</small><ChevronRight/></Link>)}
      </details>}
      <div className="section-filter between"><Segments value={view} options={views} onChange={set} label="记录视图"/>
        {!!p.reserved.length&&<Link to="/papers" className="text-link">含保留题的整份记录已隐藏 <ChevronRight/></Link>}
      </div>
      {view==='recent'?<Timetable h={h}/>:view==='chapters'?<ChapterAnalysis h={h}/>:<Trend h={h}/>}
    </>}
  </>
}
