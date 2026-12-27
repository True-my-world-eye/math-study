import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {Link,useLocation,useParams,useSearchParams} from 'react-router-dom'
import {ArrowLeft,Printer,RefreshCw} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Loading,Missing} from '../ui/Kit'
import {Explanation,isPick,lettersFor,StaticOptions,Stem} from '../ui/Exercise'
import {firstHold} from '../core/protection'
import {StudyHold} from '../ui/StudyHold'
import {Prompt} from '../ui/PrintPrompt'
import '../styles/guide-print.css'
import {PrintRules} from '../ui/PrintRules'
import {Rich} from '../ui/Math'
import {nameForPrint} from '../ui/print-title'
import {examTitle,kinds,names,origin,picture,type Question} from '../core/model'
import {type Entry,pointsSum,asEntry} from '../core/run'
import {parseCode,checkEntries,isPaperCode,verifyPaper} from '../core/exchange'
import {paperLink,variantTitle,forVariant} from '../core/select'
import {paginate,type Part} from '../core/paginate'
import {methodOf,exercisesOf} from '../core/methods'
import {titleOf} from '../core/library'
import type {Data} from '../core/library'
import {keyOf,type History} from '../core/history'

const titles={paper:'空白题册',sheet:'答题卡',answers:'参考解析'}
type Format=keyof typeof titles
type Pack={id:string,caption:string,entries:Entry[],back:string,answers:boolean,minutes:number,variant?:string}
function getPack(id:string,variant:string,data:Data,h:History):Pack{
  if(id.startsWith('chapter-')){
    const chapter=data.chapters.find(c=>c.id===id.slice(8))
    if(!chapter)throw Error('当前卷种中没有本章内容')
    const basics=data.original.filter(q=>q.chapter===chapter.id&&!q.focus)
    return {id,caption:names[data.track]+' · '+chapter.title+' · 随堂习题',entries:basics.map(asEntry),back:'/chapter/'+chapter.id,answers:true,minutes:0}
  }
  if(id.startsWith('method-')){
    const m=methodOf(data.track,id.slice(7))
    if(!m)throw Error('当前卷种中没有这个专题')
    return {id,caption:m.title,entries:exercisesOf(m).map(asEntry),back:'/methods/'+m.id,answers:true,minutes:0}
  }
  if(id.startsWith('year-')){
    const y=Number(id.slice(5))
    const rows=forVariant(data.paperMap.get(y)??[],variant)
    if(!rows.length)throw Error('未能定位原卷，请从年份页重新选择。')
    return {id,caption:examTitle(data.track,y)+variantTitle(variant),entries:rows.map(asEntry),back:paperLink({year:y,variant}),answers:false,minutes:0,variant}
  }
  if(id.startsWith('review-')){
    const target=parseCode(id.slice(7))
    if(target.track!==data.track)throw Error('请切换至'+names[target.track]+'查看这份复习题册')
    verifyPaper(target,data.byId,data.reserved)
    if(!target.items.every(v=>h.reviews.get(v.qid)?.trigger))throw Error('有题目已从本机错题本移除，请重新选择。')
    return {id,caption:names[data.track]+' · 错题复练',entries:target.items,back:'/review',answers:true,minutes:0}
  }
  if(isPaperCode(id)){
    const code=parseCode(id)
    if(code.track!==data.track)throw Error('请先切换至'+names[code.track]+'再打印')
    verifyPaper(code,data.byId,data.reserved)
    return {id,caption:code.title,entries:code.items,back:'/same/'+id,answers:false,minutes:code.minutes}
  }
  const r=h.recent.find(r=>r.id===id)
  if(!r)throw Error('当前卷种中没有这条作答记录')
  return {id,caption:r.title,entries:r.items,back:'/run/'+r.id,answers:!!r.handed,minutes:r.deadline?Math.floor((r.deadline-r.created)/60000):0}
}
type Printed={q:Question,num:number,pts:number}
function splitNote(raw:string){
  const rows:string[]=[]
  let text='',lines=0,count=0
  for(const c of raw){
    text+=c
    if(++count>=360||c==='\n'&&++lines>=8){rows.push(text);text='';lines=count=0}
  }
  if(text)rows.push(text)
  return rows
}
function makeBlocks(pack:Pack,data:Data,format:Format,room:boolean,notes?:History){
  const items=pack.entries.map(({qid,points},i):Printed=>({q:data.byId.get(qid)!,num:i+1,pts:points}))
  const count=items.length
  const blocks:ReactNode[]=[],breaks=new Set<number>()
  const answers=format==='answers',sheet=format==='sheet'
  const early=items.some(v=>v.q.paper&&v.q.paper.year<1997)
  const recall=items.some(v=>v.q.paper?.year===2027)
  const sub=(q:Question,num:number,pts:number,seg=0)=><div className="pr-item-head">
    <b>第 {num} 题{seg?'（续）':''}</b><span>{kinds[q.kind]}　{q.paper&&q.paper.year<1997?'练习 ':''}{pts} 分{q.paper?.printedPoints?'　题面标注 '+q.paper.printedPoints+' 分':''}</span>
    {q.paper?.year===2027&&<span>回忆版</span>}
    {answers&&<span className="pr-source">{q.focus?.title??titleOf(q.topic)}{q.paper?'　'+origin(q):''}</span>}
  </div>
  blocks.push(<div className="pr-intro">
    <h1>{nameForPrint(pack.caption)}</h1>
    <div>{count} 题　·　{pointsSum(pack.entries)} 分{pack.minutes>0?'　·　'+pack.minutes+' 分钟':''}　·　{titles[format]}</div>
    {!answers&&<div className="pr-name"><span>姓名 __________________</span><span>日期 __________________</span><span>得分 ______________</span></div>}
    <p>{sheet?'请按题号作答，解答题需写出必要的过程和结论。':answers?'供对照复盘，主观题按解题步骤自行评估。':'题面保留原编号时，以本册上方的题号和分值为准。'}{recall&&' 2027 为回忆整理版。'}{early&&' 早年选题使用练习分值。'}</p>
  </div>)
  if(answers&&pack.id.startsWith('method-')){
    const m=methodOf(data.track,pack.id.slice(7))!
    blocks.push(<div className="pr-method">
      <p><b>怎样下手　</b><Rich s={m.cue}/></p>
      {m.guide.map(([title,line])=><p key={title}><b>{title}　</b><Rich s={line}/></p>)}
      <p><b>易错　</b><Rich s={m.trap}/></p>
    </div>)
  }
  if(sheet){
    const choice=items.filter(t=>isPick(t.q)),fill=items.filter(t=>t.q.kind==='fill'),long=items.filter(t=>t.q.kind==='written')
    for(let i=0;i<choice.length;i+=12){
      blocks.push(<div className="pr-group"><h2>选择与判断{!i?'':'（续）'}</h2>
        <div className="pr-bubbles">{choice.slice(i,i+12).map(({q,num,pts})=><div key={num}>
          <span>{num}. <small>（{pts} 分）</small></span>{lettersFor(q).map((a,j)=><b key={a}>〔{q.kind==='judge'?(j?'错':'对'):a}〕</b>)}
        </div>)}</div></div>)
    }
    for(let i=0;i<fill.length;i+=2){
      blocks.push(<div className="pr-group">
        {i===0&&<h2>填空题</h2>}
        <div className="pr-fill">{fill.slice(i,i+2).map(({num,pts})=><div key={num}>{num}. <small>（{pts} 分）</small></div>)}</div>
      </div>)
    }
    if((choice.length||fill.length)&&long.length)breaks.add(blocks.length)
    for(const {q,num,pts} of long)blocks.push(<div className="pr-write">{sub(q,num,pts)}<div>解</div></div>)
  }else{
    for(const {q,num,pts} of items){
      if(q.paper?.typeset&&q.teaching){
        const g=q.teaching
        if(!answers)blocks.push(<div className={cx('pr-question',room&&q.kind==='written'&&'with-space')}>
          {sub(q,num,pts)}<Prompt q={q}/>
        </div>)
        else{
          // Keep a complete worked solution, with natural page breaks between steps.
          const lines=[g.setup,...g.steps.map(s=>s.title+'　'+s.body),'核对　'+g.verify]
          if(q.paper.correction)lines.push('校勘　'+q.paper.correction)
          for(let i=0;i<lines.length;i+=3)blocks.push(<div className="pr-question pr-solution">
            {sub(q,num,pts,i)}
            {i===0&&<p><b>{q.kind==='choice'&&q.answer?'参考答案 '+q.answer+'　':''}</b><Rich s={g.title}/></p>}
            {lines.slice(i,i+3).map((s,j)=><p key={j}><Rich s={s}/></p>)}
          </div>)
        }
      }else if(answers&&q.paper){
        for(const [index,[,height,width]] of q.paper.a.entries())blocks.push(<div className="pr-question">
          {sub(q,num,pts,index)}
          {index===0&&q.paper.correction&&<p className="pr-errata"><strong>校勘提示　</strong><Rich s={q.paper.correction}/></p>}
          <img src={picture(q,'a',index)} width={width} height={height} alt={'第 '+num+' 题参考解答'}/>
        </div>)
      }else blocks.push(<div className={cx('pr-question',!answers&&room&&q.kind==='written'&&'with-space')}>
        {sub(q,num,pts)}
        {answers?<Explanation q={q} print points={pts}/>:<><Stem print q={q} eager/><StaticOptions q={q}/></>}
      </div>)
      if(notes&&answers){
        const review=notes.reviews.get(q.id)
        const note=notes.marks.get(keyOf(data.track,'question',q.id))?.text?.trim()??''
        if(review?.trigger){
          const {latest,wrong,marked,trigger}=review
          const status='上次 '+latest.i.earned+' / '+latest.i.points+' 分　失分 '+wrong+' 次　标记 '+marked+' 次'+(trigger.i.reason?'　'+trigger.i.reason:'')
          const parts=splitNote(note)
          for(const [i,part] of (parts.length?parts:['']).entries()){
            blocks.push(<div className="pr-personal"><b>第 {num} 题 · 我的复盘{i?'（续）':''}</b>{!i&&<span>　{status}</span>}{part&&<p>{part}</p>}</div>)
          }
        }
      }
    }
  }
  return {blocks,breaks}
}
const capacity=Math.floor(245*96/25.4)-2
function MethodSpace({spare,writing,num}:{spare:number,writing:boolean,num:number}){
  if(spare<38)return null
  return <div className={cx('pr-method-space',writing&&'writing')} style={{height:spare-2}}>
    {writing?<div>解</div>:<div className="pr-reflect">
      <b>第 {num} 题复盘</b>
      <span>自评　　／12</span><span>重做日期　　　　</span><span>最需要补的一步</span>
    </div>}
    {spare>67&&<PrintRules space={spare-42} writing={writing}/>}
  </div>
}
function Preview({pack,mode}:{pack:Pack,mode:Format}){
  const {data,t,h:history}=useRoom()
  const [personal,include]=useState(false)
  const [room,toggle]=useState(false)
  const batch=useMemo(()=>makeBlocks(pack,data,mode,room,personal?history:undefined),[pack,data,mode,room,personal,history])
  const [pages,build]=useState<Part[][]>([])
  const [ready,enable]=useState(false),[error,fail]=useState('')
  const ref=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null)
  const [zoom,resize]=useState(1)
  const title=names[t]+' · '+titles[mode]
  const method=pack.id.startsWith('method-')&&mode!=='sheet'
  function printParts(parts:Part[]){
    const skip=mode==='answers'?2:1
    const slots=parts.filter(s=>s.index>=skip).length
    const free=method&&slots?Math.floor((capacity-parts.reduce((total,p)=>total+p.height,0))/slots):0
    return parts.map(({index,height,scale})=>{
      const extra=method&&index>=skip&&room&&mode==='paper'?Math.floor((65-2.4)*96/25.4):0
      const spare=index>=skip&&free+extra>=38?free+extra:0
      return <div className={cx('pr-box',spare>0&&'pr-room')} key={index} style={{height:height+spare-extra}}>
        <div className="pr-block" style={scale<1?{transform:'scale('+scale+')',transformOrigin:'top center'}:undefined}>{batch.blocks[index]}</div>
        {spare>0&&<MethodSpace spare={spare} writing={mode==='paper'} num={index-skip+1}/>}
      </div>
    })
  }
  useEffect(()=>{
    const onResize=()=>resize(Math.min(1,(document.documentElement.clientWidth-20)/(210*96/25.4)))
    onResize()
    window.addEventListener('resize',onResize)
    return ()=>window.removeEventListener('resize',onResize)
  },[])
  useEffect(()=>{
    let dead=false
    build([]);enable(false);fail('')
    const node=ref.current!
    async function measure(){
      await document.fonts.ready
      await Promise.all(Array.from(node.querySelectorAll('img')).map(img=>img.decode()))
      if(dead)return
      if(node.querySelector('.img-error'))throw Error()
      const h=Array.from(node.children).map(c=>Math.ceil(c.getBoundingClientRect().height*10)/10)
      const result=paginate(h,capacity,batch.breaks)
      if(!dead)build(result)
    }
    void measure().catch(()=>{if(!dead)fail('部分题面或解析未能加载。请核对题库和离线缓存后刷新。')})
    return ()=>{dead=true}
  },[batch])
  useEffect(()=>{
    if(!pages.length)return
    let dead=false
    const render=async()=>{
      const output=body.current!
      await Promise.all(Array.from(output.querySelectorAll('img')).map(img=>img.decode()))
      await document.fonts.ready
      if(output.querySelector('.img-error'))throw Error()
      if(!dead)enable(true)
    }
    void render().catch(()=>{if(!dead)fail('有未加载的图片，请刷新后再打印。')})
    return ()=>{dead=true}
  },[pages])
  const link=(target:string)=>'/print/'+pack.id+'/'+target+(pack.variant?'?variant='+encodeURIComponent(pack.variant):'')
  const w=210*96/25.4,h=297*96/25.4
  return <main className="print-preview">
    <div className="print-controls">
      <Link to={pack.back} className="text-link"><ArrowLeft/>{pack.id.startsWith('chapter-')?'返回章节':pack.id.startsWith('method-')?'返回专题':pack.back==='/review'?'返回错题本':'返回试卷'}</Link>
      <nav className="actions">{pack.id.startsWith('chapter-')&&<Link className="pill" to={'/print/notes/'+pack.id.slice(8)}>本章讲义</Link>}{Object.entries(titles).filter(([k])=>k!=='answers'||pack.answers).map(([key,label])=><Link state={isPaperCode(pack.id)?{label:pack.caption}:undefined} className={cx('pill',key===mode&&'on')} key={key} aria-current={key===mode?'page':undefined} to={link(key)}>{label}</Link>)}</nav>
      {mode==='paper'&&<label className="check-line"><input type="checkbox" checked={room} onChange={()=>toggle(v=>!v)}/>{method?'加大答题区':'解答题留白'}</label>}
      {mode==='answers'&&pack.back==='/review'&&<label className="check-line"><input type="checkbox" checked={personal} onChange={e=>include(e.target.checked)}/>附上我的得分、原因和笔记</label>}
      <span className="meta">A4　{ready&&pages.length+' 页'}</span>
      <button className="btn primary" disabled={!ready||!!error} onClick={()=>window.print()}><Printer/>打印 / 存为 PDF</button>
    </div>
    <p className="print-help">选择 A4、缩放 100%、关闭浏览器页眉和页脚。打印前请核对总页数与公式。</p>
    {error?<div className="empty"><p>{error}</p><button className="btn" onClick={()=>location.reload()}><RefreshCw/>刷新</button></div>:!ready&&<Loading label="正在加载图片和分页"/>}
    <div aria-hidden="true" className="measure-pr print-ink" ref={ref}>{batch.blocks.map((node,j)=><div className="pr-block" key={j}>{node}</div>)}</div>
    <div ref={body} className={cx('print-pages',!ready&&'not-ready')}>
      {pages.map((parts,page)=><div key={page} className="pr-wrap" style={{width:w*zoom,height:h*zoom}}>
        <section className="print-page print-ink" style={{transform:'scale('+zoom+')'}}>
          <div className="pr-header"><span>考研数学复习室</span><span>{title}</span></div>
          <div className="pr-body">{printParts(parts)}</div>
          <div className="pr-footer"><span>{nameForPrint(pack.caption)}</span><span>第 {page+1} 页 / 共 {pages.length} 页</span></div>
        </section>
      </div>)}
    </div>
  </main>
}
export default function Print(){
  const {id='',mode=''}=useParams(),{data,loading,h,p}=useRoom()
  const [params]=useSearchParams(),loc=useLocation()
  const variant=params.get('variant')??''
  const result=useMemo(()=>{
    try{
      const pack=getPack(id,variant,data,h)
      checkEntries(pack.entries,data.byId,p.reserved)
      if(!Object.hasOwn(titles,mode)||mode==='answers'&&!pack.answers)throw Error('请先完成交卷，再从成绩单或答题卡打印解析。')
      const hold=firstHold(pack.entries,data,mode!=='answers')
      if(hold)return {hold}
      const caption=typeof loc.state?.label==='string'&&isPaperCode(id)?loc.state.label:pack.caption
      return {pack:{...pack,caption}}
    }catch(e){return {error:(e as Error).message}}
  },[id,mode,variant,data,h,p.reserved,loc.state])
  if(loading)return <Loading/>
  if(result.hold)return <StudyHold hold={result.hold}/>
  if(!result.pack)return <Missing title={result.error}/>
  return <Preview key={id+mode+variant} pack={result.pack} mode={mode as Format}/>
}
