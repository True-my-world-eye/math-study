import {useEffect,useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookCopy,BookOpen,ChartSpline,Layers,LibraryBig,ListChecks,PenLine,ScanLine,SquareStack} from 'lucide-react'
import {useStudyDate} from './study-date'
import {viewToday,todayUrl,reason} from '../core/today'
import {practice} from '../core/practice'
import {methodList} from '../core/library'
import {inTrack} from '../core/model'
import {useRoom} from './Room'
import {useReviewLimits} from './CompareLink'
import {Rich} from './Math'

export function useDaily(){
  const {p,h,data,loading}=useRoom()
  const limits=useReviewLimits()
  const day=useStudyDate()
  const [tick,set]=useState(0)
  useEffect(()=>{
    const sync=()=>set(Date.now())
    const interval=setInterval(sync,60000)
    window.addEventListener('focus',sync)
    return ()=>{clearInterval(interval);window.removeEventListener('focus',sync)}
  },[])
  return useMemo(()=>{
    if(loading||!limits)return
    const now=Date.now()
    return {limits,day,view:viewToday(data,h,p,limits,now)}
  },[p,h,data,loading,limits,tick,day])
}

export function DailySpot(){
  const daily=useDaily()
  const {data,t}=useRoom()
  const {target,saved,run,options,result}=daily?.view??{}
  const waiting=options?.filter(v=>v.row.progress.due).length??0
  const cards=practice(data).cards.length
  const links=[
    {icon:BookOpen,name:'预备课',sub:'从基础补起',to:'/study/basics'},
    {icon:ChartSpline,name:'互动图解',sub:data.topics.length+' 个考点',to:'/study/figures'},
    {icon:ListChecks,name:'概念辨析',sub:waiting?waiting+' 项到期':'每点两问',to:'/study/checks'},
    {icon:ScanLine,name:'找错训练',sub:'逐行诊断',to:'/study/corrections'},
    data.hasPapers?{icon:BookCopy,name:'真题研读',sub:'逐题与对照',to:'/papers/solutions'}:
      {icon:SquareStack,name:'大题专题',sub:methodList.filter(m=>inTrack(m,t)).length+' 组',to:'/methods'},
    cards?{icon:LibraryBig,name:'教材配练',sub:cards.toLocaleString('en-US')+' 题',to:'/books/topics'}:
      {icon:Layers,name:'讲义与打印',sub:'按章选取',to:'/handouts'}
  ]
  const complete=run?.state==='done'
  const label=complete?'本组回顾':run?'回到练习':saved?'继续学习':'进入这一课'
  return <section aria-label="学习入口" className="daily-spot surface">
    <Link className="daily-pick" to={run&&!complete?'/run/'+run.id:todayUrl(target?.row.topic.id)}>
      <div className="daily-stamp" aria-hidden="true"><PenLine/></div>
      <div className="daily-desc">
        <div><span>今日一课 · 可选</span>{target&&<strong>{target.row.topic.title}</strong>}</div>
        <p>{!target?'正在准备讲解与练习…':complete?'小组练习已完成，回顾得分和下一步。':run?'练习进度已保存 · 第 '+(run.cursor+1)+' / '+run.items.length+' 题':
          saved&&result!=='blank'?'已记首答，接着看图解或独立练题。':target.rank<5?reason(target):<Rich s={target.row.reading.title}/>}</p>
      </div>
      <span className="daily-go">{label}<ArrowRight/></span>
    </Link>
    <nav className="daily-links" aria-label="讲解与练习">
      {links.map(({icon:I,name,sub,to})=><Link to={to} key={name}><I/><div>{name}<small>{sub}</small></div></Link>)}
    </nav>
  </section>
}
