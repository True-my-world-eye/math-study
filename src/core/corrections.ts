import cards from '../../.generated/corrections.json'
import type {Correction,Trail} from './correction-model'
import {addDecision,firstHint,firstReveal,decisionProgress as repairProgress,sameTrail} from './decision'
export {addDecision,firstHint,firstReveal,repairProgress}
import {checkRows} from './checks'
import {keyOf,localDay,type History} from './history'
import {indexById,topicIndex,type Data} from './library'
import type {Track} from './model'
import type {RoomDB} from './store'

export const correctionIndex=indexById<Correction>(cards)
export const correctionVerdict=(c:Correction,line:number)=>line===firstHint?'先看提示':line===firstReveal?'先看修正':line===c.at?'独立找对':'选错行'
export function submitCorrection(db:RoomDB,t:Track,c:Correction,day:string,line:number,previous?:string){
  if(correctionIndex.get(c.id)?.stamp!==c.stamp||!topicIndex.get(c.id)?.scope.includes(String(t)))throw Error('请检查卷种和题目版本')
  return db.setNote(t,'repair',c.id,n=>{
    if(n.trail?.stamp!==c.stamp&&n.trail?.stamp!==previous)throw Error('另一页已更改记录，请刷新后重试')
    n.trail=addDecision(n.trail,c.stamp,day,line)
  })
}
export function forgetCorrection(db:RoomDB,t:Track,id:string,expected:Trail){
  return db.transaction('rw',db.notes,async()=>{
    const key=keyOf(t,'repair',id),n=await db.notes.get(key)
    if(!n)return
    if(!sameTrail(n.trail,expected))throw Error('首答已变动，请核对后再清除')
    await db.notes.delete(key)
  })
}
export function correctionRows(data:Data,h:History,now=Date.now()){
  const day=localDay(now)
  return checkRows(data,h,now).flatMap(row=>{
    const c=correctionIndex.get(row.topic.id)
    if(!c)return []
    const trail=h.marks.get(keyOf(data.track,'repair',c.id))?.trail
    const p=repairProgress(c,trail,day)
    const related=row.progress.pending||!!row.errors.length
    const rank=p.due?(p.pending?0:1):!p.latest?(related?2:row.read||row.star||row.seen?3:4):p.today?7:p.pending?5:6
    return [{...row,c,trail,p,rank}]
  })
}
export type CorrectionRow=ReturnType<typeof correctionRows>[number]
export const repairTabs=[['all','全部'],['due','到期复习'],['miss','需回看'],['errors','关联错题'],['new','未练'],['past','已练']] as const
export type RepairTab=typeof repairTabs[number][0]
export function fitsRepair({p,errors}:CorrectionRow,tab:RepairTab){
  return tab==='all'||tab==='due'&&p.due||tab==='miss'&&p.pending||tab==='errors'&&!!errors.length||
    tab==='new'&&!p.latest||tab==='past'&&!!p.latest
}
export const prioritizeRepairs=(rows:CorrectionRow[])=>rows.slice().sort((a,b)=>a.rank-b.rank||
  (a.p.next??'').localeCompare(b.p.next??'')||b.errors.length-a.errors.length)
