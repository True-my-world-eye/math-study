import {useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {ArrowRight,ChartNoAxesCombined,Clock3,FileCheck2,ListChecks,LockKeyhole,Play,Printer,BookOpen,Timer,LockKeyholeOpen} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,Crumbs,cx,Empty,Loading,Missing,PageHead,QLink,Section,Segments} from '../ui/Kit'
import {firstHold} from '../core/protection'
import {HoldLink} from '../ui/StudyHold'
import {Reserve,LocalMissing,Locked} from '../ui/Bank'
import {currentYear,examTitle,introYears,kinds,names,type Question} from '../core/model'
import {forVariant,variantTitle,yearVariants} from '../core/select'
import {asEntry,earnedSum,pointsSum,statusTitle} from '../core/run'
import {showDate} from '../core/history'
const eras=[['all','全部年份'],['modern','2021 至今'],['classic','1997–2020'],['old','早年选题'],['reserved','已保留']] as const
type Era=typeof eras[number][0]
const label=(y:number)=>y===currentYear?'回忆版':y<introYears?'早年选题':y>=2021?'现行结构':'历史卷'
function Year({y}:{y:number}){
  const {data,p,h}=useRoom()
  const locked=p.reserved.includes(y)
  const qs=data.paperMap.get(y)!
  const r=h.recent.find(r=>r.year===y&&r.mode==='paper')
  const done=qs.filter(q=>h.used.has(q.id)).length
  return <article className={cx('surface year-tile',locked&&'is-locked')}>
    <div className="between"><Link to={'/paper/'+y}><h3>{y}</h3></Link><Reserve year={y} compact/></div>
    <Link to={'/paper/'+y} className="year-content">
      <div className="year-details">{qs.length} 题<span>·</span>{y<introYears?yearVariants(qs).length>1?'合编选题':'分值暂估':pointsSum(qs)+' 分'}</div>
      <div className="between">
        {locked?<span className="row mint"><LockKeyhole/>已保留</span>:r?<span className={cx(r.state==='done'?'mint':'amber')}>{r.state==='done'?earnedSum(r.items)+' / '+pointsSum(r.items)+' 分':statusTitle(r)}</span>:<span className={cx(y===currentYear&&'amber')}>{done?'已练 '+done+' 题':label(y)}</span>}
        <ArrowRight/>
      </div>
    </Link>
  </article>
}
export function Papers(){
  const {data,loading,p,t,profile}=useRoom()
  const [era,change]=useState<Era>('all')
  const [batch,set]=useState<'add'|'release'>()
  const filter=(y:number)=>era==='all'||era==='modern'&&y>=2021||era==='classic'&&y<2021&&y>=introYears||era==='old'&&y<introYears||era==='reserved'&&p.reserved.includes(y)
  const lastTwo=data.years.filter(y=>y<currentYear&&y>=introYears).slice(0,2)
  const rows=data.years.filter(filter)
  const sections=[['近年试题',rows.filter(y=>y>=2021)],['历年试卷',rows.filter(y=>y>=introYears&&y<2021)],['早年选题',rows.filter(y=>y<introYears)]] as const
  const commit=()=>{
    if(!batch)return
    void profile(v=>v.reserved=batch==='release'?[]:Array.from(new Set([...v.reserved,...lastTwo])).sort((a,b)=>b-a))
    set(undefined)
  }
  return <>
    <PageHead title="历年真题" sub={data.hasPapers?names[t]+' · '+data.years.length+' 个年份，共 '+data.annual.length.toLocaleString('en-US')+' 题。保留年份可以留到考前再打开。':'按年份整卷练习，或按考点挑题。'}>
      {data.hasPapers&&<Link className="btn" to="/papers/solutions"><BookOpen/>真题研读</Link>}
      <Link className="btn" to="/papers/distribution"><ChartNoAxesCombined/>考点分布</Link>
      <Link className="btn" to="/practice?source=annual"><ListChecks/>按考点练</Link>
      <Link className="btn primary" to="/mock"><Timer/>全真模拟</Link>
    </PageHead>
    {loading?<Loading/>:!data.hasPapers?<LocalMissing/>:<>
      <div className="paper-actions">
        <Segments label="查看年份" options={eras} value={era} onChange={change}/>
        <div className="actions">
          {lastTwo.length>0&&!lastTwo.every(y=>p.reserved.includes(y))&&<button className="btn small" onClick={()=>set('add')}><LockKeyhole/>保留 {lastTwo.join('、')}</button>}
          {p.reserved.length>0&&<button className="text-link" onClick={()=>set('release')}><LockKeyholeOpen/>解除全部保留 ({p.reserved.length})</button>}
        </div>
      </div>
      <div className="paper-hint"><p>2027 为考后回忆版，可能有勘误。1987–1996 年按原资料编排，部分年份含不同试卷的相同题目。题量按收录条目统计。</p><Link className="text-link" to="/sources">版本说明 <ArrowRight/></Link></div>
      {!rows.length&&<Empty title="目前没有保留的年份"><button className="btn" onClick={()=>change('all')}>查看全部年份</button></Empty>}
      {sections.map(([heading,years])=>years.length>0&&<section className="year-group" key={heading}>
        <Section title={heading} meta={years.length+' 年'}/>
        <div className="year-grid">{years.map(y=><Year y={y} key={y}/>)}</div>
      </section>)}
    </>}
    {batch&&<Ask title={batch==='add'?'保留最近两套往年卷':'解除所有保留年份'} confirm={batch==='add'?'确认保留':'全部解除'} close={()=>set(undefined)} yes={commit}>
      {batch==='add'?<><p>{names[t]} {lastTwo.join('、')} 年真题将从搜索、组卷、练习与复盘入口隐藏。历史记录会保留，进行中试卷的计时不会暂停。</p><p>2027 回忆版保留状态不变。教材原页不受此设置影响。</p></>:<p>将恢复{names[t]}中 {p.reserved.length} 个年份的全部题目，搜索、错题本和自定义试卷也会重新显示它们。</p>}
    </Ask>}
  </>
}
export function TimeInput({minutes,set,defaultTime=180}:{minutes:number,set:(v:number)=>void,defaultTime?:number}){
  return <div className="time-input actions">
    <button type="button" className={cx('pill',minutes===0&&'on')} aria-pressed={!minutes} onClick={()=>set(0)}>不限时</button>
    <button type="button" className={cx('pill',minutes===defaultTime&&'on')} aria-pressed={minutes===defaultTime} onClick={()=>set(defaultTime)}>{defaultTime} 分钟</button>
    <label className="row"><input className="count-input" aria-label="自定义时长（分钟）" type="number" min={0} max={720} value={minutes||''} placeholder="0" onChange={e=>set(Math.max(0,Math.min(720,Math.floor(Number(e.target.value)))))} /> 分钟</label>
  </div>
}
export function PaperStats({rows}:{rows:Question[]}){
  return <div className="paper-stats">
    {Object.entries(kinds).map(([id,kind])=>{
      const items=rows.filter(q=>q.kind===id)
      return !!items.length&&<div key={id}><span>{kind}</span><b>{items.length}<small> 题</small></b><span>{pointsSum(items)} 分</span></div>
    })}
  </div>
}
function YearInfo({rows,year:y}:{rows:Question[],year:number}){
  const {t,begin,h,loading,data}=useRoom()
  const variants=yearVariants(rows)
  const [params,choose]=useSearchParams()
  const v=variants.find(s=>s===params.get('variant'))??variants[0]
  const [minutes,set]=useState(180)
  const [peek,show]=useState(false)
  const [ask,open]=useState(false)
  const items=forVariant(rows,v),title=examTitle(t,y)+variantTitle(v)
  const hold=firstHold(items.map(asEntry),data)
  const free=items.filter(q=>!data.holds.has(q.id))
  const records=h.recent.filter(r=>r.year===y&&r.items[0].qid===items[0]?.id)
  const recent=records.find(r=>r.state!=='done')
  const start=(practice=false)=>{open(false);void begin(practice?'practice':'paper',title,items.map(asEntry),practice?0:minutes,y)}
  const counts=items.filter(q=>!q.answer).length
  const numeric=items.filter(q=>q.kind==='fill'&&q.answer).length
  if(!items.length)return <Missing/>
  return <>
    <PageHead title={title} sub={items.length+' 题 · '+(y<introYears?'建议练习分值 ':'满分 ')+pointsSum(items)+' 分'}>
      <Reserve year={y}/>
      {hold?.reason!=='reserved'&&<Link className="btn" to={'/print/year-'+y+'/paper?variant='+encodeURIComponent(v)}><Printer/>打印空白卷</Link>}
    </PageHead>
    {variants.length>1&&<div className="variant-picker"><Segments options={variants.map(n=>[n,n+' 卷'] as const)} label="原卷编号" value={v} onChange={n=>{choose({variant:n},{replace:true});show(false)}}/></div>}
    <div className="study-columns">
      <section className="stack">
        {recent&&<div className="surface pad-sm between wrap resume-panel">
          <span>{statusTitle(recent)}　·　第 {recent.cursor+1} / {recent.items.length} 题</span>
          <Link className="btn small primary" to={'/run/'+recent.id}>{recent.state==='grading'?'继续自评':'继续作答'}<ArrowRight/></Link>
        </div>}
        <div className="surface pad stack">
          <h2>试卷结构</h2>
          <PaperStats rows={items}/>
          {y===currentYear&&<div className="info-copy amber">本套为 2027 考后回忆整理版，题干、选项或解答仍有修订可能。请留意交卷后的校勘提示。</div>}
          {y<introYears&&<div className="info-copy amber">按资料中的原卷编号区分早年选题。试卷可能含旧纲内容，练习按客观题 5 分、解答题 10 分自评。{items.some(q=>q.paper?.printedPoints)&&'题面中标出的分值会在题旁另列。'}</div>}
          {y>=introYears&&y<2021&&<div className="info-copy">本套保留早期题型、编号与分值结构。注意对照现行大纲，复习时可跳过不再考查的内容。</div>}
          <p className="sub">{items.length-counts} 题可自动核对{numeric>0?'，其中 '+numeric+' 道填空支持数值算式':''}。其余 {counts} 题请对照解答自评。纸上完成的题记得标记，留空且未标记计零分。交卷后可调整分数。</p>
          <div className="line"/>
          {hold&&<div className="info-copy amber stack"><span>本卷有 {items.length-free.length} 题因保留或正在作答而隐藏。{hold.reason==='reserved'?'请检查 '+hold.year+' 年'+names[hold.track]+'的保留设置。':'交卷后可重新开始整卷。'}</span>
            {(hold.reason!=='exam'||hold.run!==recent?.id)&&<div><HoldLink hold={hold}/></div>}</div>}
          <h3>整卷计时</h3>
          <TimeInput minutes={minutes} set={set}/>
          <p className="meta">{minutes?'计时按实际截止时间计算，退出和刷新不暂停。到时自动交卷，关闭后再打开会补结算。':'不限时整卷完成后统一查看答案。'}</p>
          <div className="actions">
            <button disabled={loading||!!hold} className="btn primary large" onClick={()=>open(true)}><Play/>开始整卷</button>
            <button disabled={loading||!!hold} className="btn large" onClick={()=>start(true)}><ListChecks/>逐题练习</button>
          </div>
        </div>
        {free.length>0&&<div className="surface year-preview">
          <button className="between" aria-expanded={peek} onClick={()=>show(!peek)}><strong>{peek?'收起试题':'浏览题目与考点'}</strong><span className="row">{peek?'收起':'展开后可见题面'}<ArrowRight/></span></button>
          {peek&&free.map(q=><QLink q={q} key={q.id} preview/>)}
        </div>}
      </section>
      <aside className="stack">
        {hold?.reason!=='reserved'&&<div className="surface side-links">
          <h3><Printer/>纸上作答</h3>
          <Link to={'/print/year-'+y+'/paper?variant='+encodeURIComponent(v)}>空白题册 <ArrowRight/></Link>
          <Link to={'/print/year-'+y+'/sheet?variant='+encodeURIComponent(v)}>答题卡 <ArrowRight/></Link>
          <p>开始整卷后，可在答题卡中一次录入整组选择题。交卷后可打印解析。</p>
        </div>}
        <div className="surface side-links">
          <h3><Clock3/>本卷记录</h3>
          {records.length?records.slice(0,6).map(r=><Link to={'/run/'+r.id} key={r.id}>{showDate(r.created)}<span>{r.state==='done'?earnedSum(r.items)+' / '+pointsSum(r.items)+' 分':statusTitle(r)} <ArrowRight/></span></Link>):<p>还没有本卷记录。</p>}
          <Link to="/records">全部记录 <FileCheck2/></Link>
        </div>
        <Link className="text-link" to="/scope"><BookOpen/>当前考试范围</Link>
      </aside>
    </div>
    {ask&&!hold&&<Ask title="开始一份新试卷" close={()=>open(false)} yes={()=>start()} confirm={minutes?'开始计时':'开始作答'}>
      <p>{title}，共 {items.length} 题，{minutes?minutes+' 分钟，到时自动交卷':'不限时'}。交卷后才能查看答案与解析。</p>
      {recent&&<p>已有的作答记录将保留，可从学习记录继续。</p>}
    </Ask>}
  </>
}
export function YearPage(){
  const {year}=useParams()
  const {data,loading,p}=useRoom()
  const y=Number(year)
  if(loading)return <Loading/>
  const rows=data.paperMap.get(y)
  return <>
    <Crumbs items={[[('历年真题'),'/papers'],y+' 年']}/>
    {!data.hasPapers?<LocalMissing/>:p.reserved.includes(y)?<Locked year={y}/>:rows?.length?<YearInfo key={y} rows={rows} year={y}/>:<Missing title="未找到这一年的真题"/>}
  </>
}
