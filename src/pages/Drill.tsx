import {useEffect,useRef,useState,type RefObject} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,ArrowLeft,Check,ChevronLeft,ChevronRight,Bookmark,Hash,NotebookPen,ListOrdered,Tags} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Crumbs,Empty,Loading,Missing,PageHead,Segments,Star,More} from '../ui/Kit'
import {exerciseUrl,getIndex,itemLocation,drillUrl,drillPart,type Mark,type DrillItem,type DrillIndex} from '../core/drill'
import {names,subjectName} from '../core/model'
import {pageUrl} from '../core/books'

const choices=[['all','全部'],['picked','基础篇推荐'],['todo','未练'],['read','已练'],['star','收藏'],['memo','笔记']] as const
type Choice=typeof choices[number][0]
const target=(item:DrillItem,single:boolean,picked=false)=>single?drillUrl(item)+(picked?'?from=picked':''):exerciseUrl(item,false,picked)

function NumberLinks({items,picked=false,single=false}:{items:DrillItem[],picked?:boolean,single?:boolean}){
  const {note}=useRoom()
  return <div className="exercise-numbers">{items.map(v=>{
    const status=note('drill',v.id)
    const label='第 '+v.no+' 题'+(status?.read?' · 已练':'')+(status?.star?' · 已收藏':'')+(status?.text?' · 有笔记':'')+(v.ref?' · 推荐':'')
    return <Link to={target(v,single,picked)} title={label} aria-label={label} key={v.no} className={cx(status?.read&&'done',v.ref>0&&!picked&&'picked')}>
      {v.no}{status?.star&&<Bookmark className="mark" fill="currentColor"/>}{status?.read&&<Check className="done-tick"/>}
    </Link>
  })}</div>
}
function ChapterExercises({list,picked,single}:{list:DrillItem[],picked:boolean,single:boolean}){
  const {note,data}=useRoom()
  const first=list[0],ref=list.find(v=>v.ref)?.ref
  const groups=[...new Set(list.map(v=>[v.stage===1?'一阶':v.stage===2?'二阶':'',v.kind,v.groupLabel].filter(Boolean).join(' ')))]
  const links=first.track===3?({c02:['c02','c03'],c04:['c04','c05','c06'],c07:['c07','c13']} as Record<string,string[]>)[first.chapter]:undefined
  return <section className="surface pad exercise-chapter">
    <div className="between wrap"><h2>{first.title}</h2><span className="meta">已练 {list.filter(v=>note('drill',v.id)?.read).length} / {list.length}</span></div>
    {groups.map(name=>{
      const items=list.filter(v=>[v.stage===1?'一阶':v.stage===2?'二阶':'',v.kind,v.groupLabel].filter(Boolean).join(' ')===name)
      return <div className="number-group" key={name}><span className="meta">{name}</span><NumberLinks items={items} picked={picked} single={single}/></div>
    })}
    <div className="actions exercise-links">
      {(links??[first.chapter]).map(ch=><Link key={ch} to={'/chapter/'+ch} className="text-link">{links?data.chapters.find(s=>s.id===ch)?.title:'查讲义'} <ArrowUpRight/></Link>)}
      {!!ref&&<Link to={pageUrl('wu27',ref)} className="text-link">基础篇推荐页 · PDF {ref} <ArrowUpRight/></Link>}
    </div>
  </section>
}
export function PickedExercises({chapter}:{chapter:string}){
  const {t,data}=useRoom()
  if(t!==2)return null
  const items=getIndex(data.books)?.selected.filter(v=>v.chapter===chapter)
  if(!items?.length)return null
  return <section className="surface pad picked-panel">
    <div className="between wrap"><h3>基础篇推荐练习</h3><More to={'/drill?chapter='+chapter}>看本章全部习题</More></div>
    <p>数二高数分册 · 共 {items.length} 题　<Link className="text-link" to={pageUrl('wu27',items[0].ref)}>看推荐页 <ArrowUpRight/></Link></p>
    <NumberLinks items={items} picked/>
  </section>
}

function OpenNumber({guide,single}:{guide:DrillIndex,single:boolean}){
  const [value,set]=useState('')
  const nav=useNavigate()
  const item=guide.byNo.get(Number(value))
  const min=guide.items[0].no,max=guide.items.at(-1)!.no
  return <form className="row drill-jump" onSubmit={e=>{e.preventDefault();if(item)nav(target(item,single))}}>
    <label className="row"><Hash/><input type="number" value={value} onChange={e=>set(e.target.value)} placeholder={'题号 '+min+' – '+max} aria-label="输入习题号" min={min} max={max} required/></label>
    <button type="submit" className="btn" disabled={!item}>按号打开<ArrowRight/></button>
  </form>
}
function Directory({guide}:{guide:DrillIndex}){
  const {note,t,data}=useRoom()
  const [params,set]=useSearchParams()
  const parts=data.subjects.filter(s=>guide.items.some(i=>i.subject===s))
  const requested=guide.items.find(v=>v.chapter===params.get('chapter'))
  const current=requested?.subject??parts.find(v=>v===params.get('part'))??parts[0]
  const part=guide.items.filter(v=>v.subject===current)
  const single=params.get('view')==='single'||!params.has('view')&&(t!==2||current!=='c')
  const allowed=choices.filter(v=>v[0]!=='picked'||part.some(i=>i.ref))
  const mode=allowed.find(v=>v[0]===params.get('show'))?.[0]??'all'
  const chapters=[...new Map(part.map(v=>[v.chapter,v.title])).entries()]
  const chapter=requested?.chapter??''
  const filters=(scope:string,mode:Choice,part=current,view=single)=>{
    const p=new URLSearchParams({part,view:view?'single':'page'})
    if(scope)p.set('chapter',scope)
    if(mode!=='all')p.set('show',mode)
    set(p,{replace:true});window.scrollTo(0,0)
  }
  const pool=part.filter(v=>!chapter||v.chapter===chapter)
  const done=pool.filter(v=>note('drill',v.id)?.read)
  const display=pool.filter(v=>{
    const n=note('drill',v.id)
    return mode==='all'||(mode==='star'?n?.star:mode==='picked'?v.ref:mode==='todo'?!n?.read:mode==='memo'?n?.text:n?.read)
  })
  const todo=display.find(v=>!note('drill',v.id)?.read)
  const visibleQuizzes=guide.quizzes.filter((_,i)=>data.subjects[Math.floor(i/2)]===current)
  const completed=guide.items.filter(v=>note('drill',v.id)?.read).length
  return <>
    <Crumbs items={[[ '教材书架','/books' ],'基础过关 660 题']}/>
    <PageHead eyebrow={'李永乐等　/　'+guide.items[0].q.edition} title={names[t]+' · 基础过关 660 题'} sub={'本卷已练 '+completed+' / '+guide.items.length+' 题。'+(t===3?'题册与答案册分开，保留书中一阶、二阶及 A、B 组。':t===2?'高数分册含 '+guide.selected.length+' 道 2027 基础篇推荐题。':'按原书连续编号，可直接输入其他分册的题号。')}>
      <OpenNumber guide={guide} single={single}/>
    </PageHead>
    <div className="workbook-tools drill-tabs">
      <Segments label="选择分册" value={current} options={parts.map(s=>[s,(s==='p'?'概率统计':subjectName(s,t))+' '+guide.items.filter(v=>v.subject===s).length])} onChange={s=>filters('',mode==='picked'?'all':mode,s)}/>
      {part[0].q.tags&&<Link className="text-link accent" to="/books/topics?source=j"><Tags/>按考点练习<ArrowRight/></Link>}
    </div>
    <div className="surface pad drill-summary">
      <div className="between wrap">
        <div className="row">
          <select aria-label="教材章节" value={chapter} onChange={e=>filters(e.target.value,mode)}>
            <option value="">全部章节</option>{chapters.map(([id,title])=><option key={id} value={id}>{title}</option>)}
          </select>
          <span className="sub">已练 {done.length} / {pool.length}</span>
        </div>
        <Segments label="打开方式" value={single?'single':'page'} options={[[ 'single','单题练习' ],[ 'page','教材原页' ]]} onChange={v=>filters(chapter,mode,current,v==='single')}/>
      </div>
      <div className="read-bar"><span style={{width:(100*done.length/Math.max(1,pool.length))+'%'}}/></div>
      <div className="between wrap">
        <Segments label="筛选习题" options={allowed} value={mode} onChange={v=>filters(chapter,v)}/>
        {todo?<Link className="btn primary small" to={target(todo,single,mode==='picked')}>{done.length?'继续':'打开'}第 {todo.no} 题 <ArrowRight/></Link>:<span className="meta">当前 {display.length} 题</span>}
      </div>
      {visibleQuizzes.length>0&&<div className="quiz-pairs">{visibleQuizzes.map(([name,q,a],i)=><div className="actions" key={q}>
        <Link className="text-link" to={pageUrl('j3q',q)}>{name}自测 {i+1}<ArrowUpRight/></Link>
        <Link className="text-link accent" to={pageUrl('j3a',a)}>对照答案<ArrowRight/></Link>
      </div>)}</div>}
    </div>
    {display.length?<div className="grid cols2 number-grid">
      {chapters.map(([id])=>{
        const list=display.filter(v=>v.chapter===id)
        return list.length?<ChapterExercises key={id} list={list} picked={mode==='picked'} single={single}/>:null
      })}
    </div>:<Empty title="没有符合筛选条件的题号"><button className="btn" onClick={()=>filters('','all')}>全部题号</button></Empty>}
    <aside className="book-explain"><p>{part[0].q.id==='drill'?'题号下的短线标示推荐题。':''}单题练习先显示题目，按需展开解析。教材原页可上下翻阅，同一题的笔记和已练状态共享。教材练习不参与站内考试计分。</p></aside>
  </>
}
export default function Drill(){
  const {data,loading,t}=useRoom()
  const guide=getIndex(data.books,t)
  return loading?<Loading/>:!guide?<Missing title="尚未加载该分册的题号索引"><Link to="/books" className="btn">返回书架</Link></Missing>:<Directory guide={guide} key={t}/>
}

export function useDrillPage(id:string,page:number){
  const {data,t}=useRoom()
  const [params]=useSearchParams()
  const guide=id==='drill'?getIndex(data.books,t===2?2:undefined):id.startsWith('j')?getIndex(data.books,t):undefined
  const loc=guide&&itemLocation(guide,page,Number(params.get('q')),id)
  const picked=!!loc?.active?.ref&&params.get('list')==='picked'
  return loc&&guide?{...loc,guide,picked}:undefined
}
type Location=NonNullable<ReturnType<typeof useDrillPage>>
export function DrillBar({loc,edit}:{loc:Location,edit:()=>void}){
  const {note,save,t}=useRoom()
  const {active,here,answer,guide,picked}=loc
  const legacy=t!==2&&guide.items[0].q.id==='drill'
  const list=picked?guide.selected:guide.items
  const i=active?list.indexOf(active):-1
  const previous=list[i-1],next=list[i+1]
  const key=active?.id??''
  const done=!!active&&!!note('drill',key)?.read
  if(!here.length&&!active)return null
  return <div className="drill-bar workbook-bar">
    {legacy?<span className="meta">数二旧版笔记</span>:<Link className="text-link" to={picked?'/drill?show=picked':active?drillPart(active):'/drill'}><ListOrdered/>题号表</Link>}
    <div className="drill-local row">
      <span>{answer?'本页解答':'本页题目'}</span>
      {here.map(v=><Link replace key={v.no} aria-current={v===active?'location':undefined} to={exerciseUrl(v,answer,picked)}>{v.no}</Link>)}
    </div>
    {active?<div className="row active-exercise">
      {legacy?<b>第 {active.no} 题</b>:<Link to={drillUrl(active)} className="text-link accent" title="单题练习">{picked?'推荐':'单题'} {active.no}</Link>}
      <Link className="text-link accent" replace to={exerciseUrl(active,!answer,picked)}>{answer?'回题目':'看解答'}{answer?<ArrowLeft/>:<ArrowRight/>}</Link>
      <button className={cx('text-link',done&&'accent')} aria-pressed={done} onClick={()=>void save('drill',key,{read:!done}).catch(()=>{})}><Check/>{done?'已练':'标为已练'}</button>
      <Star kind="drill" id={key}/>
      <button className="icon" title="本题笔记" aria-label="本题笔记" onClick={edit}><NotebookPen/></button>
      <div className="row drill-step">
        {previous?<Link className="text-link" aria-label="上一题" title="上一题" replace to={exerciseUrl(previous,false,picked)}><ChevronLeft/></Link>:null}
        {next?<Link className="text-link" aria-label="下一题" title="下一题" replace to={exerciseUrl(next,false,picked)}><ChevronRight/></Link>:null}
      </div>
    </div>:<span className="meta">点题号可在原题与解答间切换</span>}
  </div>
}

export function PositionMark({point,canvas}:{point:Mark,canvas:RefObject<HTMLDivElement|null>}){
  const marker=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    const stage=canvas.current,target=marker.current
    if(!stage||!target)return
    const update=()=>{
      const img=stage.querySelector<HTMLImageElement>('img.scan')
      if(!img?.complete||!img.naturalWidth||!img.clientWidth){
        target.style.display='none'
        return
      }
      const ratio=Math.min(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight)
      const w=img.naturalWidth*ratio,h=img.naturalHeight*ratio
      const x=point.x*w/10000+(img.clientWidth-w)/2
      const y=point.y*h/10000+(img.clientHeight-h)/2
      Object.assign(target.style,{display:'block',left:x-3+'px',top:y-3+'px',width:w*.062+6+'px',height:h*.023+6+'px'})
      stage.scrollTo(Math.max(0,x-stage.clientWidth*.12),Math.max(0,y-stage.clientHeight*.11))
    }
    const ob=new ResizeObserver(update)
    const observe=()=>{
      ob.disconnect()
      ob.observe(stage)
      const img=stage.querySelector<HTMLImageElement>('img.scan')
      if(img)ob.observe(img)
      update()
    }
    const changes=new MutationObserver(observe)
    changes.observe(stage,{childList:true,subtree:true})
    stage.addEventListener('load',update,true)
    observe()
    return ()=>{ob.disconnect();changes.disconnect();stage.removeEventListener('load',update,true)}
  },[point,canvas])
  return <span ref={marker} aria-hidden="true" className="position-mark"/>
}
