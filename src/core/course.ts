import type {Data} from './library'
import {keyOf,type Profile,type History} from './history'
import type {Chapter,Topic} from './model'
import type {RoomDB} from './store'
import {asEntry,makeRun,type Run} from './run'
import {limitsOf,checkHolds} from './protection'

// These are teaching decisions, not recommendations. Keep the reference index
// in syllabus order, returning to an application only once the tools exist.
const placements=[
  ['hospital','cauchy','先学导数和柯西中值定理，再回到极限，看两个函数的变化率怎样决定比值。'],
  ['taylor-limit','taylor-bound','刚学完余项估计，回到极限判断相减后需要保留到哪一阶。'],
  ['exact-ode','total','现在能认出一个全微分了。回到微分方程，试着从两个偏导数还原原函数。'],
  ['field','oriented','先认识散度和旋度，再用高斯公式、斯托克斯公式处理边界。'],
  ['det-product','mat-multiply','先明确乘法顺序和维度，再回到行列式，判断哪些乘积可以拆开。'],
  ['adjoint','rank','有了秩的概念，就能判断伴随矩阵的各阶子式能否同时为零。'],
  ['bivariate-normal','correlation','现在可以区分零相关和独立了。回到二维分布，看正态条件能多告诉我们什么。'],
  ['quantile','student-t','先弄清左右尾概率与分位数的记号，再使用 F 分布表。']
] as const
const notes=new Map<string,string>(placements.map(([what,,why])=>[what,why]))
export const courseReason=(id:string)=>notes.get(id)
export type Unit={chapter:Chapter,topics:Topic[],offset:number,position:number}
export function courseOrder(data:Pick<Data,'chapters'|'topics'>){
  const units:Unit[]=data.chapters.map((chapter,position)=>({
    chapter,topics:data.topics.filter(v=>v.chapter===chapter.id),offset:0,position
  }))
  for(const [item,after] of placements){
    const src=units.find(u=>u.topics.some(v=>v.id===item))
    if(!src)continue
    const dest=units.find(u=>u.topics.some(v=>v.id===after))
    if(!dest)throw Error('复习顺序缺少先修考点 '+after)
    const [topic]=src.topics.splice(src.topics.findIndex(v=>v.id===item),1)
    dest.topics.splice(dest.topics.findIndex(v=>v.id===after)+1,0,topic)
  }
  const topics:Topic[]=[]
  for(const unit of units){
    unit.offset=topics.length
    topics.push(...unit.topics)
  }
  return {topics,units,unitOf:(id:string)=>units.find(u=>u.topics.some(v=>v.id===id))!}
}
export const courseLink=(id:string)=>'/topic/'+id+'?course=1'
export const catalogLink=(chapter:string)=>'/course?unit='+chapter

export function courseProgress(data:Data,h:History,p:Profile){
  const track=p.track
  const ordered=courseOrder(data)
  const {topics,unitOf}=ordered
  const read=(id:string)=>!!h.marks.get(keyOf(track,'topic',id))?.read
  const remaining=topics.filter(tp=>!read(tp.id))
  const total=topics.length,count=total-remaining.length
  const cursor=p.course&&!p.course.end?data.topicsMap.get(p.course.at):undefined
  const current=cursor??remaining[0]??topics[0]
  const unit=unitOf(current.id),pos=topics.indexOf(current)
  const finished=remaining.length===0
  const action=finished&&!cursor?'再读一遍':p.course?.end?'补读未读章节':cursor||count?'继续复习':'从第一节开始'
  return {...ordered,current,count,total,pos,read,unit,finished,remaining,action}
}

export async function setCoursePosition(db:RoomDB,data:Data,at:string,finish=false,fromPractice=false){
  if(!data.topicsMap.has(at))throw Error('该节不在当前卷种范围内')
  const {topics}=courseOrder(data)
  const index=topics.findIndex(tp=>tp.id===at)
  const next=topics[index+1]
  await db.transaction('rw',db.profiles,db.notes,async()=>{
    if(fromPractice){
      const pos=(await db.profiles.get(data.track))?.course
      if(pos?.at!==at||pos.end)throw Error('复习书签已改变。请从复习目录继续，已保留原进度。')
    }
    if(finish)await db.setNote(data.track,'topic',at,n=>{n.read=true;n.seen=Date.now()})
    await db.setProfile(data.track,p=>{
      p.course=finish?next?{at:next.id}:{at,end:true}:{at}
    })
  })
  return finish?next?courseLink(next.id):'/course?report=1':courseLink(at)
}

type LessonRun=NonNullable<Run['lesson']>
export const atLesson=(p:Profile,l:LessonRun)=>l.guided&&p.course?.at===l.topic&&!p.course.end
export const lessonReturn=(p:Profile,l:LessonRun,where:'example'|'tasks'='tasks')=>
  '/topic/'+l.topic+'?section='+where+(atLesson(p,l)?'&course=1':'')
export const unfinishedLesson=(runs:Run[],topic:string,guided:boolean)=>runs.find(r=>
  r.lesson?.topic===topic&&r.lesson.guided===guided&&r.state!=='done')

export async function startLessonPractice(db:RoomDB,data:Data,topic:string,guided:boolean){
  const target=data.topicsMap.get(topic)
  if(!target)throw Error('当前考试范围中没有这一节。')
  const track=data.track
  return db.transaction('rw',db.runs,db.profiles,async()=>{
    const held=limitsOf(await db.restrictionKey())
    const existing=unfinishedLesson(await db.runs.where('track').equals(track).toArray(),topic,guided)
    if(existing){
      checkHolds(existing.items,held)
      return existing.id
    }
    const entries=data.original.filter(q=>q.topic===topic&&!q.focus&&!data.holds.has(q.id)).map(asEntry)
    checkHolds(entries,held)
    const r=makeRun(track,'practice',target.title+' · 随堂练习',entries)
    r.lesson={topic,guided}
    await db.runs.add(r)
    return r.id
  })
}
