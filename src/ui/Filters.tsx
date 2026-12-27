import {useFilterParams} from './useFilterParams'
import {useRoom} from './Room'
import {subjectName,type Subject} from '../core/model'
import {chapterById} from '../core/chapters'
import {cx} from './Kit'
export function useSubjectFilter(){
  const {data}=useRoom()
  const [params,setParams]=useFilterParams()
  const topic=data.topicsMap.get(params.get('topic')??'')?.id??''
  const chapter=data.topicsMap.get(topic)?.chapter??data.chapters.find(c=>c.id===params.get('chapter'))?.id??''
  const subject:Subject|''=chapterById.get(chapter)?.subject??data.subjects.find(s=>s===params.get('subject'))??''
  const chapters=data.chapters.filter(c=>!subject||subject===c.subject)
  const topics=data.topics.filter(tp=>chapter?tp.chapter===chapter:tp.chapter.startsWith(subject))
  function set(values:Record<string,string>){
    const next=new URLSearchParams(params)
    for(const [key,v] of Object.entries(values))if(!v)next.delete(key);else next.set(key,v)
    setParams(next,{replace:true})
  }
  const setSubject=(subject:string)=>set({subject,chapter:'',topic:''})
  const setChapter=(v:string)=>set({chapter:v,topic:'',subject:v?chapterById.get(v)!.subject:subject})
  const setTopic=(v:string)=>set({topic:v,chapter,subject})
  return {params,set,subject:subject as Subject|'',chapters,chapter,topics,topic,setSubject,setChapter,setTopic}
}
export type Filters=ReturnType<typeof useSubjectFilter>
export function Subjects({f}:{f:Filters}){
  const {data,t}=useRoom()
  return <div className="subject-tabs" role="group" aria-label="按科目筛选">
    <button className={cx(!f.subject&&'selected')} aria-pressed={!f.subject} onClick={()=>f.setSubject('')}>全部</button>
    {data.subjects.map(s=><button className={cx(f.subject===s&&'selected')} key={s} aria-label={subjectName(s,t)} aria-pressed={f.subject===s} onClick={()=>f.setSubject(s)}>{s==='p'?<><span className="subject-long">{subjectName(s,t)}</span><span className="subject-short">概率统计</span></>:subjectName(s,t)}</button>)}
  </div>
}
export function ChapterSelect({f,all='全部章节'}:{f:Filters,all?:string}){
  return <select aria-label="章节" value={f.chapter} onChange={e=>f.setChapter(e.target.value)}><option value="">{all}</option>{f.chapters.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
}
export function TopicSelect({f}:{f:Filters}){
  return <select aria-label="考点" value={f.topic} onChange={e=>f.setTopic(e.target.value)}><option value="">全部考点</option>{f.topics.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
}
export function Pager({page,total,size,onPage,noun='条'}:{page:number,total:number,size:number,onPage:(n:number)=>void,noun?:string}){
  const max=Math.ceil(total/size)
  if(max<=1)return null
  return <div className="pager">
    <span className="muted">共 {total} {noun}</span><span className="push"/>
    <button className="btn small" disabled={page<2} onClick={()=>onPage(page-1)}>上一页</button>
    <select aria-label="跳转页码" value={page} onChange={e=>onPage(+e.target.value)}>{Array.from({length:max},(_,i)=><option key={i} value={i+1}>{i+1} / {max}</option>)}</select>
    <button className="btn small" disabled={page>=max} onClick={()=>onPage(page+1)}>下一页</button>
  </div>
}
