import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookOpen,ChevronRight,LockKeyhole,LockKeyholeOpen,RefreshCw} from 'lucide-react'
import {useRoom} from './Room'
import {Ask,cx,Empty,Loading,SearchBox} from './Kit'
import {ChapterSelect,TopicSelect,Subjects,useSubjectFilter} from './Filters'
import {inLabs} from '../labs/catalog'
import {isExtended} from '../core/library'
import {introYears,kinds,names} from '../core/model'
import {conditions,selectBank,type Selection} from '../core/select'

import {website,withExams} from '../core/edition'
export function useBank(){
  const f=useSubjectFilter()
  const {data,h,p}=useRoom()
  const get=(s:string)=>f.params.get(s)??''
  const source=get('source')||(!p.includeAnnual?'original':'mix')
  const selection:Selection={editions:get('editions')==='all',subject:f.subject,chapter:f.chapter,topic:f.topic,source,kind:source==='method'?'written':get('kind'),status:get('status'),from:get('from'),until:get('until'),query:get('q'),order:get('order'),lab:get('lab')}
  const rows=selectBank(data,h,selection)
  const [at,move]=useState(1)
  const key=conditions(selection)
  useEffect(()=>move(1),[key])
  const size=12
  const page=Math.min(at,Math.max(1,Math.ceil(rows.length/size)))
  const cur=rows.slice((page-1)*size,page*size)
  const years=data.years.filter(y=>!p.reserved.includes(y)&&(source==='old'?data.paperMap.get(y)?.some(isExtended):y>=introYears))
  const reset=()=>f.set({subject:'',chapter:'',topic:'',source:'mix',kind:'',status:'',from:'',until:'',q:'',order:'',lab:'',editions:''})
  return {f,s:selection,rows,move,size,page,cur,years,reset}
}
export type Bank=ReturnType<typeof useBank>
export function BankFilters({bank}:{bank:Bank}){
  const {f,s,years,reset}=bank
  const {data,p,t}=useRoom()
  const tools=new Set(data.bank.map(q=>q.replay?.lab).filter(Boolean))
  return <div className="bank-filters surface">
    <div className="between filter-top">
      <Subjects f={f}/>
      <button className="text-link" onClick={reset}><RefreshCw/>清除筛选</button>
    </div>
    <div className="filter-selects">
      <ChapterSelect f={f}/><TopicSelect f={f}/>
      <select aria-label="题目来源" value={s.source} onChange={e=>f.set({source:e.target.value,editions:'',from:'',until:'',kind:e.target.value==='method'?'written':s.kind==='judge'||s.source==='method'?'':s.kind})}>
        <option value="mix">真题与原创</option><option value="original">原创题</option>
        {(data.personal.some(v=>!v.personal?.archived)||s.source==='personal')&&<option value="personal">我的题目</option>}
        <option value="basic">随堂练习</option><option value="method">大题专题</option>
        <option value="annual">历年真题</option><option value="old">早年、旧纲与存疑题</option>
      </select>
      <select aria-label="题型" disabled={s.source==='method'} value={s.source==='method'?'written':s.kind} onChange={e=>f.set({kind:e.target.value})}>
        <option value="">全部题型</option>{Object.entries(kinds).filter(([k])=>k!=='judge'||s.source==='old'&&data.track===3).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <select aria-label="练习状态" value={s.status} onChange={e=>f.set({status:e.target.value})}>
        <option value="">全部状态</option><option value="new">未练过</option><option value="wrong">错题本</option><option value="correct">上次全对</option><option value="draft">有单题草稿</option><option value="star">已收藏</option>
      </select>
      <SearchBox value={s.query} onChange={v=>f.set({q:v})} placeholder="搜索题干、考点或年份"/>
      {(s.source==='annual'||s.source==='old')&&<>
        <select value={s.from} aria-label="起始年份" onChange={e=>f.set({from:e.target.value})}><option value="">不限起始</option>{years.slice().reverse().map(y=><option key={y} value={y}>{y} 年起</option>)}</select>
        <select value={s.until} aria-label="截止年份" onChange={e=>f.set({until:e.target.value})}><option value="">不限截止</option>{years.map(y=><option key={y} value={y}>{y} 年止</option>)}</select>
      </>}
      <select value={s.lab} aria-label="关联实验" onChange={e=>f.set({lab:e.target.value})}>
        <option value="">不限实验</option><option value="all">可带入实验</option>
        {inLabs(t).filter(l=>tools.has(l.id)).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
      </select>
      <select value={s.order} aria-label="排列方式" onChange={e=>f.set({order:e.target.value})}>
        <option value="">默认顺序</option><option value="time">真题优先</option><option value="topic">按考点</option>
      </select>
    </div>
    {(s.source==='old'||p.reserved.length>0||s.from&&s.until&&Number(s.from)>Number(s.until))&&<div className="meta filter-notice">
      {s.source==='old'&&<span className="amber">1987–1996 年为早年选题，另含旧纲和题设存疑的题目。存疑题需对照校注自行评分。</span>}
      {s.source==='old'&&t!==2&&<label className="check-line"><input type="checkbox" checked={s.editions} onChange={e=>f.set({editions:e.target.checked?'all':''})}/>按卷别列出重复题</label>}
      {s.from&&s.until&&Number(s.from)>Number(s.until)&&<span className="red">起始年份晚于截止年份。</span>}
      {p.reserved.length>0&&<Link to="/papers">已排除 {p.reserved.length} 个保留年份 <ChevronRight/></Link>}
    </div>}
  </div>
}
export function LocalMissing({books=false}:{books?:boolean}){
  const {loading,reload}=useRoom()
  if(website)return loading?<Loading/>:<div className="surface"><Empty title={books?'需要整本教材':withExams?'未能读取真题文件':'通用版收录原创练习'} icon={<BookOpen/>}>
    <p>{books?'可在教材书架选择设备上的书架文件，也能回到知识库按考点查阅。':withExams?'请检查网络，或确认网站的题库文件已与程序一起更新。':'历年题面收录在个人学习版中。本站可按考点选题，练习和打印原创题。'}</p>
    <div className="actions">{books&&<Link to="/books" className="btn">教材书架</Link>}{!books&&withExams&&<button className="btn" onClick={reload}>重新加载</button>}<Link className="btn" to="/study">知识库</Link><Link className="btn" to="/practice?source=original">原创练习<ArrowRight/></Link></div>
  </Empty></div>
  return loading?<Loading/>:<div className="surface"><Empty title={books?'本机教材尚未加载':'本机历年真题尚未加载'} icon={<BookOpen/>}>
    <p>请检查资料服务。没有原卷时也能练原创题、组卷和查看解析。</p>
    <div className="actions"><button className="btn" onClick={reload}>重新加载</button><Link to="/sources" className="btn">资料说明</Link><Link className="btn" to="/practice?source=original">原创练习<ArrowRight/></Link></div>
  </Empty></div>
}
export function CountInput({n,set,max=100,label='练习题数'}:{n:number,set:(n:number)=>void,max?:number,label?:string}){
  return <input className="count-input" aria-label={label} type="number" min={1} max={max} inputMode="numeric" value={n||''} onChange={e=>set(Math.max(0,Math.min(max,Math.floor(Number(e.target.value)))))} onBlur={()=>{if(n<1)set(1)}}/>
}
export function Reserve({year,compact=false}:{year:number,compact?:boolean}){
  const {p,profile,t}=useRoom()
  const [dialog,open]=useState(false)
  const locked=p.reserved.includes(year)
  const label=locked?'解除保留':'保留本卷'
  const title=year+' '+names[t]+' · '+label
  const handle=()=>{void profile(d=>{
    const years=new Set(d.reserved)
    if(locked)years.delete(year);else years.add(year)
    d.reserved=[...years].sort((a,b)=>b-a)
  });open(false)}
  return <>
    <button type="button" aria-label={title} title={title} className={cx(compact?'icon':'btn',locked&&'marked')} onClick={()=>open(true)}>{locked?<LockKeyhole/>:<LockKeyholeOpen/>}{!compact&&label}</button>
    {dialog&&<Ask title={title} close={()=>open(false)} confirm={label} yes={handle}>
      {locked?'解除后，本年试题会重新进入搜索、关联题和组卷范围。':
        <><p>保留后，本年题目和其他卷种已识别的同题将从搜索、练习、关联题、组卷和复盘中隐藏。已选题、笔记与作答保留，解锁后可继续。</p><p>进行中的计时卷不会暂停，其他卷种已开始的考试仍能继续。教材原页和你自己写在其他条目中的笔记仍可能出现相关题目。</p></>}
    </Ask>}
  </>
}
export function Locked({year}:{year:number}){
  return <div className="surface"><Empty title={year+' 年真题已保留'} icon={<LockKeyhole/>}>
    <p>这套卷的题面和解析暂时隐藏，解除保留后可以继续。</p>
    <div className="actions"><Reserve year={year}/><Link className="btn" to="/papers">全部年份</Link></div>
  </Empty></div>
}
