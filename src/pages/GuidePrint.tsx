import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Link,useLocation,useParams,useSearchParams} from 'react-router-dom'
import {ArrowLeft,Printer,RefreshCw} from 'lucide-react'
import {PrintRules} from '../ui/PrintRules'
import {Prompt} from '../ui/PrintPrompt'
import {useRoom} from '../ui/Room'
import {useReviewLimits} from '../ui/CompareLink'
import {Rich} from '../ui/Math'
import {Loading,Missing,cx} from '../ui/Kit'
import {answerLetters,origin,kinds,type Question} from '../core/model'
import {titleOf} from '../core/library'
import {atlasPath,solutionLink} from '../core/atlas'
import {optionOrder} from '../core/checks'
import {guideLayouts,hasLayout,printSelection,type GuideLayout} from '../core/guide-print'
import {paginate} from '../core/paginate'
import {stepPoints} from '../core/run'
import '../styles/guide-print.css'

function sectionsFor(q:Question,solutions:boolean){
  const g=q.teaching!,p=q.paper!,credits=stepPoints(q,q.points)
  const sections:ReactNode[]=[<Prompt q={q}/>]
  if(!solutions)return sections
  const answer=q.kind==='choice'?q.answer:q.kind==='judge'?(q.answer==='A'?'正确':'错误'):undefined
  sections.push(<section className="gp-lead">
    <h2><span><Rich s={g.title}/></span>{answer&&<span className="gp-key">参考答案　{answer}</span>}</h2>
    <p><Rich s={g.cue}/></p>
    <p><b>第一行</b><Rich s={g.setup}/></p>
  </section>)
  g.steps.forEach((s,i)=>sections.push(<div className="gp-step">
    <b>{i+1}</b>
    <p><strong><Rich s={s.title}/></strong>　<Rich s={s.body}/>{credits[i]!==undefined&&<small>建议 {credits[i]} 分</small>}</p>
  </div>))
  if(g.options)sections.push(<div className="gp-compare">
    {answerLetters.map(s=><p key={s} className={cx(s===q.answer&&'correct')}><strong>{s}</strong><span><Rich s={g.options![s]}/></span></p>)}
  </div>)
  sections.push(<div className="gp-proof"><b>回头检查</b><Rich s={g.verify}/></div>)
  if(p.correction)sections.push(<div className="gp-proof"><b>原解校注</b><Rich s={p.correction}/></div>)
  if(g.alternative)sections.push(<div className="gp-proof"><b>另一种解法</b><Rich s={g.alternative}/></div>)
  if(g.transfer)sections.push(<div className="gp-transfer">
    <p><b>遮住下一行再试</b><Rich s={g.transfer[0]}/></p>
    <p><b>变式核对</b><Rich s={g.transfer[1]}/></p>
  </div>)
  return sections
}
type Drill='steps'|'changes'
const drillName=(v:Drill)=>v==='steps'?'关键一步':'真题变式'
const pad=(n:number)=>String(n).padStart(2,'0')
function practice(q:Question,mode:Drill,seq:number){
  const guide=q.teaching!
  const label=<h2><b>{pad(seq+1)}　{origin(q)}</b></h2>
  const blocks:ReactNode[]=[<Prompt q={q}/>]
  if(mode==='changes'){
    const [problem,answer]=guide.transfer!
    blocks.push(<div className="gp-lead gp-challenge"><h2>真题变式</h2><p><Rich s={problem}/></p></div>)
    return {q,seq,solved:false,blocks,mode,keyBlock:<section className="gp-drill-key" data-key={q.id}>
      {label}<p><Rich s={answer}/></p>
    </section>}
  }
  const card=guide.card!
  // Keep the order stable across reprints of the same exercise sheet.
  const options=optionOrder(card.stamp,'basic','2000-01-01').map(i=>card.choices[i])
  blocks.push(<div className="gp-lead gp-challenge">
    <h2>关键一步</h2><p><Rich s={card.ask}/></p>
    {options.map((v,i)=><p className="gp-pick" key={i}><b>{i+1}</b><span><Rich s={v.text}/></span></p>)}
  </div>)
  return {q,seq,solved:false,blocks,mode,keyBlock:<section className="gp-drill-key" data-key={q.id}>
    {label}
    {options.map((v,i)=><p className="gp-pick" key={i}>
      <b>{i+1}　{v.correct?'正确':'排除'}</b><span><Rich s={v.why}/></span>
    </p>)}
  </section>}
}
function groupsFor(rows:Question[],mode:GuideLayout){
  if(mode!=='steps'&&mode!=='changes')return (mode==='both'?[false,true]:[mode==='lesson']).flatMap(solved=>
    rows.map((q,seq)=>({q,seq,solved,blocks:sectionsFor(q,solved),mode,keys:false})))
  const questions=rows.map((q,i)=>practice(q,mode,i))
  return [...questions.map(v=>({...v,keys:false})),{
    q:rows[0],seq:0,solved:true,blocks:questions.map(v=>v.keyBlock),mode,keys:true
  }]
}
type Plan={indexes:number[],scale:number,spare:number}
const height=Math.floor(244*96/25.4),widthMM=210,pageHeightMM=297
function plan(el:HTMLElement):Plan[]{
  const sizes=Array.from(el.children,block=>Math.ceil(block.getBoundingClientRect().height+.1))
  const whole=sizes.reduce((s,v)=>s+v,0)
  if(whole<=height/.913){
    return [{indexes:sizes.map((_,i)=>i),scale:Math.min(1,height/whole),spare:Math.max(0,height-whole)}]
  }
  return paginate(sizes,height).map(parts=>{
    if(parts.some(v=>v.scale<.89))throw Error('一个解题步骤过长，暂无法完整排版。')
    return {indexes:parts.map(v=>v.index),scale:parts[0].scale,spare:height-parts.reduce((s,v)=>s+v.height,0)}
  })
}

function Page({q,seq,solved,plan,blocks,page,part,zoom,total,mode,keys}:{q:Question,seq:number,solved:boolean,plan:Plan,blocks:ReactNode[],page:number,part:number,zoom:number,total:number,mode:GuideLayout,keys:boolean}){
  const p=q.paper!
  const drill=mode==='steps'||mode==='changes'?drillName(mode):''
  const scale=plan.scale
  return <div className="pr-wrap" style={{width:widthMM*96/25.4*zoom,height:pageHeightMM*96/25.4*zoom}}>
    <section data-id={keys?'keys':q.id} className="print-page gp-print" style={{transform:'scale('+zoom+')'}}>
      <div className="gp-header">
        {keys?<><div><b>核对</b><h1>{drill}参考解法</h1></div><small>第 {plan.indexes[0]+1} – {plan.indexes.at(-1)!+1} 题</small></>:<>
          <div><b>{pad(seq+1)}</b><h1>{origin(q)}{part?' · 续':''}</h1></div>
          <small>{p.year>=2009&&kinds[q.kind]+'　'}{p.outside?'旧纲　':p.year<1997?'早年选题　':''}{p.debated?'题设存疑　':''}
            {drill?'另拟练习':<>{p.year<1997?'练习 ':''}{q.points} 分{p.printedPoints&&'　题面标注 '+p.printedPoints+' 分'}</>}</small>
        </>}
      </div>
      <div className="gp-body">
        <div className="gp-content" style={scale<1?{transform:'scale('+scale+')',transformOrigin:'top center'}:undefined}>
          {plan.indexes.map(i=><div className="gp-block" key={i}>{blocks[i]}</div>)}
        </div>
        {plan.spare>=90&&<div className="gp-notes">
          <div>{keys?<><b>订正与复习</b><span>重做题号　　　　　　　　　　</span></>:drill?<><b>我的思路</b><span>独立答对　 /　需订正　　　复习日期　　　　　　</span></>:solved?<><b>重做时先想到哪一步</b><span>自评　　　 分　　重做日期　　　　　　</span></>:<><b>我的作答</b><span>用时　　 分　　 秒</span></>}</div>
          <PrintRules space={plan.spare-42} writing={!solved}/>
        </div>}
      </div>
      <div className="gp-footer"><b>考研数学复习室　·　{drill||(solved?'真题研读':'独立演算')}</b>
        <span>{drill?(keys?'序号对应前面的练习页':'原题供参考，请完成下方练习'):solved?(q.kind==='written'?'分值仅供练习自评　':'')+titleOf(q.topic):'题面按历年资料整理'}</span>
        <span>{page}　/　{total}</span>
      </div>
    </section>
  </div>
}
function Preview({rows,mode,back}:{rows:Question[],mode:GuideLayout,back:string}){
  const [params,setParams]=useSearchParams()
  const loc=useLocation()
  const [groups]=useState(()=>groupsFor(rows,mode))
  const measure=useRef<HTMLDivElement>(null),output=useRef<HTMLDivElement>(null)
  const [plans,arrange]=useState<Plan[][]>(),[error,fail]=useState(''),[ready,enable]=useState(false)
  const [zoom,resize]=useState(1)
  useEffect(()=>{
    const change=()=>resize(Math.min(1,(document.documentElement.clientWidth-20)/(widthMM*96/25.4)))
    change()
    window.addEventListener('resize',change)
    return ()=>window.removeEventListener('resize',change)
  },[])
  useEffect(()=>{
    let dead=false
    const target=plans?output.current!:measure.current!
    async function wait(){
      await Promise.all([...target.querySelectorAll('img')].map(img=>img.decode()))
      await document.fonts.ready
      if(dead)return
      if(target.querySelector('.figure-failed,.katex-error')||!target.children.length)throw Error('请核对题图和公式是否完整。')
      if(!plans)arrange(Array.from(target.querySelectorAll<HTMLElement>('.gp-content'),plan))
      else enable(true)
    }
    void wait().catch(e=>{if(!dead)fail(e instanceof Error&&e.name==='Error'?e.message:'有题图加载失败，请重新加载后再试。')})
    return ()=>{dead=true}
  },[plans])
  const pages=plans?.flatMap((v,i)=>v.map((plan,part)=>({...groups[i],plan,part})))??[]
  const choose=(v:GuideLayout)=>{
    if(v===mode)return
    const next=new URLSearchParams(params)
    next.set('layout',v)
    setParams(next,{replace:true,state:loc.state})
    window.scrollTo(0,0)
  }
  return <main className="print-preview gp-preview">
    <div className="print-controls">
      <Link to={back} className="text-link"><ArrowLeft/>{back.startsWith('/question/')?'返回题目':'返回研读'}</Link>
      <div className="actions" role="group" aria-label="真题讲义内容">
        {guideLayouts.filter(([v])=>hasLayout(rows,v)).map(([v,label])=><button key={v} type="button" onClick={()=>choose(v)} aria-pressed={v===mode} className={cx('pill',v===mode&&'on')}>{label}</button>)}
      </div>
      <span className="meta">A4　{rows.length} 题{ready&&' · '+pages.length+' 页'}</span>
      <button className="btn primary" disabled={!ready||!!error} onClick={()=>window.print()}><Printer/>打印 / 存为 PDF</button>
    </div>
    <p className="print-help">{mode==='steps'||mode==='changes'?'原题供参考，另拟的'+drillName(mode)+'在题面下方，核对页统一附在最后。':mode==='both'?'先印全部题面，随后按相同顺序附讲解。':mode==='blank'?'每题另起一页，独立作答后再切换到带讲解版。':'题面、参考思路与变式放在一起。'}使用 A4、100% 缩放并关闭浏览器页眉和页脚。仅供个人复习。</p>
    {error?<div className="empty"><p>{error}</p><button className="btn" onClick={()=>location.reload()}><RefreshCw/>刷新</button></div>:!ready&&<Loading label="正在核对题图、公式和分页"/>}
    {!plans&&<div className="measure-pr gp-print" ref={measure} aria-hidden="true">
      {groups.map(({blocks},i)=><div className="gp-content" key={i}>{blocks.map((block,j)=><div key={j} className="gp-block">{block}</div>)}</div>)}
    </div>}
    <div className={cx('print-pages',!ready&&'not-ready')} ref={output}>
      {pages.map((p,i)=><Page {...p} page={i+1} zoom={zoom} total={pages.length} key={i}/>)}
    </div>
  </main>
}

export default function GuidePrint(){
  const {ids=''}=useParams()
  const {data,loading}=useRoom()
  const limits=useReviewLimits()
  const [params]=useSearchParams()
  const loc=useLocation()
  if(loading||!limits)return <Loading/>
  const rows=printSelection(ids,data,limits)
  if(!rows?.length)return <Missing title="这组题暂时不能生成研读讲义">
    <p>请核对当前卷种、本机题面和保留设置。进行中的考试及其同题版本也会被保护。</p>
    <Link className="btn" to={atlasPath}>返回研读</Link>
  </Missing>
  const mode=guideLayouts.find(([v])=>v===params.get('layout'))?.[0]??'lesson'
  if(!hasLayout(rows,mode))return <Missing title="所选题目中有未配套的练习"><Link className="btn" to={atlasPath+'?view='+mode}>返回研读选题</Link></Missing>
  const path=loc.state?.back
  const back=typeof path==='string'&&/^\/(papers\/solutions|question\/p[123]-\d{4}-\d{2}|run\/[\w-]+)(\?|$)/.test(path)?path:
    rows.length===1?solutionLink(rows[0].id):atlasPath
  return <Preview key={ids+mode} rows={rows} mode={mode} back={back}/>
}
