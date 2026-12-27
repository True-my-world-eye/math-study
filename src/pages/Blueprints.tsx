import {newId} from '../core/edition'
import {useMemo,useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowRight,BookOpen,Check,ChevronDown,Clock3,FilePenLine,Layers3,Plus,Printer,Save,Shuffle,Trash2,X} from 'lucide-react'
import {Ask,Crumbs,cx,Dialog,Loading,PageHead,Segments,SearchBox} from '../ui/Kit'
import {useRoom} from '../ui/Room'
import {TimeInput} from './Papers'
import {match} from '../core/library'
import {names,kinds,subjectName,type Subject} from '../core/model'
import {usedInRuns} from '../core/run'
import {db} from '../core/store'
import {defaultPatterns,formats,countOf,part,patternSchema,pickPattern,scopeTitle,totalOf,validFor,type Pattern,type Portions,type Preset} from '../core/blueprint'

const sources=[['original','仅原创'],['annual','仅真题'],['mix','混合']] as const
const modes=[['each','分配题量'],['total','合并抽取']] as const
const years=Array.from({length:31},(_,j)=>2027-j)
const options=years.map(y=><option key={y} value={y}>{y}</option>)
function RangeModal({current,close,ok}:{current:string[],close:()=>void,ok:(targets:string[])=>void}){
  const {t,data}=useRoom()
  const [choice,select]=useState(current)
  const [query,search]=useState('')
  const [subject,show]=useState<Subject>(data.subjects[0])
  const picking=(target:string)=>{
    const on=choice.includes(target)
    return <label className={cx('check-line',on&&'mint')}>
      <input type="checkbox" checked={on} disabled={!on&&choice.length>=40} onChange={()=>select(on?choice.filter(k=>k!==target):[...choice,target])}/>
      {scopeTitle(target,t)}{target.startsWith('s-')?'（整科）':''}
    </label>
  }
  const rows=data.chapters.filter(c=>query||c.subject===subject).map(c=>{
    const all=data.topics.filter(v=>v.chapter===c.id)
    const topics=match(c.title,query)?all:all.filter(v=>match(v.title+' '+v.aliases,query))
    return {c,topics}
  }).filter(v=>v.topics.length)
  return <Dialog title="选择练习范围" close={close} wide cls="range-modal">
    <div className="between wrap range-rail">
      <div className="actions">{data.subjects.map(s=><button className={cx('pill',subject===s&&!query&&'on')} key={s} onClick={()=>{search('');show(s)}}>{subjectName(s,t)}</button>)}</div>
      <SearchBox value={query} onChange={search} placeholder="跨科搜索章节、考点"/>
    </div>
    <div className="range-body" key={subject+!!query}>
      {!query&&<div className="range-sub">{picking('s-'+subject)}<span className="meta">选整科只占一行。也可单选章节，或展开挑考点。</span></div>}
      {rows.map(({c,topics})=><section key={c.id} className="range-section">
        {picking('c-'+c.id)}
        <details open={!!query}>
          <summary>{topics.length} 个考点 <ChevronDown/></summary>
          <div className="range-topics">{topics.map(tp=><div key={tp.id}>{picking('t-'+tp.id)}</div>)}</div>
        </details>
      </section>)}
      {!rows.length&&<p className="sub">没有找到该考点，可减短关键词。</p>}
    </div>
    <div className="modal-foot">
      <span className="meta">已选 {choice.length} / 40</span><button className="text-link" onClick={()=>select([])}>清空</button><span className="push"/>
      <button className="btn primary" disabled={!choice.length} onClick={()=>ok(choice)}><Check/>采用所选</button>
    </div>
  </Dialog>
}
function Quotas({name,value,avail,change,drop}:{name:string,value:Portions,avail:Portions,change:(v:Partial<Portions>)=>void,drop?:()=>void}){
  return <div className="quota-row">
    <div className="quota-caption">{name}</div>
    {formats.map(k=><label key={k} className={cx('quota-field',avail[k]<value[k]&&'low')}>
      <span>{kinds[k]}</span>
      <input aria-label={name+' '+kinds[k]+'题量'} inputMode="numeric" type="number" min={0} max={100} placeholder="0" value={value[k]||''}
        onChange={e=>change({[k]:Math.max(0,Math.min(100,Math.floor(Number(e.target.value))))})}/>
      <small title={'可选 '+avail[k]+' 题'}>/ {avail[k]}</small>
    </label>)}
    <b className="quota-count">{countOf(value)} 题</b>
    {drop&&<button className="icon quota-del" aria-label={'移除 '+name} onClick={drop}><X/></button>}
  </div>
}

function Editor({initial,repeat}:{initial:Pattern,repeat:boolean}){
  const {t,p,data,h,message,report,profile}=useRoom()
  const nav=useNavigate()
  const [pattern,edit]=useState(initial),[selected,active]=useState<Preset>()
  const [modal,show]=useState<'range'|'start'|'delete'|'update'>()
  const [fresh,strict]=useState(false),[busy,lock]=useState(false)
  const [previous,undo]=useState<{pattern:Pattern,selected?:Preset}>()
  const presetList=p.presets??[],id=selected?.id??''
  const examples=defaultPatterns(t)
  const used=useMemo(()=>usedInRuns(h.recent,t),[h,t])
  const res=useMemo(()=>pickPattern(t,pattern,data.available,p.reserved,used,fresh),[t,pattern,data,p.reserved,used,fresh])
  const valid=patternSchema.safeParse(pattern).success&&validFor(pattern,t)
  const ready=valid&&!res.errors.length&&!busy
  const update=(fields:Partial<Pattern>)=>edit({...pattern,...fields})
  const close=()=>show(undefined)
  const load=(value:Pattern,saved?:Preset)=>{
    undo({pattern,selected})
    edit(value);active(saved);strict(false)
  }
  const drop=(target:string)=>update({rows:pattern.rows.filter(v=>v.target!==target)})
  const create=async(action:'practice'|'custom'|'print')=>{
    if(!ready)return
    close();lock(true)
    try{
      const r=await db.drawPattern(t,data.all,pattern,fresh,action)
      nav(action==='print'?'/print/'+r.id+'/paper':'/run/'+r.id)
    }catch(e){report(e)}finally{lock(false)}
  }
  const save=async(action:'add'|'update'|'delete')=>{
    const next=action==='add'?newId():id
    close()
    const ok=await profile(v=>{
      const list=v.presets??[]
      if(action==='add'&&list.length>=40)throw Error('本卷种已保存 40 份，请先移除不再使用的预设')
      const prior=list.find(k=>k.id===next)
      if(action!=='add'&&(!prior||JSON.stringify(prior)!==JSON.stringify(selected)))throw Error('预设已在其他页面修改，请重选后再操作')
      if(action==='delete'){v.presets=list.filter(k=>k.id!==next);return}
      const parsed=patternSchema.parse(pattern)
      if(list.some(k=>k.id!==next&&k.pattern.title===parsed.title))throw Error('相同名称的预设已存在，请换个名称或选中原预设后更新')
      const saved:Preset={id:next,pattern:parsed}
      v.presets=[saved,...list.filter(k=>k.id!==next)]
    })
    if(ok){active(action==='delete'?undefined:{id:next,pattern:patternSchema.parse(pattern)});message(action==='delete'?'已删除预设，已有记录保留':'已保存到'+names[t]+'组卷预设')}
  }
  const flags=pattern.source!=='original'
  const parts=pattern.per==='each'?pattern.rows:[pattern.total]
  const counts=formats.map(k=>parts.reduce((s,v)=>s+v[k],0))
  return <>
    <Crumbs items={[[('专项练习'),'/practice'],'专项组卷']}/>
    <PageHead title="专项组卷" sub={names[t]+' · 给不同章节分配题量，或把多个考点合在一起抽。保存预设后可再次组卷。'}>
      <Link to="/build" className="btn"><FilePenLine/>手动选题</Link>
      <Link to="/mock" className="btn"><Clock3/>全真模拟</Link>
    </PageHead>
    {repeat&&<div className="info-copy">已载入上次试卷的范围和题量。本次按现在的保留年份和题库重新抽题。</div>}
    <div className="pattern-layout">
      <div className="stack">
        <section className="surface pad stack pattern-pick">
          <div className="actions"><span className="sub">试试</span>{examples.map(v=><button className="pill" key={v.title} onClick={()=>load(v)}>{v.title}</button>)}
            {previous&&<button className="text-link" onClick={()=>{edit(previous.pattern);active(previous.selected);undo(undefined)}}>撤回套用</button>}
          </div>
          <div className="line"/>
          <div className="between wrap">
            <div className="row"><h3>题源</h3><Segments label="题源" options={sources} value={pattern.source} onChange={source=>update({source})}/></div>
            {flags&&<div className="actions year-pair">
              <select aria-label="真题起始年份" value={pattern.from} onChange={e=>update({from:+e.target.value})}>{options}</select> 至
              <select aria-label="真题结束年份" value={pattern.to} onChange={e=>update({to:+e.target.value})}>{options}</select>
            </div>}
          </div>
          {flags&&<p className={cx('meta',(!data.hasPapers||pattern.to===2027)&&'amber')}>{!data.hasPapers?'未加载历年真题，当前只能抽取原创题。':'年份只限制真题。排除旧纲、题设存疑和已保留卷。'+(pattern.to===2027?'含 2027 回忆版，请核对版本。':'')}</p>}
          <div className="actions pattern-checks">
            <label className="check-line"><input type="checkbox" checked={pattern.mainOnly} onChange={e=>update({mainOnly:e.target.checked})}/>仅按主考点匹配</label>
            <label className="check-line"><input type="checkbox" checked={fresh} onChange={e=>strict(e.target.checked)}/>只抽未入卷题目（仅本次）</label>
          </div>
        </section>
        <section className="surface pad stack">
          <div className="between wrap">
            <div className="row"><h2>范围与题量</h2><span className="meta">{pattern.rows.length} 组</span></div>
            <Segments label="题量分配" options={modes} value={pattern.per} onChange={per=>update({per})}/>
          </div>
          {pattern.per==='total'&&<div className="actions merged-targets">{pattern.rows.map(v=><button className="pill on" key={v.target} onClick={()=>drop(v.target)} aria-label={'移除 '+scopeTitle(v.target,t)}>{scopeTitle(v.target,t)}<X/></button>)}</div>}
          <div>
            <div className="quota-row quota-header"><span>{pattern.per==='total'?'范围':'按范围'}</span>{formats.map(k=><span key={k}>{kinds[k]}</span>)}<span>合计</span></div>
            {res.rows.map((v,j)=><Quotas key={v.target} name={scopeTitle(v.target,t)} value={v} avail={v.available}
              change={diff=>v.target==='total'?update({total:{...pattern.total,...diff}}):update({rows:pattern.rows.map((row,i)=>i===j?{...row,...diff}:row)})}
              drop={v.target==='total'?undefined:()=>drop(v.target)}/>)}
          </div>
          <div className="actions">
            <button className="btn small" onClick={()=>show('range')}><Plus/>选择章节与考点</button>
            <span className="meta">输入抽题数，斜线右侧是各范围的可用题数。</span>
          </div>
          <p className="meta">一道题可能涉及多章。同一张卷会自动避开重复题，按单选、填空、解答的顺序排列，使用各题原有分值。</p>
        </section>
        <section className="surface pad stack preset-list">
          <div className="between"><h3>我的预设</h3><span className="meta">{names[t]}　{presetList.length} / 40</span></div>
          {!presetList.length&&<p className="sub">常练的范围可以保存下来。预设保留题源、年份、题量和限时，不固定题号。</p>}
          {presetList.map(v=><button key={v.id} className="preset-row between" aria-pressed={id===v.id} onClick={()=>load(v.pattern,v)}>
            <Layers3/><div><strong>{v.pattern.title}</strong><small>{sources.find(k=>k[0]===v.pattern.source)?.[1]}　{v.pattern.source!=='original'&&v.pattern.from+'–'+v.pattern.to+' 年　'}{v.pattern.rows.length} 组　{totalOf(v.pattern)} 题</small></div>
            <span>{id===v.id?'已载入':'套用'} <ArrowRight/></span>
          </button>)}
        </section>
      </div>
      <aside className="stack pattern-side">
        <section className="surface pad stack">
          <div className="between"><h3>本次抽题</h3><strong className="mint">{res.n} 题</strong></div>
          <div className="pattern-amounts">{formats.map((k,j)=><div key={k}><b>{counts[j]}</b><span>{kinds[k]}</span></div>)}</div>
          {!res.errors.length?<p className="sub">去重后可选 {res.available} 题。可抽 {res.fresh} 道新题。</p>:<div className="amber pattern-error" role="status"><p>{res.errors.slice(0,4).join('，')}{res.errors.length>4?'等':''}。</p>
            <p>不同范围可能需要同一题。可调小题量、放宽范围或切换题源。</p></div>}
          <label className="stack pattern-title"><span>试卷与预设名称</span><input value={pattern.title} maxLength={60} placeholder="输入名称" onChange={e=>update({title:e.target.value})}/></label>
          {!pattern.title.trim()&&<span className="amber meta">请先填写名称</span>}
          <div className="actions">
            <button className="text-link accent" onClick={()=>void save('add')} disabled={!valid}><Save/>{selected?'另存为新预设':'保存预设'}</button>
            {selected&&<><button className="text-link" disabled={!valid} onClick={()=>show('update')}>更新预设</button><button className="icon" onClick={()=>show('delete')} aria-label="删除预设"><Trash2/></button></>}
          </div>
          <div className="line"/>
          <button className="btn primary" disabled={!ready} onClick={()=>void create('practice')}><BookOpen/>逐题练习 · 不限时</button>
          <div className="line"/>
          <TimeInput minutes={pattern.minutes} defaultTime={60} set={minutes=>update({minutes})}/>
          <button className="btn" disabled={!ready} onClick={()=>show('start')}><Shuffle/>生成试卷</button>
          <button className="text-link" disabled={!ready} onClick={()=>void create('print')}><Printer/>存为不限时卷并打印</button>
          <p className="meta">整卷交卷后才显示解析。未提交的卷也计入已入卷题目，不改变手动选题的草稿。</p>
          {!!p.reserved.length&&<Link to="/papers" className="text-link">已跳过 {p.reserved.length} 个保留年份 <ArrowRight/></Link>}
        </section>
      </aside>
    </div>
    {modal==='start'&&<Ask title="开始这份专项卷" close={close} yes={()=>void create('custom')} confirm={pattern.minutes?'开始计时':'开始作答'}>
      {pattern.title}，共 {res.n} 题。{pattern.minutes?pattern.minutes+' 分钟，开始后不可暂停。':'本卷不限时。'}
    </Ask>}
    {modal==='range'&&<RangeModal current={pattern.rows.map(v=>v.target)} close={close} ok={targets=>{
      update({rows:targets.map(k=>pattern.rows.find(v=>v.target===k)??part(k))});close()
    }}/>}
    {(modal==='update'||modal==='delete')&&selected&&<Ask close={close} title={modal==='delete'?'删除此预设':'更新预设'} confirm={modal==='delete'?'删除预设':'确认更新'} danger={modal==='delete'} yes={()=>void save(modal)}>
      {modal==='delete'?'将移除「'+selected.pattern.title+'」，已生成的卷和成绩仍会保留。':'用当前配置替换「'+selected.pattern.title+'」。已有作答不变。'}
    </Ask>}
  </>
}
export default function Blueprints(){
  const {t,h,loading}=useRoom()
  const [params]=useSearchParams()
  if(loading)return <Loading/>
  const repeat=h.recent.find(r=>r.id===params.get('repeat'))?.pattern
  const target=params.get('target')
  let initial=defaultPatterns(t)[0]
  if(target){
    const candidate={...initial,rows:[part(target)]}
    if(patternSchema.safeParse(candidate).success&&validFor(candidate,t))initial={...candidate,title:scopeTitle(target,t).slice(0,60)}
  }
  return <Editor key={t+params.toString()} initial={repeat??initial} repeat={!!repeat}/>
}
