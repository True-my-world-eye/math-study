import {Link,useLocation,useParams,useSearchParams} from 'react-router-dom'
import {memo,lazy,Suspense,useState} from 'react'
import {Box,ArrowRight,ArrowUpRight,Bookmark,Calculator,FlaskConical,Grid2X2,PenLine,Sigma,SquareFunction,Table2,TrendingUp,Variable,ChartSpline,ChartNoAxesCombined,RotateCcw} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Crumbs,cx,Empty,Memo,Missing,PageHead,SearchBox,Section,Segments,Star,TopicLink} from '../ui/Kit'
import {Rich} from '../ui/Math'
import {Stem,StaticOptions} from '../ui/Exercise'
import {Loading} from '../ui/Kit'
import {Subjects,useSubjectFilter} from '../ui/Filters'
import {match,titleOf} from '../core/library'
import {names,kinds,origin,scopeName,subjectName,type Track} from '../core/model'
import {inLabs,labs,labTitle,type Lab} from '../labs/catalog'
import {Experiment,Preview} from '../labs/Experiments'

const Workbench=lazy(()=>import('../labs/FunctionLab'))
const CalculatorPage=lazy(()=>import('../labs/Calculator'))
const Space=lazy(()=>import('../labs/Space'))
const SpacePreview=lazy(()=>import('../labs/Space').then(m=>({default:m.SpacePreview})))
const Quiz=lazy(()=>import('../labs/Quiz'))
const headers={space:Box,graph:FlaskConical,work:Table2,calc:Calculator}
const workIcons:Record<string,typeof Table2>={matrix:Grid2X2,integral:Sigma,function:ChartSpline,limit:TrendingUp,bisection:SquareFunction,product:Variable,data:ChartNoAxesCombined,scalar:Calculator}
const categories=['work','space','graph','calc'] as const
const Thumb=memo(Preview)
function Tile({lab}:{lab:Lab}){
  const Icon=workIcons[lab.id]??Calculator
  return <div className={'tool-link surface '+lab.type}>
    <Link className="tool-target" to={'/lab/'+lab.id}>
      {lab.type==='space'?<Suspense fallback={<div className="diagram-preview"/>}><SpacePreview id={lab.id}/></Suspense>:lab.type==='graph'?<Thumb id={lab.id}/>:lab.type==='work'?<span className="tool-symbol"><Icon/></span>:null}
      <div><h3>{lab.title}<ArrowUpRight/></h3><p>{lab.sub}</p></div>
    </Link>
    <Star kind="lab" id={lab.id}/>
  </div>
}
export function Labs(){
  const {t,note}=useRoom()
  const f=useSubjectFilter()
  const all=inLabs(t),q=f.params.get('q')??'',kind=categories.find(k=>k===f.params.get('type'))??''
  const marked=f.params.get('star')==='1'
  const available=all.filter(l=>(!f.subject||l.subject===f.subject)&&(!kind||kind===l.type)&&(!marked||note('lab',l.id)?.star)&&
    match([l.title,l.sub,l.topics.map(titleOf).join(' '),l.first.aliases,l.id].join(' '),q))
  const clear=()=>f.set({subject:'',q:'',type:'',star:'',topic:'',chapter:''})
  return <>
    <PageHead title="数学实验室" sub={names[t]+' · '+all.length+' 个工具，可以输入自己的题目，也可以改变参数观察规律。'}>
      <Link className="btn" to={'/study/figures'+(f.subject?'?subject='+f.subject:'')}><ChartSpline/>考点图解</Link>
      <SearchBox value={q} onChange={q=>f.set({q})} placeholder="搜索工具或考点"/>
    </PageHead>
    <div className="lab-filters between wrap">
      <Subjects f={f}/>
      <div className="actions"><Segments label="工具类型" options={[['','全部工具'],['work','计算工作台'],['space','空间实验'],['graph','图解实验'],['calc','计算器']] as const} value={kind} onChange={type=>f.set({type})}/>
        <button className={cx('btn small',marked&&'marked')} aria-pressed={marked} onClick={()=>f.set({star:marked?'':'1'})}><Bookmark/>只看收藏</button>
      </div>
    </div>
    {available.length?categories.map(key=>{
      const group=available.filter(v=>v.type===key),Icon=headers[key]
      return group.length?<section className="tool-group" key={key}>
        <Section title={<><Icon/>{labTitle[key]}</>} meta={group.length+' 个'}/>
        <div className={'tool-grid '+key}>{group.map(l=><Tile lab={l} key={l.id}/>)}</div>
      </section>:null
    }):<Empty title="没有找到相应工具"><button className="btn" onClick={clear}><RotateCcw/>清除筛选</button></Empty>}
    <p className="meta">数值结果按有限精度显示，适合验算。输入表达式和矩阵只在当前页面使用。需要保留推导或参数时，可以写进工具页的笔记。</p>
  </>
}
export function LabPage(){
  const {id=''}=useParams()
  const {data,t,train,switchTrack,h,loading}=useRoom()
  const [params]=useSearchParams()
  const location=useLocation()
  const [quiz,open]=useState(false)
  const list=inLabs(t)
  const lab=list.find(l=>l.id===id)
  if(!lab){
    const other=labs.find(l=>l.id===id)
    return other?<Missing title={other.title+' · 适用于'+scopeName(other.first.scope)}>
      <button className="btn" onClick={()=>switchTrack(+other.first.scope[0] as Track,'/lab/'+id)}>切换卷种并打开</button>
    </Missing>:<Missing/>
  }
  const ex=params.get('example'),walk=params.get('walk')
  if((ex||walk)&&loading)return <Loading/>
  const item=ex?data.available.find(q=>q.id===ex):undefined
  const topic=walk?data.topicsMap.get(walk):undefined
  const replay=item?.replay??topic?.walk?.replay
  if((ex||walk)&&(!replay||replay.lab!==id||ex&&walk))return <Missing title="无法载入这组题目参数"><p>请核对当前卷种、保留年份与本机题库。</p><Link to={'/lab/'+lab.id} className="btn">打开常规实验</Link></Missing>
  const related=lab.topics.filter(s=>data.topicsMap.has(s))
  const nearby=list.filter(l=>l.id!==id&&l.subject===lab.subject)
  const others=nearby.sort((a,b)=>Number(b.topics.some(s=>related.includes(s)))-Number(a.topics.some(s=>related.includes(s)))||
    Number(b.first.chapter===lab.first.chapter)-Number(a.first.chapter===lab.first.chapter)||Number(b.type===lab.type)-Number(a.type===lab.type))
  const qs=data.original.filter(q=>!data.holds.has(q.id)&&q.topic===lab.first.id&&!q.focus)
  const examples=data.bank.filter(q=>q.replay?.lab===id)
  const solves=examples.filter(q=>h.used.has(q.id)).length
  const prev=ex&&h.recent.find(r=>r.id===location.state?.returnTo&&r.items.some(i=>i.qid===ex&&i.openedAt!==undefined))
  const title=item?(item.paper||item.focus?origin(item):titleOf(item.topic)+' · '+kinds[item.kind]):topic?.title+' · 例题'
  return <div className="lab-detail" key={id+(ex??walk??'')}>
    <Crumbs items={[[labTitle[lab.type],'/labs?type='+lab.type],[subjectName(lab.subject,t),'/labs?subject='+lab.subject],lab.title]}/>
    <PageHead title={lab.title} sub={lab.sub}>
      <Star kind="lab" id={lab.id} show/>
      <Link className="btn" to={'/topic/'+lab.first.id}>回到讲义<ArrowRight/></Link>
      <button className="btn primary" onClick={()=>open(true)}><PenLine/>临时自测</button>
    </PageHead>
    {replay&&<div className="case-banner stack">
      <div className="between wrap">
        <strong>已带入　{title}</strong>
        <div className="actions">
          {prev&&<Link className="text-link" to={'/run/'+prev.id+'?at='+prev.items.findIndex(i=>i.qid===ex)}>返回本次作答 <ArrowRight/></Link>}
          {item?<Link to={'/question/'+item.id} className="text-link accent">查看原题 <ArrowRight/></Link>:<Link to={'/topic/'+topic?.id+'?section=example'} className="text-link accent">返回例题 <ArrowRight/></Link>}
          <Link to={'/lab/'+lab.id} className="text-link">退出带入</Link>
        </div>
      </div>
      <p><Rich s={replay.note}/></p>
      <details>
        <summary>原题与参数说明</summary>
        {item?<><Stem q={item} eager/><StaticOptions q={item}/></>:<Rich s={topic!.walk!.prompt}/>}
        <p className="meta">可修改参数比较。点“重置”恢复带入时的数值。数表和图形只用来核对思路，严格推导请看原解析。</p>
      </details>
    </div>}
    {lab.type==='space'?<Space id={lab.id} args={replay?.args}/>:lab.type==='graph'?<Experiment id={lab.id} args={replay?.args}/>:lab.type==='work'?<Workbench id={lab.id} args={replay?.args}/>:<CalculatorPage id={lab.id} args={replay?.args}/>}
    {examples.length>0&&<div className="lab-examples surface pad-sm between wrap">
      <div><strong>可带入这项实验的练习</strong><span className="meta">{examples.length} 道题，已练 {solves} 道</span></div>
      <Link to={'/practice?source=mix&lab='+id} className="text-link accent">选一道验算 <ArrowRight/></Link>
    </div>}
    {quiz&&<Suspense fallback={null}><Quiz lab={lab} close={()=>open(false)}/></Suspense>}
    <div className="grid lab-links">
      <section className="surface pad stack">
        <Section title="换一道题验证">
          <button disabled={!qs.length} className="btn small primary" onClick={()=>void train(qs,titleOf(lab.first.id)+' · 随堂练习')}><PenLine/>练 {qs.length} 题</button>
        </Section>
        <div className="actions">{related.map(id=><TopicLink id={id} key={id}/>)}</div>
        <div className="line"/>
        <Section title="相关工具"/>
        <div className="actions">{others.slice(0,4).map(l=><Link className="text-link" to={'/lab/'+l.id} key={l.id}>{l.title}<ArrowUpRight/></Link>)}</div>
      </section>
      <section className="surface pad"><Memo id={lab.id} kind="lab" hint="记录这次验算的参数、发现或想继续验证的问题…"/></section>
    </div>
  </div>
}
