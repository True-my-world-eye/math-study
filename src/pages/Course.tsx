import {useMemo,useState,useEffect} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {ArrowRight,BookCheck,BookOpen,BookmarkCheck,Check,ChevronDown,ChevronRight,GraduationCap,ListFilter,PenLine} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {cx,Loading} from '../ui/Kit'
import {names,subjectName} from '../core/model'
import {answered} from '../core/run'
import {courseProgress,courseLink,courseReason} from '../core/course'

const nn=(v:number)=>String(v).padStart(2,'0')
export default function Course(){
  const {t,h,p,data,loaded}=useRoom()
  const plan=useMemo(()=>courseProgress(data,h,p),[data,h,p])
  const [params]=useSearchParams()
  const drills=useMemo(()=>{
    const rows=new Map<string,{total:number,seen:number,wrong:number}>()
    for(const q of data.original){
      if(q.focus||data.holds.has(q.id))continue
      const row=rows.get(q.topic)??{total:0,seen:0,wrong:0}
      const history=h.reviews.get(q.id)
      row.total++
      if(history?.history.some(r=>answered(r.i)))row.seen++
      if(history?.active)row.wrong++
      rows.set(q.topic,row)
    }
    return rows
  },[data,h])
  const report=params.has('report')
  const wanted=params.get('unit')
  const [folded,set]=useState<Record<string,boolean>>({})
  const [missing,filter]=useState(false)
  const {units,unit,current,total,pos,count,finished,action,read}=plan
  const active=units.some(u=>u.chapter.id===wanted)?wanted:unit.chapter.id
  useEffect(()=>{
    if(!wanted||!loaded)return
    const frame=requestAnimationFrame(()=>document.getElementById('unit-'+active)?.scrollIntoView({block:'start'}))
    return ()=>cancelAnimationFrame(frame)
  },[wanted,loaded,active])
  if(!loaded)return <Loading/>
  const unitStart=(series:typeof units[number][])=>series[0]?.chapter.id
  return <div className="course-page">
    <header className="course-intro">
      <div><div className="eyebrow">{names[t]}　/　{units.length} 个单元　·　{total} 节</div>
        <h1>全程复习</h1>
        <p>按知识依赖从头读到尾。每节可做随堂题，标为已读才计入进度。从知识库查阅其他内容不会移动书签。</p>
      </div>
      <div className="actions"><Link className="btn" to="/study/basics"><GraduationCap/>先补基础</Link>
        <Link className="btn" to="/study"><BookOpen/>按考点查阅</Link></div>
    </header>
    {(report||finished)&&<div className="course-report" role="status"><BookCheck/>
      <div><h2>{finished?'全卷 '+total+' 节已读完':'已到最后一节，还有 '+(total-count)+' 节未读'}</h2>
      <p>{finished?'接下来可以按科目自测，或找一套保留卷检验掌握情况。':'可从第一处未读继续，也可以展开目录单独补读。'}</p></div>
      <Link className="btn" to={finished?'/papers':courseLink(plan.remaining[0].id)}>{finished?'历年真题':'补读第一处'}<ArrowRight/></Link>
    </div>}
    <div className="course-layout">
      <aside>
        <div className="surface course-bookmark">
          <div className="between"><h2><BookmarkCheck/>复习书签</h2><span>{count} / {total} 已读</span></div>
          <div className="read-bar"><span style={{width:count/total*100+'%'}}/></div>
          <div className="course-now">
            <small>{subjectName(unit.chapter.subject,t)} · 第 {pos+1} 节</small>
            <h3>{current.title}</h3>
            <Link className="btn primary" to={courseLink(current.id)}>{action}<ArrowRight/></Link>
            {count>0&&<Link className="btn" to="/custom?studied=1"><PenLine/>只练已读考点</Link>}
            {(pos>0||(!finished&&count>0))&&<Link className="text-link" to={courseLink(plan.topics[0].id)}>从第一节重读</Link>}
          </div>
          <nav aria-label="定位复习科目">{data.subjects.map(s=>{
            const list=units.filter(u=>u.chapter.subject===s)
            const seq=list.flatMap(u=>u.topics)
            const left=seq.filter(tp=>!read(tp.id)).length
            return <button key={s} type="button" onClick={()=>{
              const id=unitStart(list.filter(u=>!missing||u.topics.some(v=>!read(v.id))))
              document.getElementById('unit-'+id)?.scrollIntoView({block:'start'})
            }} disabled={missing&&!left}>
              <span>{subjectName(s,t)}</span><small>{seq.length-left} / {seq.length}</small><ChevronRight/>
            </button>
          })}</nav>
        </div>
        <details className="course-why"><summary>为什么和知识库顺序略有不同？</summary>
          <p>知识库按章节归类。顺序复习会把少数需要后续知识的应用放到工具学完之后。例如第一章的洛必达法则，会安排在柯西中值定理之后。每个考点只安排一次。</p>
        </details>
      </aside>
      <section className="course-catalog">
        <div className="between wrap"><h2>课程目录</h2>
          <div className="actions">
            <button className="text-link" aria-pressed={missing} disabled={finished} onClick={()=>filter(!missing)}><ListFilter/>{missing?'显示全部':'只看未读'}</button>
            <button className="text-link" onClick={()=>set(Object.fromEntries(units.map(u=>[u.chapter.id,false])))}>全部展开</button>
            <button className="text-link" onClick={()=>set(Object.fromEntries(units.map(u=>[u.chapter.id,true])))}>收起</button>
          </div>
        </div>
        {units.map(u=>{
          const {chapter:c,topics,offset,position:i}=u
          const done=topics.filter(v=>read(v.id)).length
          if(missing&&!finished&&done===topics.length)return null
          const open=!(folded[c.id]??(active!==c.id&&!missing))
          return <article className={cx('course-unit surface',open&&'open')} id={'unit-'+c.id} key={c.id}>
            <button className="unit-heading" onClick={()=>set({...folded,[c.id]:open})} aria-expanded={open} aria-controls={'unit-body-'+c.id}>
              <span className="unit-index">{nn(i+1)}</span>
              <span><small>{subjectName(c.subject,t)}　·　第 {offset+1}–{offset+topics.length} 节</small><strong>{c.title}</strong></span>
              <span className={cx(done===topics.length&&'mint')}>{done===topics.length?<Check/>:done+' / '+topics.length}</span><ChevronDown/>
            </button>
            <div id={'unit-body-'+c.id} hidden={!open}>
              {open&&<>
                <div className="unit-goal">{c.goal} <Link to={'/chapter/'+c.id}>本章导读<ArrowRight/></Link></div>
                {topics.map((v,j)=>{
                  const old=read(v.id),now=v===current,work=drills.get(v.id)
                  if(old&&missing&&!finished)return null
                  return <Link className={cx('unit-row',now&&'current')} to={courseLink(v.id)} key={v.id} aria-current={now?'step':undefined}>
                    <span>{nn(offset+j+1)}</span><div>{v.title}{courseReason(v.id)&&<small>{courseReason(v.id)}</small>}
                      {work&&(work.seen>0||work.wrong>0)&&<small className="unit-drills">随堂题已作答 {work.seen} / {work.total}{work.wrong>0&&<span className="amber">　错题本 {work.wrong} 题</span>}</small>}
                    </div>
                    {old?<Check aria-label="已读"/>:now?<BookmarkCheck aria-label="复习书签"/>:<ChevronRight/>}
                  </Link>
                })}
                <div className="unit-foot"><Link to={courseLink(topics[0].id)}><BookOpen/>从本单元开始</Link>
                  <Link to={'/custom?unit='+c.id}><PenLine/>按本单元选题</Link></div>
              </>}
            </div>
          </article>
        })}
      </section>
    </div>
  </div>
}
