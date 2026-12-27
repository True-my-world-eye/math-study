import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowRight,Check,ChevronRight,Eye,FilePenLine,Layers,Play,Plus,RefreshCw,Save,Search,Shuffle,Trash2,X} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,cx,Dialog,Empty,Loading,PageHead} from '../ui/Kit'
import {CountInput} from '../ui/Bank'
import {Stem,StaticOptions} from '../ui/Exercise'
import {AnnualStem} from '../ui/AnnualStem'
import {newId} from '../core/edition'
import {db} from '../core/store'
import {asEntry} from '../core/run'
import {SaveSet,SetsLink} from '../ui/SaveSet'
import {commitMix,defaultMix,examCounts,findPool,mixName,mixPresetSchema,nextMix,sourceLabel,sourceOf,topicSelection,type Mix,type MixPreset} from '../core/custom'
import {directTerms,subjectFor} from '../core/term-search'
import {match,titleOf,uniqueKey,topicIds} from '../core/library'
import {currentYear,subjectName,introYears,origin,names,kinds,type Topic,type Question} from '../core/model'
import '../styles/custom.css'

const typeList=['choice','fill','written','judge'] as const
const standardSources=['annual','basic','method'] as const
const sourceList=[...standardSources,'personal'] as const
const statusList=[['all','不限'],['new','未做过'],['wrong','我的错题'],['star','已收藏'],['seen','已做过']] as const
const years=Array.from({length:currentYear-1986},(_,j)=>currentYear-j)
const toggle=<T,>(rows:T[],v:T)=>rows.includes(v)?rows.filter(k=>k!==v):[...rows,v]
type Inputs={f:Mix,change:(fields:Partial<Mix>)=>void}

type Picker={chapter:string,search:string}
type MixDraft={filter:Mix,picker:Picker,fixed?:string[],avoid:string[],batch:string[],aside:number}
// Limited to this tab and to the router history entry. Never put private
// queries, question data, or solutions in a URL or a persistent store.
const recentMixes=new Map<string,MixDraft>()
function RangePicker({f,change,picker,setPicker,amount}:Inputs&{picker:Picker,setPicker:(v:Picker)=>void,amount:number}){

  const {data,t,note}=useRoom()
  const read=new Set(data.topics.filter(v=>note('topic',v.id)?.read).map(v=>v.id))
  const {chapter,search}=picker
  const query=(search:string)=>setPicker({chapter,search})
  const active=data.chapters.find(c=>c.id===chapter)!,s=active.subject
  const chapters=data.chapters.filter(c=>c.subject===s)
  const all=new Set(f.topics)
  const count=(topics:Topic[])=>topics.filter(v=>all.has(v.id)).length
  const forChapter=(id:string)=>data.topics.filter(v=>v.chapter===id)
  const here=forChapter(chapter)
  const selected=count(here)
  const terms=directTerms(search),subject=subjectFor(search)
  const list=search.trim()?data.topics.filter(v=>subject?v.chapter.startsWith(subject):terms.length?
    terms.some(term=>term.topic.id===v.id):
    match(v.title+' '+v.aliases+' '+v.formula+' '+data.chapters.find(c=>c.id===v.chapter)?.title,search)):here
  const choose=(topics:Topic[])=>{
    const next=new Set(all)
    const remove=count(topics)===topics.length
    for(const tp of topics)if(remove)next.delete(tp.id);else next.add(tp.id)
    change({topics:data.topics.filter(v=>next.has(v.id)).map(v=>v.id)})
  }
  const focus=(chapter:string)=>setPicker({chapter,search:''})
  const jump=()=>{
    const target=document.getElementById('mix-draw')
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'start'})
  }
  const full=data.topics.filter(v=>v.chapter.startsWith(s))
  const selectedChapters=data.chapters.filter(c=>count(forChapter(c.id))>0)
  return <section className="surface mix-range">
    <div className="mix-head">
      <h2>考点范围</h2>
      <span>{all.size?'已选 '+selectedChapters.length+' 章 · '+all.size+' 个考点':f.studied?'已读 '+read.size+' 个考点':'不限考点'}</span>
      <button type="button" className="text-link accent mix-skip" onClick={jump}>本组练习 · {amount} 题<ArrowRight/></button>
      {all.size>0&&<button type="button" className="text-link" onClick={()=>change({topics:[]})}>清空已选</button>}
    </div>
    {(read.size>0||f.studied)&&<div className={cx('mix-read',f.studied&&'selected')}>
      <label className="check-line"><input type="checkbox" checked={!!f.studied} onChange={e=>change({studied:e.target.checked})}/>只练已读考点</label>
      <Link to="/course">全程复习 · 已读 {read.size} 节<ArrowRight/></Link>
      {f.studied&&<p>只收录主考点和关联考点都标为已读的题。{all.size?'当前所选范围内已读 '+f.topics.filter(id=>read.has(id)).length+' 节。':'可再勾选章节或考点缩小范围。'}</p>}
    </div>}
    <div className="mix-tabs">
      <div className="actions">{data.subjects.map(k=><button key={k} aria-pressed={s===k&&!search} onClick={()=>focus(data.chapters.find(c=>c.subject===k)!.id)}>
        {subjectName(k,t)}{count(data.topics.filter(tp=>tp.chapter.startsWith(k)))>0&&<Check/>}
      </button>)}</div>
      <label className="searchbox"><Search/><input type="search" maxLength={160} placeholder="搜考点或公式" value={search} aria-label="搜考点或公式" onChange={e=>query(e.target.value)}/></label>
    </div>
    <div className={cx('mix-grid',!!search.trim()&&'searching')}>
      {!search.trim()&&<div className="mix-chapters">
        <button className="mix-pick-all" onClick={()=>choose(full)}>{count(full)===full.length?'取消本科目':'选整个科目'}<span>{full.length}</span></button>
        {chapters.map((c,i)=>{
          const n=count(forChapter(c.id))
          return <button key={c.id} aria-pressed={c===active} onClick={()=>focus(c.id)}><small>{String(i+1).padStart(2,'0')}</small>
            <span>{c.title}</span>{n?<b>{n}</b>:<ChevronRight/>}
          </button>
        })}
      </div>}
      <div className="mix-topics">
        {!search.trim()&&<div className="mix-jump">
          <select aria-label="切换章节" value={chapter} onChange={e=>focus(e.target.value)}>
            {chapters.map((c,i)=><option key={c.id} value={c.id}>{i+1}　{c.title}</option>)}
          </select>
          <button className="text-link" onClick={()=>choose(full)}>{count(full)===full.length?'取消本科目':'选整个科目'}</button>
        </div>}
        <div className="between"><h3>{search.trim()?'找到 '+list.length+' 个考点':active.title}</h3>
          {search.trim()?<button type="button" className="text-link" onClick={()=>query('')}>回到目录</button>:
          <button type="button" className="text-link accent" onClick={()=>choose(here)}>{selected===here.length?'取消本章':'全选本章'}</button>}</div>
        <div className="mix-checkboxes">
          {list.map(v=><label key={v.id} className={cx(all.has(v.id)&&'selected')}>
            <input type="checkbox" checked={all.has(v.id)} onChange={()=>choose([v])}/><span>{v.title}{f.studied&&read.has(v.id)&&<small className="mint">　已读</small>}</span>
          </label>)}
        </div>
        {!list.length&&<p className="sub">没有找到这个考点，请尝试别名或检查当前卷种。</p>}
      </div>
    </div>
    <div className="mix-selection">
      {all.size?<div className="actions">{selectedChapters.map(c=>{
        const subset=forChapter(c.id).filter(v=>all.has(v.id))
        const name=subset.length===1?subset[0].title:c.title+' · '+subset.length
        return <div className="mix-chip" key={c.id}><button onClick={()=>focus(c.id)}>{name}</button>
          <button aria-label={'移除 '+name} title="移除本章选择" onClick={()=>choose(subset)}><X/></button>
        </div>
      })}</div>:<p>{f.studied?'会随阅读进度更新，保存为题单可固定本次题目。':'可跨科目、跨章勾选。题目涉及任一已选考点即可入选。'}</p>}
      <label className="check-line"><input type="checkbox" disabled={!all.size} checked={!!all.size&&f.main} onChange={()=>change({main:!f.main})}/>只按主考点匹配</label>
    </div>
  </section>
}
function Conditions({f,change}:Inputs){
  const {data,p,message}=useRoom()
  const annual=f.sources.includes('annual')
  const mine=data.personal.some(v=>!v.personal?.archived)||f.sources.includes('personal')
  const totals=useMemo(()=>examCounts(data,f.from,f.through),[data,f.from,f.through])
  const period=(from:number,through:number)=>change({from,through})
  return <section className="surface mix-filters">
    <div className="mix-head"><h2>试题条件</h2></div>
    <div className="mix-criteria">
      <div><span>题目来源</span><div className="actions">
        {sourceList.filter(s=>s!=='personal'||mine).map(s=><button className="pill" key={s} type="button" aria-pressed={f.sources.includes(s)}
          disabled={s==='annual'&&!data.hasPapers&&!annual}
          onClick={()=>{
            const sources=toggle(f.sources,s)
            if(sources.length)change({sources})
            else message('至少保留一种题目来源')
          }}>{f.sources.includes(s)&&<Check/>}{sourceLabel[s]}</button>)}
        {data.hasPapers&&<button className="text-link" onClick={()=>change({sources:annual&&f.sources.length===1?[...standardSources]:['annual']})}>{annual&&f.sources.length===1?'真题与原创':'仅真题'}</button>}
      </div></div>
      {annual&&<div><span>真题年份</span><div className="mix-years">
        <div className="actions">
          <select aria-label="起始年份" value={f.from} onChange={e=>period(+e.target.value,Math.max(f.through,+e.target.value))}>
            {years.map(y=><option key={y} value={y}>{y}</option>)}
          </select><span>至</span>
          <select aria-label="截止年份" value={f.through} onChange={e=>period(Math.min(f.from,+e.target.value),+e.target.value)}>
            {years.map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          <button className="text-link" onClick={()=>period(2021,2026)}>2021–2026</button>
          <button className="text-link" onClick={()=>period(1987,currentYear)}>历年全部</button>
        </div>
        <p>年份只限制真题。1987–1996 为早年选题，2027 为回忆版。{p.reserved.length>0&&'已保留 '+p.reserved.length+' 个年份。'}</p>
        {data.hasPapers&&<details className="mix-annual-counts"><summary>共收录真题 {data.annual.length} 道，当前年份范围可练 {totals.usable} 道</summary>
          <p>按顺序扣除年份范围外 {totals.year} 道、保留或考试中 {totals.hold} 道、旧纲或存疑 {totals.outside} 道，合并重复题 {totals.repeated} 道。考点、题型、学习记录等条件会继续缩小范围。</p>
          <Link className="text-link accent" to="/papers">查看逐年收录情况<ArrowRight/></Link>
        </details>}
      </div></div>}
      <div><span>题型</span><div className="actions">
        <button className="pill" aria-pressed={!f.kinds.length} onClick={()=>change({kinds:[]})}>不限</button>
        {typeList.filter(k=>k!=='judge'||f.kinds.includes(k)||annual&&f.from<introYears&&data.annual.some(q=>q.kind==='judge')).map(k=>
          <button key={k} className="pill" aria-pressed={f.kinds.includes(k)} onClick={()=>change({kinds:toggle(f.kinds,k)})}>{kinds[k]}</button>)}
      </div></div>
      <div><span>学习记录</span><div className="actions">
        {statusList.map(([k,title])=><button key={k} className="pill" aria-pressed={f.status===k} onClick={()=>change({status:k})}>{title}</button>)}
        {f.status==='new'&&<small className="meta">排除已出过的题和有单题草稿的题。</small>}
        {f.status==='wrong'&&<small className="meta">只选错题本中仍待复习的题。</small>}
      </div></div>
      <div><span>关键词</span><label className="searchbox"><Search/><input type="search" placeholder="题干、考点或来源，空格隔开多个词" maxLength={100} value={f.query} onChange={e=>change({query:e.target.value})} aria-label="限定题目关键词"/></label></div>
    </div>
  </section>
}

function PreviewStem({q,topics}:{q:Question,topics:string[]}){
  const matches=topics.length&&!topics.includes(q.topic)?topicIds(q).filter(id=>topics.includes(id)):[]
  const [show,toggle]=useState(false)
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary><b>{q.paper?origin(q):titleOf(q.topic)}</b><small>{q.paper?titleOf(q.topic):sourceLabel[sourceOf(q)]} · {kinds[q.kind]}</small>{matches.length>0&&<small className="mint">关联考点 · {matches.map(titleOf).join('、')}</small>}</summary>
    {show&&<div className="mix-problem">{q.paper?<AnnualStem q={q} eager={false} compact/>:<><Stem q={q}/><StaticOptions q={q}/></>}</div>}
  </details>
}

function Preview({rows,topics,free,remove,replace}:{rows:Question[],topics:string[],free:number,remove:(i:number)=>void,replace:(i:number)=>void}){
  return <div className="mix-preview">
    {rows.map((q,i)=><div className="mix-item" key={q.id} data-id={q.id}>
      <div>
        <span className="mix-index">{i+1}</span>
        <PreviewStem q={q} topics={topics}/>
        <div className="actions">
          <button className="icon" title="换一道" aria-label={'替换第 '+(i+1)+' 题'} disabled={!free} onClick={()=>replace(i)}><RefreshCw/></button>
          <button className="icon" title="移除" aria-label={'移除第 '+(i+1)+' 题'} disabled={rows.length===1} onClick={()=>remove(i)}><X/></button>
        </div>
      </div>
    </div>)}
  </div>
}

function MixBuilder({initial,prior,entry}:{initial:Mix,prior:string[],entry:string}){
  const {data,t,p,h,profile,report,message}=useRoom()
  const [saved]=useState(()=>recentMixes.get(entry))
  const startPicker=(mix:Mix)=>({chapter:data.topicsMap.get(mix.topics[0])?.chapter??data.chapters[0].id,search:''})
  const [picker,setPicker]=useState(()=>saved?.picker??startPicker(initial))
  const [f,edit]=useState(saved?.filter??initial)
  const [fixed,adjust]=useState(saved?.fixed)
  const [avoid,skip]=useState(saved?.avoid??prior)
  const aside=useRef<HTMLElement>(null)
  const [busy,lock]=useState(false)
  const [name,rename]=useState('')
  const [plan,review]=useState<MixPreset>()
  const [modal,open]=useState<'save'|'drop'|'preview'>()
  const submit=useRef(false)
  const nav=useNavigate()
  const pool=useMemo(()=>findPool(data,h,f),[data,h,f])
  const byId=useMemo(()=>new Map(pool.rows.map(q=>[q.id,q])),[pool])
  const eligible=useMemo(()=>{
    const keys=new Set(avoid.flatMap(id=>data.byId.has(id)?[uniqueKey(data.byId.get(id)!)]:[]))
    return pool.rows.filter(q=>keys.has(uniqueKey(q))).map(q=>q.id)
  },[data,pool,avoid])
  const batch=useMemo(()=>{
    // Rebuild the pool first. A saved draw is a list of IDs, never an exemption
    // from year reservations, active exams, archived personal questions or status.
    if(saved?.filter===f&&saved.avoid===avoid&&saved.batch.length===Math.min(f.count,pool.rows.length)
      &&saved.batch.every(id=>byId.has(id)))return saved.batch.map(id=>byId.get(id)!)
    return nextMix(pool,f,eligible)
  },[pool,f,eligible,avoid,saved,byId])
  const rows=fixed?fixed.flatMap(id=>byId.has(id)?[byId.get(id)!]:[]):batch
  const stale=!!fixed&&rows.length!==fixed.length
  const missing=f.sources.includes('annual')&&!data.hasPapers
  const valid=!missing&&!stale&&rows.length>0&&f.count>=1
  const keys=rows.map(q=>q.id)
  useLayoutEffect(()=>{
    if(aside.current&&saved)aside.current.scrollTop=saved.aside
  },[saved])
  useLayoutEffect(()=>{
    const draft={filter:f,picker,fixed,avoid,batch:batch.map(q=>q.id),aside:aside.current?.scrollTop??0}
    recentMixes.delete(entry)
    recentMixes.set(entry,draft)
    if(recentMixes.size>40)recentMixes.delete(recentMixes.keys().next().value!)
    const node=aside.current
    return ()=>{draft.aside=node?.scrollTop??0}
  },[entry,f,picker,fixed,avoid,batch])
  const free=pool.rows.length-rows.length
  const change=(fields:Partial<Mix>)=>{edit({...f,...fields});adjust(undefined);skip(prior)}
  const load=(next:Mix)=>{
    edit(next);adjust(undefined);skip([]);setPicker(startPicker(next))
  }
  const roll=()=>{
    // In sequential mode continue past previous batches until the pool wraps.
    const passed=Array.from(new Set([...eligible,...keys]))
    const avoidIds=passed.length>=pool.rows.length?keys:passed
    skip(avoidIds)
    adjust(nextMix(pool,f,avoidIds).map(q=>q.id))
  }
  const replace=(index:number)=>{
    const other=pool.rows.filter(q=>!keys.includes(q.id))
    if(!other.length)return
    const preferred=other.filter(q=>q.kind===rows[index].kind)
    const next=nextMix({...pool,rows:preferred.length?preferred:other},{...f,count:1},eligible)[0]
    skip([...eligible,keys[index]])
    adjust(keys.map((k,i)=>i===index?next.id:k))
  }
  const run=async(action:'practice'|'append')=>{
    if(!valid||submit.current)return
    submit.current=true;lock(true)
    try{
      const result=await commitMix(db,data,f,keys,action)
      if(action==='append')message(result.added?'加入 '+result.added+' 题，已保留原有试卷和分值':'选择的题已在试卷草稿中')
      nav(result.url)
    }catch(e){report(e)}finally{lock(false);submit.current=false}
  }
  const close=()=>open(undefined)
  const save=async()=>{
    if(!name.trim()||!f.count||busy)return
    const next={id:newId(),name:name.trim(),filter:f}
    lock(true)
    const ok=await profile(v=>{
      const saved=v.mixes??[]
      if(saved.length>=100)throw Error('本卷已保存 100 个筛选，请先移除不再使用的筛选。')
      if(saved.some(q=>q.name===next.name))throw Error('已有这个名称，请换个名称')
      v.mixes=[mixPresetSchema.parse(next),...saved]
    })
    if(ok){close();message('已保存选题条件，下次可直接套用')}
    lock(false)
  }
  const drop=async()=>{
    if(!plan)return
    const ok=await profile(v=>{v.mixes=v.mixes?.filter(s=>s.id!==plan.id)})
    if(ok){close();message('已移除这组筛选条件')}
  }
  const annual=rows.filter(q=>q.paper).length,own=rows.filter(q=>q.personal).length
  const subjects=new Set(rows.map(q=>q.chapter[0]))
  const rollReady=valid&&free>0&&!busy
  const clear=()=>load(defaultMix(p,data.hasPapers))
  const begin=<button className="btn primary" disabled={!valid||busy} onClick={()=>void run('practice')}><Play/>开始练习{valid?' · '+rows.length+' 题':''}</button>
  const cycle=<button className="btn" onClick={roll} disabled={!rollReady}><Shuffle/>换一组</button>
  return <>
    <PageHead title="自定义练习" sub={names[t]+' · 任选多个考点和题型，预览后可逐题替换。练习不计时，每道题都可以核对解析。'}>
      <Link className="btn" to="/mine"><Plus/>我的题目</Link>
      <Link className="btn" to="/practice"><Search/>全部题库</Link>
      <Link className="btn" to="/blueprints"><Layers/>按章分配题量</Link>
      <Link className="btn" to="/build"><FilePenLine/>手动组卷{p.tray.length?' ('+p.tray.length+')':''}</Link>
    </PageHead>
    <div className="mix-page">
      <div className="mix-controls">
        <RangePicker f={f} change={change} picker={picker} setPicker={setPicker} amount={valid?rows.length:0}/>
        <Conditions f={f} change={change}/>
      </div>
      <aside className="mix-aside" ref={aside}>
        <section className="surface mix-draw" id="mix-draw" tabIndex={-1} aria-label="本组练习">
          <div className="between"><h2>本组练习</h2><button className="text-link" onClick={clear}>重置条件</button></div>
          <div aria-live="polite" className="mix-result">
            <p><strong>{pool.rows.length.toLocaleString('en-US')}</strong> 道符合条件</p>
            <div>未做 {pool.fresh} 题　·　真题 {pool.annual} 题　·　原创 {pool.rows.length-pool.annual-pool.personal} 题{pool.personal>0&&'　·　自录 '+pool.personal+' 题'}</div>
          </div>
          <div className="mix-order">
            <label>出题顺序
              <select aria-label="出题顺序" value={f.order} onChange={e=>change({order:e.target.value as Mix['order']})}>
                <option value="new">随机 · 优先未做</option>
                <option value="course">按考点目录</option>
                <option value="guided">按全程复习顺序</option>
                <option value="latest">真题从新到旧</option>
                <option value="oldest">真题从旧到新</option>
              </select>
            </label>
            <div>本组题数
              <div className="actions">{[5,10,20].map(k=><button className="pill" key={k} aria-pressed={f.count===k} onClick={()=>change({count:k})}>{k}</button>)}
                <CountInput n={f.count} set={count=>change({count})} label="本组题数"/>
              </div>
            </div>
          </div>
          <div className="mix-summary">
            {missing?<p className="amber">当前版本没有载入真题。<button className="text-link accent" onClick={()=>change({sources:['basic','method']})}>仅选原创题</button></p>:
              stale?<p className="amber">练习范围或记录变了。<button className="text-link accent" onClick={()=>adjust(undefined)}>刷新预览</button></p>:
              !pool.rows.length?<div className="mix-empty"><b>没有匹配的题目</b>
                {f.sources.length===1&&f.sources[0]==='personal'&&<Link to="/mine" className="text-link accent">查看或录入我的题目<ArrowRight/></Link>}
                <p>{f.status==='wrong'?'所选范围没有待复习的错题。':f.status==='star'?'所选范围还没有已收藏的题。':f.query?'尝试删去关键词，或换个题型。':'可放宽考点、年份或题型。保留卷和考试中的题不会被选中。'}</p>
                {f.studied&&<button className="text-link accent" onClick={()=>change({studied:false})}>不限已读考点<ArrowRight/></button>}
                {f.status!=='all'&&<button className="text-link accent" onClick={()=>change({status:'all'})}>不限学习记录<ArrowRight/></button>}
              </div>:f.count<1?<p className="amber">请输入 1 至 100 之间的题数。</p>:
              <><p>本组含真题 {annual} 道、原创 {rows.length-annual-own} 道{own>0&&'、自录 '+own+' 道'}。{subjects.size>1&&'涉及 '+subjects.size+' 个科目。'}</p>
              {rows.length<f.count&&<p className="amber">{pool.rows.length<f.count?'不足 '+f.count+' 题，选取符合条件的 '+rows.length+' 题，不重复补足。':'已手动移除部分题目。'}</p>}
              {pool.duplicates>0&&<p>早年重复题已合并 {pool.duplicates} 道。</p>}</>}
          </div>
          {begin}
          <div className="mix-draw-links"><button className="btn" disabled={!valid||busy} onClick={()=>{adjust(keys);open('preview')}}><Eye/>预览与替换</button>{cycle}</div>
          <div className="mix-draw-links"><SaveSet cls="btn" disabled={!valid||busy} items={rows.map(asEntry)} title={mixName(f,t)}/><SetsLink/></div>
          <button className="text-link" disabled={!valid||busy} onClick={()=>void run('append')}><Plus/>加入试卷草稿，调整分值与计时</button>
        </section>
        <section className="surface mix-saved">
          <div className="between"><h2>常用筛选</h2>
            <button className="text-link accent" disabled={!f.count} onClick={()=>{rename(mixName(f,t).slice(0,50));open('save')}}><Save/>保存条件</button>
          </div>
          {p.mixes?.length?p.mixes.map(m=><div key={m.id} className="mix-saved-row">
            <button onClick={()=>{load(m.filter);message('已套用「'+m.name+'」')}}>{m.name}<small>{m.filter.count} 题　·　{m.filter.topics.length?m.filter.topics.length+' 个考点':m.filter.studied?'已读考点':'不限考点'}{m.filter.studied&&!!m.filter.topics.length&&' · 只练已读'}</small></button>
            <button className="icon" title="移除" aria-label={'移除筛选 '+m.name} onClick={()=>{review(m);open('drop')}}><Trash2/></button>
          </div>):<p>把常用条件保存下来，下次可以用同一范围再选一组。</p>}
        </section>
      </aside>
    </div>
    {modal==='save'&&<Dialog title="保存选题条件" close={close}>
      <div className="modal-copy mix-save"><label>名称<input data-focus value={name} onChange={e=>rename(e.target.value)} maxLength={50}/></label>
        <p>保存考点、题目来源、年份、题型、学习记录筛选和题数。下次按最新记录重新选题。</p></div>
      <div className="modal-foot"><button className="btn" onClick={close}>取消</button><button className="btn primary" disabled={busy||!name.trim()} onClick={()=>void save()}>保存</button></div>
    </Dialog>}
    {modal==='drop'&&plan&&<Ask title="移除常用筛选" confirm="移除" danger close={close} yes={()=>void drop()}>移除「{plan.name}」的筛选条件，练习记录保持不变。</Ask>}
    {modal==='preview'&&<Dialog title={'本组预览 · '+rows.length+' 题'} wide close={close} cls="mix-window">
      {stale?<Empty title="题库可用范围已变化">请关闭预览，刷新后再选。</Empty>:<>
        <p className="meta">展开查看题面。替换优先选择相同题型，开始时按这里的题序出题。</p>
        <Preview rows={rows} topics={f.topics} free={free} remove={index=>adjust(keys.filter((_,j)=>j!==index))} replace={replace}/>
      </>}
      <div className="modal-foot"><button className="btn" onClick={close}>返回筛选</button><SaveSet cls="btn" disabled={!valid||busy} items={rows.map(asEntry)} title={mixName(f,t)}/>{cycle}{begin}</div>
    </Dialog>}
  </>
}
export default function Custom(){
  const {t,p,h,data,loading}=useRoom()
  const [params]=useSearchParams()
  const entry=t+':'+useLocation().key+':'+params.toString()
  if(loading)return <Loading/>
  const prior=h.recent.find(r=>r.id===params.get('repeat')&&r.state==='done'&&r.mix)
  const topics=topicSelection(data,params)
  if(!topics||params.has('repeat')&&!prior)return <Empty title="当前卷种中未找到这个范围"><Link className="btn" to="/custom">重新选择</Link></Empty>
  const initial=prior?.mix??{...defaultMix(p,data.hasPapers),topics}
  if(!prior&&params.has('unit')){
    initial.main=true
    initial.sources=['basic']
  }
  if(!prior&&params.get('studied')==='1')initial.studied=true
  if(!prior&&params.get('source')==='annual')initial.sources=['annual']
  if(!prior&&params.get('source')==='personal')initial.sources=['personal']
  return <MixBuilder key={entry} entry={entry} initial={initial} prior={prior?.items.map(i=>i.qid)??[]}/>
}
