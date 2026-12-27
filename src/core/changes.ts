import {newId} from './edition'
import {decisionProgress} from './decision'
import {practiceRows} from './step-cards'
import {keyOf,localDay,type History,type Note,type ChangeLog,type PastChange} from './history'
import {lastDays} from './checks'
import {limitsOf,checkHolds} from './protection'
import type {Question} from './model'
import type {RoomDB} from './store'

export const changesUrl='/papers/solutions?view=changes'
export const changeLink=(id:string)=>'/question/'+id+'?view=change'
export const inReview=-2,readFirst=-1,needWork=0,passed=1
export const changeVerdict=(line:number)=>line===passed?'独立做对':line===needWork?'需要订正':line===readFirst?'先看解法':'待自评'
function compatible(q:Question,saved?:string){
  return !!saved&&(saved===q.teaching?.transferStamp||saved===q.teaching?.transferPrevious)
}
export function changeProgress(q:Question,h:History,day:string){
  const guide=q.teaching
  if(!q.paper||!guide?.transferStamp||!guide.transfer)return
  const n=h.marks.get(keyOf(q.paper.track,'question',q.id)),stamp=guide.transferStamp
  const log=n?.change,old=n?.changeDraft
  const draft=old&&compatible(q,old.stamp)?{...old,stamp}:old
  const current=log&&compatible(q,log.stamp)?{...log,stamp}:log
  const p=decisionProgress({stamp,at:passed},current,day)
  const days=current?.stamp===stamp?current.days:[]
  const today=days.find(v=>v.day===day)
  const active=p.due||today?.line===inReview
  const reviewed=h.reviews.get(q.id)
  const rank=active?Number(!p.pending):today?9:draft?.stamp===stamp?2:
    !p.latest?(reviewed?.active?3:reviewed?4:5):p.pending?6:7
  return {...p,days,today,due:active,next:today?.line===inReview?day:p.next,task:guide.transfer,log,draft,archive:n?.changeArchive,stamp,rank}
}
export type ChangeProgress=NonNullable<ReturnType<typeof changeProgress>>
export const changeRows=(rows:Question[],h:History,day:string,mode:string,ordered:boolean)=>
  practiceRows(rows,h,mode,ordered,q=>changeProgress(q,h,day),p=>
    mode==='draft'?p.draft?.stamp===p.stamp&&!!p.draft.text:mode==='rating'?p.today?.line===inReview:true)

type Event={type:'write',text:string}|{type:'reveal'|'peek'}|{type:'grade',ok:boolean}
type Version={day:string,token?:string,oldStamp?:string}

export function updateChange(db:RoomDB,q:Question,version:Version,event:Event){
  const stamp=q.teaching?.transferStamp,track=q.paper?.track,day=version.day
  if(!stamp||!track||!q.teaching?.transfer||q.id[1]!==String(track))throw Error('请重新载入该题的变式。')
  return db.transaction('rw',db.runs,db.profiles,db.notes,async()=>{
    checkHolds([{qid:q.id}],limitsOf(await db.restrictionKey()))
    if(day!==localDay(Date.now()))throw Error('已经跨日，请重新打开变式。')
    const key=keyOf(track,'question',q.id)
    const n:Note=await db.notes.get(key)??{key,id:q.id,track,kind:'question',updated:0}
    if(n.change?.stamp!==stamp&&n.change?.stamp!==version.oldStamp)throw Error('本题版本有变，请重新打开。')
    const draft=n.changeDraft
    if(draft?.token!==version.token)throw Error('另一页的变式草稿已更新，请核对后再试。')
    const days:ChangeLog['days']=n.change&&compatible(q,n.change.stamp)?n.change.days:[]
    const keep=(previous:PastChange)=>{n.changeArchive=[previous,...(n.changeArchive??[])]}
    const today=days.find(v=>v.day===day)
    if(event.type==='grade'){
      if(!today||today.line!==inReview)throw Error('本题的自评状态已变化，请核对本次记录。')
      today.line=event.ok?passed:needWork
    }else{
      if(today)throw Error('今天已经核对过这道变式，不能改写首次记录。')
      if(draft&&!compatible(q,draft.stamp)&&draft.text.trim())keep(draft)
      if(event.type==='write'){
        if(event.text.length>1200)throw Error('请保留 1200 字以内的思路。')
        n.changeDraft={day,stamp,text:event.text,token:newId()}
      }else{
        if(n.change&&!compatible(q,n.change.stamp))keep(n.change)
        const text=draft&&compatible(q,draft.stamp)?draft.text.trim():''
        const line=event.type==='peek'?readFirst:inReview
        const rows=[{day,line,...text?{text}:{}},...days].sort((a,b)=>b.day.localeCompare(a.day))
        n.change={stamp,days:rows.slice(0,lastDays)}
        delete n.changeDraft
      }
    }
    n.updated=Date.now()
    await db.notes.put(n)
    return n
  })
}

// Restoring a JSON backup can reorder keys, so compare the recorded values.
function sameChange(a:PastChange,b:PastChange){
  if(a.stamp!==b.stamp)return false
  if('days' in a){
    if(!('days' in b))return false
    return a.days.length===b.days.length&&a.days.every((d,i)=>{
      const other=b.days[i]
      return d.day===other.day&&d.line===other.line&&d.text===other.text
    })
  }
  return 'token' in b&&a.day===b.day&&a.text===b.text&&a.token===b.token
}

export async function forgetChange(db:RoomDB,q:Question,expected:ChangeLog|PastChange[]){
  const track=q.paper?.track
  if(!track)throw Error('请核对原卷编号。')
  return db.transaction('rw',db.notes,db.profiles,db.runs,async()=>{
    checkHolds([{qid:q.id}],limitsOf(await db.restrictionKey()))
    const key=keyOf(track,'question',q.id)
    const n=await db.notes.get(key)
    if(!n)return
    const conflict='记录已变动，请核对后再清除。'
    if(Array.isArray(expected)){
      const saved=n.changeArchive
      if(!saved||saved.length!==expected.length||!saved.every((v,i)=>sameChange(v,expected[i])))throw Error(conflict)
      delete n.changeArchive
    }else{
      if(!n.change||!sameChange(n.change,expected))throw Error(conflict)
      delete n.change
    }
    if(Object.keys(n).every(k=>['key','kind','track','id','updated'].includes(k)))await db.notes.delete(key)
    else await db.notes.put({...n,updated:Date.now()})
  })
}
