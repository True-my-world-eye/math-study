import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookOpen,CalendarClock,ListChecks,Check,ChevronDown,Flag,History,PenLine,Printer,RefreshCw,RotateCcw} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Rich} from '../ui/Math'
import {cx,Crumbs,Empty,Loading,Memo,PageHead,SearchBox,Segments,SheetImage,Star,Add,TopicLink} from '../ui/Kit'
import {useSubjectFilter,Subjects,ChapterSelect,TopicSelect,Pager} from '../ui/Filters'
import {CountInput} from '../ui/Bank'
import {Explanation,StaticOptions,Stem} from '../ui/Exercise'
import {kinds,names,origin,type Question} from '../core/model'
import {belongsToChapter,hasTopic,match,questionQuery,qText,titleOf} from '../core/library'
import {complete,nextVariant,reasons} from '../core/run'
import {showTime,type Review} from '../core/history'
import {isHidden} from '../core/select'
import {paperCode} from '../core/exchange'
import {lastMiss,variants} from '../core/review'
const groups=[['active','待复习'],['due','已到期'],['retired','已掌握']] as const
type View=typeof groups[number][0]
function Mistake({v,q,first,checked,pick}:{v:Review,q:Question,first:boolean,checked:boolean,pick:()=>void}){
  const {t,p,data,h,train,save,message,note}=useRoom()
  const [view,set]=useState<'history'|'note'|'stem'>()
  const [busy,lock]=useState(false)
  const {latest}=v,miss=lastMiss(v)!
  const next=nextVariant(q,data.bank,h.used)
  const link='/question/'+q.id
  const title=q.paper||q.focus||q.personal?origin(q):titleOf(q.topic)
  const preview=q.paper?q.teaching?.stem?.paragraphs[0]:q.prompt
  const n=note('question',q.id)
  const toggle=(panel:'history'|'note'|'stem')=>set(view===panel?undefined:panel)
  const mark=async()=>{
    lock(true)
    try{
      await save('question',q.id,{cleared:v.active?Date.now():0})
      message(v.active?'已移到“已掌握”，记录与笔记保留':'已放回待复习')
    }catch{/* reported by provider */}finally{lock(false)}
  }
  return <article className="surface mistake">
    <div className="mistake-head">
      <input type="checkbox" title="选择此题重练或打印" aria-label={'选择题目 '+title} checked={checked} onChange={pick}/>
      <span className="tiny-tag">{kinds[q.kind]}</span>
      <Link className="mistake-title" to={link}>{title}</Link>
      <span className="push"/>
      <Star kind="question" id={v.id}/><Add id={v.id}/>
    </div>
    <div className="mistake-status">
      {(q.paper||q.focus||q.personal)&&<span>{titleOf(q.topic)}</span>}
      {v.wrong>0&&<span>失分 {v.wrong} 次</span>}
      {v.marked>0&&<span className="amber"><Flag/>{v.wrong?'有标记':'满分标记'}</span>}
      {miss.i.reason&&<span className="amber">{miss.i.reason}</span>}
      <span>上次 {latest.i.earned} / {latest.i.points} 分</span>
      <span>跨日全对 {Math.min(v.streak,3)} / 3</span>
      {v.active?<span className={cx(v.reviewAt<=Date.now()&&'amber')}><CalendarClock/>{v.reviewAt<=Date.now()?'已到期':showTime(v.reviewAt)+' 复习'}</span>:<span className="mint">{v.streak>=3?'跨日通过':'手动掌握'}</span>}
    </div>
    {first&&!view&&<div className="review-first-stem">
      {preview?<Rich s={preview}/>:<SheetImage q={q} zoom={false}/>}
    </div>}
    {n?.text&&view!=='note'&&<p className="note-preview">{n.text}</p>}
    <div className="mistake-actions actions">
      <button className="btn small" onClick={()=>train([q],title+' · 重练','retry')}><RotateCcw/>重练</button>
      {q.teaching?.card&&<Link className="btn small" to={'/question/'+q.id+'?view=step'}>练关键一步</Link>}
      {next&&<button className="btn small" onClick={()=>train([next],titleOf(next.topic)+' · 同考点练习')}><RefreshCw/>换同考点</button>}
      <button className="text-link" onClick={()=>toggle('stem')} aria-expanded={view==='stem'}><BookOpen/>题面<ChevronDown/></button>
      {!q.paper?.outside&&data.topicsMap.has(q.topic)&&<Link className="text-link" to={'/study/checks?topic='+q.topic}><ListChecks/>辨析概念</Link>}
      {!q.paper?.outside&&data.topicsMap.has(q.topic)&&<Link className="text-link" to={'/study/corrections?topic='+q.topic}>找错训练</Link>}
      {!q.paper?.outside&&data.topicsMap.has(q.topic)&&<Link className="text-link" to={'/study/today?topic='+q.topic}>学一课</Link>}
      <button className="text-link" onClick={()=>toggle('history')} aria-expanded={view==='history'}><History/>记录 ({v.history.length})</button>
      <button className="text-link" onClick={()=>toggle('note')} aria-expanded={view==='note'}><PenLine/>笔记</button>
      <span className="push"/>
      {(v.active||v.streak<3)&&<button className="text-link" disabled={busy} onClick={()=>void mark()}><Check/>{v.active?'标为掌握':'放回待复习'}</button>}
    </div>
    {view==='stem'&&<div className="review-extra stack">
      <Stem q={q} eager/><StaticOptions q={q}/>
      <details className="review-solution"><summary>展开参考解析</summary><Explanation q={q}/></details>
      <div className="between wrap"><TopicLink id={q.topic}/><Link to={link} className="text-link">完整题目与解析 <ArrowRight/></Link></div>
    </div>}
    {view==='note'&&<div className="review-extra"><Memo kind="question" id={v.id}/></div>}
    {view==='history'&&<div className="review-extra">
      {v.history.filter(x=>x.r.track===t&&!x.r.items.some(item=>isHidden(item.qid,p.reserved))).map(trial=><Link key={trial.r.id} className="mistake-log" to={'/run/'+trial.r.id+'?at='+trial.index}>
        <span className="meta">{showTime(trial.time)}</span><span>{trial.r.title}{trial.i.flag?' · 已标记':''}</span>
        <span className={cx(complete(trial.i)?'mint':'amber')}>{trial.i.earned} / {trial.i.points} 分</span><ArrowRight/>
      </Link>)}
    </div>}
  </article>
}
export default function ReviewPage(){
  const {t,data,h,p,train,loading,message}=useRoom()
  const [view,set]=useState<View>('active')
  const [reason,why]=useState(''),[query,search]=useState('')
  const [amount,count]=useState<number>()
  const [type,which]=useState(''),[whyHere,source]=useState('')
  const [picks,select]=useState<string[]>([])
  const [at,jump]=useState(1)
  const [tools,openTools]=useState(false),[filters,openFilters]=useState(false)
  const f=useSubjectFilter()
  const filterCount=[f.topic||f.chapter||f.subject,type,whyHere,reason].filter(Boolean).length
  const limit=amount??p.dailySize
  const all=[...h.reviews.values()].filter(v=>v.trigger&&!data.holds.has(v.id)&&!isHidden(v.id,p.reserved)&&data.byId.has(v.id)).sort((a,b)=>a.reviewAt-b.reviewAt)
  const remaining=all.filter(v=>v.active)
  const due=remaining.filter(v=>v.reviewAt<=Date.now())
  const entries=(view==='active'?remaining:view==='due'?due:all.filter(v=>!v.active)).filter(v=>{
    const q=data.byId.get(v.id)!
    if(type&&q.kind!==type||whyHere==='flag'&&!v.marked||whyHere==='full'&&(!v.marked||v.wrong)||whyHere==='loss'&&!v.wrong)return false
    return (f.topic?hasTopic(q,f.topic):f.chapter?belongsToChapter(q,f.chapter):q.chapter.startsWith(f.subject))&&(!reason||(lastMiss(v)?.i.reason??'未标注')===reason)&&(!query||match(qText(q)+' '+origin(q)+' '+(h.marks.get(t+':question:'+q.id)?.text??''),questionQuery(query)))
  })
  const selected=entries.filter(v=>picks.includes(v.id))
  const shortlist=selected.length?selected:entries.slice(0,limit)
  const qs=shortlist.map(v=>data.byId.get(v.id)!)
  const alt=variants(shortlist,data,h)
  const code=qs.length?paperCode({track:t,mode:'retry',created:0,items:qs.map(q=>({qid:q.id,points:q.points,response:'',flag:false}))},data.byId):''
  const pick=(id:string)=>{
    if(!picks.includes(id)&&picks.length>=100){message('一次最多勾选 100 道题',true);return}
    select(xs=>xs.includes(id)?xs.filter(x=>x!==id):[...xs,id])
  }
  const size=10,page=Math.max(1,Math.min(at,Math.ceil(entries.length/size)))
  useEffect(()=>{jump(1);select([])},[query,view,reason,f.subject,f.chapter,f.topic,type,whyHere,t])
  return <>
    <Crumbs items={['错题本']}/>
    <PageHead title="错题本" sub={names[t]+' · '+remaining.length+' 题待复习，其中 '+due.length+' 题已到期，'+(all.length-remaining.length)+' 题已掌握。'}>
      <button className="text-link review-more" aria-expanded={tools} aria-controls="review-tools" onClick={()=>openTools(!tools)}>关联复习<ChevronDown/></button>
      <div id="review-tools" className={cx('review-tools',tools&&'open')}>
        <Link className="btn" to="/study/figures?from=errors">错题图解</Link>
        <Link className="btn" to="/study/corrections?mode=errors">关联找错训练</Link>
        <Link className="btn" to="/study/checks?mode=errors"><ListChecks/>错题关联概念</Link>
        <Link className="btn" to="/agenda"><CalendarClock/>复习日历</Link>
        <Link className="btn" to="/records"><History/>学习记录</Link>
      </div>
    </PageHead>
    <div className="between section-filter review-status">
      <Segments label="错题状态" options={groups} value={view} onChange={set}/>
      <button className="text-link review-more" aria-controls="review-filters" aria-expanded={filters} onClick={()=>openFilters(!filters)}>筛选{filterCount?' '+filterCount:''}<ChevronDown/></button>
      <SearchBox value={query} onChange={search} placeholder="搜索考点、年份、题干或笔记"/>
    </div>
    <div id="review-filters" className={cx('filter-line actions review-filters',filters&&'open')}><Subjects f={f}/><span className="push"/><ChapterSelect f={f}/><TopicSelect f={f}/>
      <select aria-label="题型" value={type} onChange={e=>which(e.target.value)}><option value="">全部题型</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="收录原因" value={whyHere} onChange={e=>source(e.target.value)}><option value="">失分与标记</option><option value="loss">有过失分</option><option value="flag">有过标记</option><option value="full">仅满分标记</option></select>
      <select aria-label="失分原因" value={reason} onChange={e=>why(e.target.value)}><option value="">全部原因</option>{[...reasons,'未标注'].map(r=><option key={r}>{r}</option>)}</select>
      {!!filterCount&&<button className="text-link" onClick={()=>{f.setSubject('');why('');source('');which('')}}>清除筛选</button>}
    </div>
    <div className="study-columns">
      <div className="stack">
        {!!code&&<div className="mobile-review">
          <span>{selected.length?'已勾选 '+selected.length+' 题':'先练 '+qs.length+' 题'}</span>
          <button className="text-link" onClick={()=>document.getElementById('retry-panel')?.scrollIntoView()}>重练与打印 <ChevronDown/></button>
        </div>}
        {loading?<Loading/>:!entries.length?<div className="surface"><Empty icon={<Check/>} title={all.length?'当前筛选没有题目':'还没有错题记录'}>
        <p>{all.length?'可以切换复习状态，或更换筛选条件。':'评分后，失分题和标记题会进入这里。'}</p>
        <Link className="btn" to="/practice">专项练习 <ArrowRight/></Link>
      </Empty></div>:<>{entries.slice((page-1)*size,page*size).map((v,i)=><Mistake first={i===0} key={v.id} v={v} q={data.byId.get(v.id)!} checked={picks.includes(v.id)} pick={()=>pick(v.id)}/>)}
      <Pager total={entries.length} size={size} page={page} onPage={n=>{jump(n);window.scrollTo(0,0)}} noun="题"/></>}</div>
      <aside className="stack retry-area" id="retry-panel">
        <div className="surface pad stack">
          <div className="between"><h3>{selected.length?'已选 '+selected.length+' 题':'按当前范围重练'}</h3><span className="meta">{entries.length} 题</span></div>
          {selected.length?<div className="between sub"><span>最多勾选 100 题</span><button className="text-link" onClick={()=>select([])}>清空勾选</button></div>:<label className="between sub">一次最多练几题<CountInput n={limit} set={count}/></label>}
          <button className="btn primary block" disabled={!qs.length} onClick={()=>train(qs,names[t]+' · 错题重练','retry')}><RotateCcw/>原题重练 {qs.length} 题</button>
          <button className="btn block" disabled={!alt.length} onClick={()=>train(alt,names[t]+' · 同考点练习')}><RefreshCw/>换同考点 {alt.length} 题</button>
          {code&&<Link to={'/print/review-'+code+'/paper'} className="btn block"><Printer/>打印复习题册</Link>}
          <p className="meta">可勾选原题，切换筛选会清空勾选。未勾选时从最早到期的题开始。换题优先找同考点未练过的题。</p>
        </div>
        <div className="surface pad stack">
          <h3>复习间隔</h3>
          <p className="sub">失分或标记后一天再做。不作标记并跨日全对一次，下一次间隔 3 天，再全对一次间隔 7 天。连续三个不同日期全对后转入已掌握，当天重做不重复累计。</p>
          <p className="sub">再次失分或标记会重新开始。也可以手动标为掌握，历史和笔记会保留。</p>
          {p.reserved.length>0&&<Link to="/papers" className="text-link">保留年份已隐藏 <ArrowRight/></Link>}
        </div>
      </aside>
    </div>
  </>
}
