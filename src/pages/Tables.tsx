import {Link,useLocation,useNavigate,useParams} from 'react-router-dom'
import {useFilterParams} from '../ui/useFilterParams'
import {useState,useEffect,useMemo,useRef} from 'react'
import {Printer,ArrowLeft,ArrowRight,BookOpen,ArrowUpRight,ChevronRight,Eye,EyeOff,Files,Hash} from 'lucide-react'
import {names,subjectName,type Sheet,type FormulaRow} from '../core/model'
import {useRoom} from '../ui/Room'
import {Crumbs,Empty,Missing,PageHead,SearchBox,cx} from '../ui/Kit'
import {Rich,TopicMath} from '../ui/Math'
import {matchingRows,reference,sheetsFor,sheetLink} from '../core/reference'
import {CopyFormula} from './Lesson'

function FormulaLine({sheet,v,active,covered}:{sheet:string,v:FormulaRow,active:boolean,covered:boolean}){
  const [shown,reveal]=useState(false)
  const hidden=covered&&!shown
  const ref=useRef<HTMLDivElement>(null)
  const {key,state}=useLocation()
  useEffect(()=>{
    if(!active)return
    const id=requestAnimationFrame(()=>ref.current?.scrollIntoView({block:'center'}))
    return ()=>cancelAnimationFrame(id)
  },[active,key])
  return <div ref={ref} className={cx('reference-line',active&&'current',hidden&&'covered')} data-index={v.id}>
    <Link className="line-title" to={'/topic/'+v.topic+'?section=concept'} state={{resume:state?.resume,table:sheet,row:v.id}} title="查看适用条件和关联讲义">{v.label}<ArrowUpRight/></Link>
    <div className="line-math">
      {hidden&&<button className="recall-show" onClick={()=>reveal(true)} aria-label={'显示公式 · '+v.label}><Eye/>显示公式</button>}
      <div className="line-ink"><TopicMath s={v.formula}/></div>
    </div>
    <div className="line-usage"><Rich s={v.condition}/></div>
    <div className="line-action">
      {covered?(shown?<button className="icon" title="再遮住" aria-label={'遮住公式 · '+v.label} onClick={()=>reveal(false)}><EyeOff/></button>:null):<CopyFormula topic={v}/>}
    </div>
  </div>
}
function Table({sheet,index,active,covered,filtered}:{sheet:Sheet,index:number,active:number,covered:boolean,filtered:boolean}){
  const {t}=useRoom()
  return <article className="surface formula-sheet" data-table={sheet.id}>
    <div className="formula-sheet-intro">
      <div className="between wrap">
        <span className="eyebrow">{names[t]}　/　{subjectName(sheet.subject,t)}　·　{String(index+1).padStart(2,'0')}</span>
        {filtered?<Link className="text-link sheet-full" to={sheetLink(sheet)}>查看整表<ArrowRight/></Link>:<span className="meta">{sheet.rows.length} 条</span>}
      </div>
      <h2>{sheet.title}</h2>
      <p className="sub">{sheet.intro}</p>
    </div>
    <div className="reference-line row-label" aria-hidden="true"><span>条目</span><span>公式</span><span>条件与用法</span></div>
    {sheet.rows.map(v=><FormulaLine sheet={sheet.id} v={v} key={v.id+'-'+Number(covered)} active={v.id===active} covered={covered}/>)}
    <div className="sheet-signature"><span>考研数学复习室　·　{names[t]}公式速查表</span><span>{String(index+1).padStart(2,'0')}</span></div>
  </article>
}
function SideIndex({sheets,current,printAll}:{sheets:Sheet[],current:string,printAll:boolean}){
  const {data,t}=useRoom()
  const nav=useNavigate()
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const x=ref.current?.querySelector<HTMLElement>('[aria-current]')
    if(x&&ref.current)ref.current.scrollTop=x.offsetTop-ref.current.clientHeight*.42
  },[current])
  return <>
    <div className="table-index" ref={ref}>
      {data.subjects.map(k=><section key={k}>
        <h3>{subjectName(k,t)}</h3>
        {sheets.filter(s=>s.subject===k).map(s=><Link key={s.id} to={sheetLink(s)} aria-current={s.id===current?'page':undefined}>
          <span>{String(sheets.indexOf(s)+1).padStart(2,'0')}</span>{s.title}<ChevronRight/>
        </Link>)}
      </section>)}
    </div>
    <select className="mobile-sheet-picker" aria-label="切换速查表" value={current} onChange={e=>nav('/tables/'+e.target.value)}>
      {!current&&<option value="">{printAll?'整册预览':'切换速查表'}</option>}
      {sheets.map((s,i)=><option key={s.id} value={s.id}>{i+1}. {s.title}</option>)}
    </select>
  </>
}
export default function Tables(){
  const {t}=useRoom()
  const sheets=sheetsFor(t)
  const {id}=useParams()
  const [params,set]=useFilterParams()
  const printAll=params.get('all')==='1'
  const search=params.get('s')??''
  const query=!!search.trim()
  const current=id?sheets.find(s=>s.id===id):sheets[0]
  const active=Number(params.get('row'))
  const [recall,hide]=useState(false)
  const matches=useMemo(()=>matchingRows(sheets,search),[sheets,search])
  const display=query?matches:printAll?sheets:current?[current]:[]
  const count=matches.reduce((n,s)=>s.rows.length+n,0)
  const i=current?sheets.indexOf(current):0,prev=sheets[i-1],next=sheets[i+1]
  const scope=(s:string)=>{
    const p=new URLSearchParams()
    if(s)p.set('s',s)
    set(p,{replace:true})
    window.scrollTo(0,0)
  }
  const [printing,busy]=useState(false)
  const print=async()=>{
    if(printing)return
    busy(true)
    try{await document.fonts.ready;window.print()}finally{busy(false)}
  }
  if(!current&&!query&&!printAll)return <Missing title={reference.some(s=>s.id===id)?'该表不在当前卷种范围内':'没有找到这张表'}><Link className="btn" to="/tables">本卷速查表</Link></Missing>
  const covered=recall&&!printAll
  return <div className={cx('handbook',printAll&&'all-pages')}>
    <Crumbs items={[[names[t]+' · 公式手册','/formulas'],printAll?'整册预览':'公式速查表']}/>
    <PageHead title={printAll?names[t]+'公式速查表 · 整册预览':'公式速查表'} sub={printAll?'每张表单独排入一页 A4。打印时请选择纵向并关闭浏览器页眉页脚。':names[t]+' · '+sheets.length+' 张表　'+count+' 条'+(query?'匹配结果':'公式　·　点条目看讲义，右侧可复制 LaTeX。')}>
      {printAll?<Link className="btn" to={'/tables'+(id?'/'+id:'')}><ArrowLeft/>单表查阅</Link>:<>
        <Link to="/formulas" className="btn"><BookOpen/>考点卡片</Link>
        <Link to={'/tables'+(id?'/'+id:'')+'?all=1'} className="btn"><Files/>整册预览</Link>
      </>}
      {!query&&<button className="btn primary" disabled={printing} onClick={()=>void print()}><Printer/>{printAll?'打印整册':'打印本表'}</button>}
    </PageHead>
    {!printAll&&<div className="between wrap table-tools">
      <SearchBox value={search} onChange={scope} placeholder="搜索公式或用法，如 积化和差"/>
      <button className="btn small" aria-pressed={covered} onClick={()=>hide(v=>!v)}>{covered?<><Eye/>恢复公式</>:<><EyeOff/>遮住公式默写</>}</button>
    </div>}
    <div className="reference-layout">
      {!printAll&&<SideIndex sheets={sheets} current={query?'':current?.id??''} printAll={printAll}/>}
      <div className="reference-stack stack">
        {display.map(s=><Table key={s.id} sheet={s} index={sheets.findIndex(v=>v.id===s.id)}
          active={query||printAll?0:active} covered={covered} filtered={query}/>)}
        {!display.length&&<div className="surface"><Empty icon={<Hash/>} title="速查表中没有匹配项">
          <div className="actions"><button className="btn" onClick={()=>scope('')}>清除筛选</button><Link to="/formulas" className="btn">查看考点卡片</Link></div>
        </Empty></div>}
        {!printAll&&!query&&<nav className="sheet-navigation">
          {prev?<Link className="text-link" to={sheetLink(prev)}><ArrowLeft/>{prev.title}</Link>:<span/>}
          <Link className="text-link" to={next?sheetLink(next):'/flash'}>{next?next.title:'考点自测'}<ArrowRight/></Link>
        </nav>}
      </div>
    </div>
  </div>
}
