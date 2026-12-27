import {useRef,useState} from 'react'
import {Link,useLocation,useParams} from 'react-router-dom'
import {useFilterParams} from '../ui/useFilterParams'
import {ArrowRight,BookOpen,Check,ChevronRight,FilePenLine,NotebookPen,PenLine} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Pager} from '../ui/Filters'
import {Empty,Loading,Memo,PageHead,SearchBox,Segments,Star} from '../ui/Kit'
import {names,subjectName} from '../core/model'
import {practice,practiceState,tagTitle,tagUrl} from '../core/practice'
import {pointers,printedFor,printMatch,type Pointer} from '../core/printed'
import {foundationTitles} from '../core/foundations'
import {hasPrimary} from '../core/primary'
import {OriginalEntry} from '../ui/OriginalPages'
import {website} from '../core/edition'
import '../styles/textbooks.css'

const tabs=[['','全部'],['j','660 题'],['z','1000 题']] as const
const size=12
function Exercise({row:v,direct}:{row:Pointer,direct:boolean}){
  const {note,save,data}=useRoom()
  const n=note(v.resource,v.id)
  const [open,set]=useState(direct)
  const change=()=>void save(v.resource,v.id,{read:!n?.read}).catch(()=>{})
  const source=!data.books.length?undefined:practice(data).cards.find(k=>k.resource===v.resource&&k.id===v.id)
  const main=v.topics.find(k=>data.topicsMap.has(k))
  return <article className="paper-ref" data-ref={v.id}>
    <div className="paper-key">
      <div><span>{v.title}</span><h3>{v.group} · 第 {v.no} 题</h3></div>
      <div className="paper-pages"><span>题目 <b>{v.q}</b> 页</span><span>解析 <b>{v.a}</b> 页</span></div>
    </div>
    <div className="paper-details">
      <div className="paper-tags">{v.topics.map((id,j)=><Link to={tagUrl(id)} key={id}>{j===0&&<small>主考</small>}{tagTitle(id)}<ChevronRight/></Link>)}</div>
      <div className="actions">
        <button className="text-link" aria-pressed={!!n?.read} onClick={change}><Check/>{n?.read?'已练':'标为已练'}</button>
        <button className="text-link" aria-expanded={open} onClick={()=>set(!open)}><NotebookPen/>{open?'收起笔记':n?.text?'查看笔记':'记笔记'}</button>
        <Star kind={v.resource} id={v.id}/>
      </div>
    </div>
    {open&&<div className="paper-annotation">
      <Memo kind={v.resource} id={v.id}/>
      <div className="actions">
        {source&&<Link className="text-link" to={source.path}><BookOpen/>看本机原题</Link>}
        {main&&<>
          <Link className="text-link" to={'/custom?topic='+main}><PenLine/>站内配练</Link>
          <Link className="text-link" to={'/mine?new=1&topic='+main}><FilePenLine/>自编同类题</Link>
        </>}
      </div>
    </div>}
  </article>
}
export default function Textbooks(){
  const {data,t,note,loaded}=useRoom()
  const [params,set]=useFilterParams()
  const {item:legacy}=useParams()
  const {pathname}=useLocation()
  const anchor=useRef<HTMLElement>(null)
  const revise=(values:Record<string,string>,reset=true)=>{
    const next=new URLSearchParams(params)
    if(reset)next.delete('page')
    for(const [k,v] of Object.entries(values))if(v)next.set(k,v);else next.delete(k)
    set(next,{replace:true,preventScrollReset:true})
  }
  if(!loaded)return <Loading/>
  const all=pointers(t)
  const direct=(legacy??params.get('item')??'').replace(/^drill-/,'')
  const one=direct?all.find(v=>v.id===direct):undefined
  const topic=one?.topics[0]??(direct?'':params.get('topic')??'')
  const c=direct?'':params.get('chapter')??''
  const tp=data.topicsMap.get(topic)
  const section=data.chapters.find(k=>k.id===c)
  const series=direct?'':params.get('source')??(pathname.startsWith('/drill')?'j':pathname.startsWith('/workbooks')?'z':'')
  const raw=direct?'':params.get('find')?.slice(0,100)??''
  const number=direct?'':params.get('n')??''
  const mode=direct?'all':params.get('show')??'all'
  const {pages,help}=printedFor(topic)
  const topicLabel=topic?tagTitle(topic):''
  const active=all.filter(v=>
    (!direct||one===v)&&(!topic||v.topics.includes(topic))&&
    (!section||v.topics.some(id=>data.topicsMap.get(id)?.chapter===c))&&
    (!number||v.no===Number(number))&&(!series||series===v.series)&&
    (!raw||printMatch(v,raw)||note(v.resource,v.id)?.text?.includes(raw)))
  const list=active.filter(v=>{
    const state=note(v.resource,v.id)
    return mode==='read'?state?.read:mode==='todo'?!state?.read:mode==='star'?state?.star:mode==='memo'?!!state?.text:true
  })
  const page=Math.max(1,Math.min(Math.trunc(Number(params.get('page')))||1,Math.ceil(list.length/size)))
  const done=active.filter(v=>note(v.resource,v.id)?.read).length
  const select=(topic:string)=>revise({topic,chapter:'',n:'',find:'',show:'',source:''})
  return <>
    <PageHead title="纸书对照" sub={names[t]+' · 对照讲义的正文页，或按题册编号反查站内考点。请配合自己的纸书使用。'}>
      <Link className="btn" to="/resources"><BookOpen/>学习资源</Link>
      {data.books.length>0?<Link className="btn" to="/books/topics">本机教材配练<ArrowRight/></Link>:website&&<Link className="btn" to="/books">{hasPrimary?'教材书架':'打开随身书架'}<ArrowRight/></Link>}
    </PageHead>
    <div className="textbook-layout">
      <aside className="surface paper-locator">
        <h2>讲义正文页</h2>
        {!direct?<label>按考点查阅
          <select value={topic} onChange={e=>select(e.target.value)} aria-label="选择纸书考点">
            <option value="">全部考点</option>
            {data.chapters.map(k=><optgroup label={subjectName(k.subject,t)+' · '+k.title} key={k.id}>
              {data.topics.filter(v=>v.chapter===k.id).map(tp=><option key={tp.id} value={tp.id}>{tp.title}</option>)}
            </optgroup>)}
            <optgroup label="预备课">{[...foundationTitles].map(([id,title])=><option key={id} value={id}>{title}</option>)}</optgroup>
          </select>
        </label>:<Link className="text-link accent" to="/textbooks">返回全部题号<ArrowRight/></Link>}
        {topic&&topicLabel?<div className="textbook-read">
          <Link className="text-link accent" to={tagUrl(topic)}>{topicLabel}<ChevronRight/></Link>
          {tp&&(hasPrimary||data.books.length>0)&&<OriginalEntry key={tp.id} id={tp.id}/>}
          {help&&<div className="related-page">
            <p><strong>先修阅读</strong>　未找到本节的直接对应页。下方页码对应 <Link to={tagUrl(help.topic)}>{tagTitle(help.topic)}</Link>。</p>
            <p>{help.why}</p>
          </div>}
          {pages.map(row=><div className="textbook-volume" key={row.title}>
            <div><span>{row.edition} 年版{topic==='system-from-solutions'?' · 相关例题，非本节直接讲解':''}</span><b>{row.title}</b></div>
            <strong>{row.n} <small>页</small></strong>
          </div>)}
          {!pages.length&&<p className="meta">预备课请按上方链接查看站内讲解，题号区可查找配套练习。</p>}
          {tp&&<Link className="btn" to={'/custom?topic='+tp.id}><PenLine/>在站内练这个考点</Link>}
        </div>:<div className="textbook-examples">
          <p>选择考点，对照武忠祥、张宇、方浩的讲义。也可以从下方示例开始。</p>
          {['equivalent','eigen','quadratic-extrema',t===3?'marginal':'','bayes'].filter(id=>data.topicsMap.has(id)).map(id=>
            <button className="text-link" key={id} onClick={()=>select(id)}>{tagTitle(id)}<ChevronRight/></button>)}
        </div>}
        <p className="meta">页码按纸书正文标注，与包含封面、目录的 PDF 页序不同。不同印次请结合小节标题核对。</p>
      </aside>
      <section className="surface paper-register" ref={anchor}>
        <div className="between wrap"><h2>{direct?'题号定位':'题册索引'}</h2>
          {direct?<Link className="text-link accent" to={'/textbooks?topic='+topic}>同考点其他题<ArrowRight/></Link>:
          <Segments label="选择题册" options={tabs} value={tabs.find(k=>k[0]===series)?.[0]??''} onChange={source=>revise({source})}/>}
        </div>
        <p className="meta">张宇《经典 1000 题》用 2027 版，按篇章重新编号。《基础过关 660》用 {t===3?'2026':'2027'} 版，按全册题号查找。解答跨页时标出起始页。</p>
        {!direct&&<>
          <div className="paper-tools">
            <SearchBox value={raw} onChange={v=>revise({find:v.slice(0,100)})} placeholder="搜索篇章、考点或笔记"/>
            <label>第 <input aria-label="纸书题号" inputMode="numeric" value={number} onChange={e=>revise({n:e.target.value.replace(/\D/g,'').slice(0,3)})}/> 题</label>
            <select aria-label="纸书练习状态" value={mode} onChange={e=>revise({show:e.target.value})}>{practiceState.map(([k,title])=><option key={k} value={k}>{title}</option>)}</select>
          </div>
          <div className="between wrap paper-metrics"><span>{section&&section.title+' · '}找到 {list.length} 题　·　当前范围已练 {done} / {active.length}</span>
            <button className="text-link" onClick={()=>set({},{replace:true})}>清空条件</button></div>
        </>}
        {!list.length?<Empty title={direct?'当前卷种没有这个题号':'当前范围没有匹配题号'}>
          <p>可核对版次与卷种，或直接从考点进入站内练习。</p>
          <Link to="/textbooks" className="text-link accent">查看本卷全部题号<ArrowRight/></Link>
        </Empty>:<>
          {list.slice((page-1)*size,page*size).map(row=><Exercise key={row.id} row={row} direct={!!direct}/>)}
          <Pager page={page} total={list.length} size={size} noun="题" onPage={page=>{
            revise({page:String(page)},false)
            anchor.current?.scrollIntoView({block:'start'})
          }}/>
        </>}
      </section>
    </div>
  </>
}
