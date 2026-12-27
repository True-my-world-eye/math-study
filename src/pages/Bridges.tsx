import {useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,Eye,EyeOff,Lightbulb,NotebookPen,RotateCcw} from 'lucide-react'
import {bridgeById,bridgeList,bridgeText,type Bridge} from '../core/bridge'
import {foundationGroups,foundationUrl} from '../core/foundations'
import {practice,topicPractice} from '../core/practice'
import {match,type Data} from '../core/library'
import {reviewable,solutionLink,type Limits} from '../core/atlas'
import {names,origin} from '../core/model'
import {useReviewLimits} from '../ui/CompareLink'
import {useRoom} from '../ui/Room'
import {Crumbs,Empty,Memo,Missing,PageHead,SearchBox,Star,cx} from '../ui/Kit'
import {MathTex,Rich} from '../ui/Math'
import {Decision} from '../ui/Classroom'
import {Viewer} from '../ui/explain/model'
import {bridgeScene} from '../ui/explain/bridges'

const home='/study/basics'
function Directory(){
  const {data,note,t}=useRoom()
  const [s,change]=useState('')
  const byTag=practice(data).byTag
  const matches=bridgeList.filter(v=>match(bridgeText(v),s))
  const read=(id:string)=>!!note('foundation',id)?.read
  const done=bridgeList.filter(v=>read(v.id)).length
  const next=bridgeList.find(v=>!read(v.id))
  return <>
    <Crumbs items={[['知识库','/study'],'预备课']}/>
    <PageHead title="数学预备课" sub={names[t]+' · 已读 '+done+' / '+bridgeList.length+' 讲。遇到卡住的步骤，先用这里的例子练一遍。'}>
      <Link className="btn" to="/study"><BookOpen/>回知识库</Link>
      {byTag.has('pre-logic')&&<Link className="btn" to="/books/topics?chapter=pre"><NotebookPen/>教材练习</Link>}
    </PageHead>
    <div className="between wrap bridge-tools">
      <SearchBox value={s} onChange={change} placeholder="搜索关键词、公式或例题"/>
      {next&&<Link className="text-link accent" to={foundationUrl(next.id)}>{done?'接着读':'从这里开始'} · {next.title}<ArrowRight/></Link>}
    </div>
    {matches.length?<div className="surface bridge-directory">{foundationGroups.map((title,i)=>{
      const active=matches.filter(r=>r.category===title)
      if(!active.length)return null
      return <section className="bridge-group" key={title}>
        <h2><span>0{i+1}</span>{title}</h2>
        <div>{active.map(r=><Link to={foundationUrl(r.id)} key={r.id}>
          <div>
            <b>{r.title}{read(r.id)&&<Check aria-label="已读"/>}</b>
            <small>{bridgeScene(r.id).title}</small>
          </div>
          <ChevronRight/>
        </Link>)}</div>
      </section>
    })}</div>:<Empty title="没有匹配的预备课"><button className="btn" onClick={()=>change('')}>清空搜索</button></Empty>}
  </>
}
function Worked({r}:{r:Bridge}){
  const [count,show]=useState(0)
  return <section className="bridge-example">
    <div className="between wrap">
      <h2>自己试一道</h2>
      <span className="meta">已看 {count} / {r.steps.length} 步</span>
    </div>
    <p><Rich s={r.example}/></p>
    {r.steps.slice(0,count).map((v,i)=><section key={i} className="bridge-line">
      <h3><span>0{i+1}</span>{v.title}</h3>
      <p><Rich s={v.body}/></p>
    </section>)}
    <div className="actions">
      {count<r.steps.length&&<button className="btn" onClick={()=>show(count+1)}><Lightbulb/>{count?'看下一步':'看第一步'}</button>}
      {count<r.steps.length-1&&<button className="text-link" onClick={()=>show(r.steps.length)}><Eye/>看完整解答</button>}
      {count>0&&<button className="text-link" onClick={()=>show(0)}>{count===r.steps.length?<><RotateCcw/>重做</>:<><EyeOff/>收起步骤</>}</button>}
    </div>
  </section>
}
function transfers(r:Bridge,data:Data,limits?:Limits){
  const topics=r.links.flatMap(id=>data.topicsMap.get(id)??[])
  const example=limits&&data.bank.find(q=>q.teaching?.foundation?.id===r.id&&reviewable(q,data,limits))
  const hits=topics.flatMap(tp=>{
    const q=limits&&data.bank.filter(q=>q.id!==example?.id&&q.topic===tp.id&&reviewable(q,data,limits)).sort((a,b)=>b.paper!.year-a.paper!.year)[0]
    return q?[{q,tp}]:[]
  })
  return {topics,hits,example}
}
function Page({r}:{r:Bridge}){
  const {data,note,save}=useRoom()
  const limits=useReviewLimits()
  const {id,title,category}=r
  const prev=bridgeList[r.number-2],next=bridgeList[r.number]
  const done=!!note('foundation',id)?.read
  const flag=()=>void save('foundation',id,{read:!done}).catch(()=>{})
  const {topics,hits,example}=transfers(r,data,limits)
  const link=example?.teaching?.foundation
  const n=practice(data).byTag.get(id)?.length
  const marker=<button className={cx('btn small',done&&'marked')} onClick={flag} aria-pressed={done}><Check/>{done?'已读':'标为已读'}</button>
  return <>
    <Crumbs items={[['知识库','/study'],['预备课',home],category]}/>
    <div className="bridge-page" data-bridge={id}>
      <article className="lesson-paper surface">
        <div className="between wrap">
          <div className="eyebrow">{category}　/　第 {r.number} 讲</div>
          <div className="row"><Star kind="foundation" id={id}/>{marker}</div>
        </div>
        <h1>{title}</h1>
        <p className="intuition"><Rich s={r.intro}/></p>
        <h2>第一步怎么想</h2>
        <p><Rich s={r.guide}/></p>
        <div className="formula-in-lesson"><MathTex s={r.formula} block/></div>
        <div className="concept">{r.body.map((s,i)=><p key={i}><Rich s={s}/></p>)}</div>
        <Viewer example={bridgeScene(id)}/>
        <p className="bridge-trap"><b>留意</b><Rich s={r.trap}/></p>
        <Worked r={r}/>
        <section className="bridge-test"><h2>换个问法</h2><Decision reading={r}/></section>
        <div className="bridge-tail between wrap">
          {marker}{!!n&&<Link className="btn primary" to={topicPractice(id)}>练教材题 · {n} 道<ArrowRight/></Link>}
        </div>
      </article>
      <aside className="stack">
        {example&&link&&<section className="surface pad bridge-take">
          <div className="eyebrow">用在真题里</div>
          <h2>{origin(example)}</h2>
          <p><Rich s={link.text}/></p>
          <div className="actions">
            <Link className="text-link accent" to={'/question/'+example.id}>先做这道题 <ArrowRight/></Link>
            <Link className="text-link" to={solutionLink(example.id,link.at)}>看解析第 {link.at+1} 步 <ArrowUpRight/></Link>
          </div>
        </section>}
        <div className="surface pad bridge-more">
          <h2>接着学什么</h2>
          {topics.map(tp=><Link key={tp.id} to={'/topic/'+tp.id}>{tp.title}<ArrowUpRight/></Link>)}
          {!!n&&<Link className="accent" to={topicPractice(id)}>教材里的 {n} 道相关题<ArrowRight/></Link>}
        </div>
        {!!hits.length&&<div className="surface pad bridge-more">
          <h2>相关考点的真题</h2>
          {hits.slice(0,2).map(({tp,q})=><Link key={q.id} to={solutionLink(q.id)}>
            <span><small>{tp.title}</small>{origin(q)}</span><ArrowUpRight/>
          </Link>)}
        </div>}
        <div className="surface pad"><Memo kind="foundation" id={id} hint="记下容易漏掉的条件，或自己的例子…"/></div>
      </aside>
    </div>
    <nav className="bridge-neighbors" aria-label="预备课翻页">
      {prev?<Link to={foundationUrl(prev.id)}><ArrowLeft/><div><small>上一讲</small>{prev.title}</div></Link>:<Link to={home}><ArrowLeft/>预备课目录</Link>}
      {next?<Link to={foundationUrl(next.id)}><div><small>下一讲</small>{next.title}</div><ArrowRight/></Link>:<Link to="/study">回知识库<ArrowRight/></Link>}
    </nav>
  </>
}

export default function Bridges(){
  const {id}=useParams()
  if(!id)return <Directory/>
  const item=bridgeById.get(id)
  return item?<Page r={item} key={id}/>:<Missing title="找不到这一讲"><Link to={home} className="btn">查看预备课</Link></Missing>
}
