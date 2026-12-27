import {useMemo,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,ChevronDown,ChevronRight,CornerDownLeft,GitBranch,PenLine,Search} from 'lucide-react'
import {destinations,readSource,resolveMap,sourceName,statusOf,trace,upstream,type MapView} from '../core/connections'
import {mapLink,mapPath} from '../core/map-url'
import {chapterName} from '../core/chapters'
import {names,scopeName,subjectName,origin,type Track} from '../core/model'
import {match,topicIndex,titleOf} from '../core/library'
import {quizLink} from '../core/classroom'
import {foundationTitles} from '../core/foundations'
import {solutionLink} from '../core/atlas'
import {useStudyDate} from '../ui/study-date'
import {useRoom} from '../ui/Room'
import {cx,Dialog,Loading,Missing,PageHead,ReadingSize,SearchBox,Star} from '../ui/Kit'
import {Rich} from '../ui/Math'
import type {Connection} from '../core/teaching'
import '../styles/connections.css'

function Choose({close}:{close:()=>void}){
  const {data,t}=useRoom()
  const [query,set]=useState('')
  const [subject,select]=useState('')
  const groups=data.chapters.filter(c=>!subject||c.subject===subject).map(c=>({c,options:data.topics.filter(v=>
    v.chapter===c.id&&match([c.title,v.title,v.aliases].join(' '),query))})).filter(g=>g.options.length)
  return <Dialog title="选择学习目标" close={close}>
    <div className="map-finder">
      <SearchBox value={query} onChange={set} placeholder="找考点或章节"/>
      <div className="actions">
        {['',...data.subjects].map(key=><button key={key} type="button" className={cx('pill',key===subject&&'on')}
          aria-pressed={key===subject} onClick={()=>select(key)}>{key==='p'?'概率统计':key?subjectName(key as 'c'|'l',t):'全部'}</button>)}
      </div>
      <div className="map-results">{groups.length?groups.map(({c,options})=><section key={c.id}>
        <h3>{c.title}</h3>
        <div className="actions">{options.map(v=><Link key={v.id} to={mapLink(v.id)} onClick={close}>{v.title}</Link>)}</div>
      </section>):<p>没有匹配的考点，试试缩短关键词或选「全部」。</p>}</div>
    </div>
  </Dialog>
}

function Example({item,current,returnMap}:{item:Connection,current:string,returnMap:string}){
  const [open,show]=useState(false)
  const {from,why,ask,answer}=item
  return <article className="surface pad map-case" data-from={from} data-to={current}>
    <div className="between wrap">
      <h2>这一步用在哪里</h2>
      <ReadingSize/>
    </div>
    <p><Rich s={why}/></p>
    <div className="map-example">
      <h3><PenLine/>动笔试试</h3><p><Rich s={ask}/></p>
      <button className="text-link accent" aria-expanded={open} onClick={()=>show(!open)}>
        {open?'收起推导':'核对推导'}<ChevronDown className={cx(open&&'flip')}/>
      </button>
      {open&&<div className="map-derivation"><Rich s={answer}/></div>}
    </div>
    <div className="actions map-actions">
      <Link className="btn" to={readSource(from)} state={{returnMap}}><BookOpen/>{foundationTitles.has(from)?'读预备课':'回看先修讲义'}</Link>
      {!foundationTitles.has(from)&&<Link to={quizLink(from)} className="btn">测测基础</Link>}
      <Link className="btn primary" to={readSource(current)} state={{returnMap}}>读当前考点<ArrowRight/></Link>
    </div>
  </article>
}

function Connections({view:v}:{view:MapView}){
  const {data,t,h}=useRoom(),today=useStudyDate()
  const {goal,path,current,trail,pick,incoming,paper}=v
  const [selecting,open]=useState(false)
  const past=useMemo(()=>upstream(data,goal.id),[data,goal.id])
  const future=destinations(data,current.id)
  const status=(id:string)=>statusOf(data,h,id,today)
  const move=(source:string,via=trail)=>mapLink(goal.id,source,via,paper?.id)
  const returnMap=move(pick.from)
  const prev=(i:number)=>move(path[i+1]?.id??'',trail.slice(0,i))
  const deep=trail.length>0
  const prior=!foundationTitles.has(pick.from)
  return <div className={cx('connections',!deep&&'map-first')}>
    <PageHead title="先修地图" sub={names[t]+' · 从目标考点往前查。点选一项基础，看看它用在解题的哪一步。'}>
      <Link className="btn" to="/study">知识库</Link>
      <button className="btn primary" onClick={()=>open(true)}><Search/>换个目标</button>
    </PageHead>
    <div className="surface map-goal">
      <div>
        <div className="eyebrow">学习目标　/　{chapterName(goal.chapter)}</div>
        <div className="row"><h2>{goal.title}</h2><Star id={goal.id} kind="topic"/></div>
      </div>
      <div className="actions">
        {paper&&<Link to={solutionLink(paper.id)} className="text-link accent map-return"><CornerDownLeft/>回到 {origin(paper)}</Link>}
        <Link className="btn" to={'/study/today?topic='+goal.id}>学这一课</Link>
        <Link className="btn" to={readSource(goal.id)} state={{returnMap}}>目标讲义<ArrowUpRight/></Link>
      </div>
    </div>
    {deep&&<nav className="map-trail" aria-label="回查路径">
      <span>回查路径</span>
      {path.map((node,i)=>i===path.length-1?<b key={node.id}>{node.title}</b>:
        <span key={node.id}><Link to={prev(i)}>{node.title}</Link><ChevronRight/></span>)}
    </nav>}
    <div className="map-grid">
      <section className="surface pad map-nodes">
        <div className="between wrap">
          <h2>要用到的基础</h2>
          {deep&&<Link className="text-link" to={prev(path.length-2)}><ArrowLeft/>退回一层</Link>}
        </div>
        <div className="map-tree">
          {incoming.map(v=><Link key={v.from} className={cx('map-node',pick.from===v.from&&'selected')}
            aria-current={pick.from===v.from?'step':undefined} to={move(v.from)} replace preventScrollReset>
            <span><strong>{sourceName(v.from)}</strong><small>{status(v.from)}</small></span><ChevronRight/>
          </Link>)}
        </div>
        <div className="map-node map-current">
          <span><small>{deep?'当前考点':'学习目标'}</small><strong>{current.title}</strong></span>
        </div>
        {prior?<Link className="text-link accent map-further" to={move('',[...trail,pick.from])}><GitBranch/>继续往前查<ArrowRight/></Link>:
          <Link className="text-link accent map-further" to={readSource(pick.from)}>从这节预备课开始<ArrowRight/></Link>}
      </section>
      <Example item={pick} current={current.id} returnMap={returnMap} key={current.id+'-'+pick.from}/>
    </div>
    <div className="map-more">
      {past.length>1&&<details className="surface pad map-order">
        <summary><span>从基础学到目标 · {past.length} 个考点</span><ChevronDown/></summary>
        <p className="sub">按先修顺序列出。相同考点只出现一次。点标题能回查这一段，辨析记录沿用当前卷的首答。</p>
        <ol>
          {past.map((id,i)=><li key={id}>
            <span className="meta">{String(i+1).padStart(2,'0')}</span>
            <Link to={mapLink(goal.id,'',trace(goal.id,id),paper?.id)}>{titleOf(id)}</Link>
            <span className="meta">{status(id)}</span>
            <Link to={readSource(id)} state={{returnMap}} className="text-link">讲义<ArrowUpRight/></Link>
          </li>)}
        </ol>
      </details>}
      {future.length>0&&<section className="surface pad map-next">
        <h3>「{current.title}」还能用在哪里</h3>
        <div className="actions">{future.map(v=><Link key={v.id} className="text-link" to={mapLink(v.id,current.id)}>
          {v.title}<ChevronRight/></Link>)}</div>
      </section>}
    </div>
    {selecting&&<Choose close={()=>open(false)}/>}
  </div>
}

export default function MapPage(){
  const {loading,data,limits,switchTrack}=useRoom()
  const [params]=useSearchParams()
  const view=resolveMap(data,limits,params)
  if(loading)return <Loading/>
  if(!view){
    const other=topicIndex.get(params.get('goal')??'')
    const track=Number(other?.scope[0]) as Track
    return <Missing title={other&&!data.topicsMap.has(other.id)?other.title+' · 适用于'+scopeName(other.scope):'没有找到这条先修路线'}>
      <div className="actions">
        {other&&track!==data.track&&<button className="btn" onClick={()=>switchTrack(track,mapLink(other.id))}>切换到{names[track]}</button>}
        <Link className="btn" to={mapPath}>打开本卷地图</Link>
      </div>
    </Missing>
  }
  return <Connections key={data.track+view.goal.id} view={view}/>
}
