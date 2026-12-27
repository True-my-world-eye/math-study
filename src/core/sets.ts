import type {Track,Question} from './model'
import type {Entry} from './run'
import type {RoomDB} from './store'
import {makeRun,complete} from './run'
import type {History,Profile} from './history'
import {newId} from './edition'
import {parseCode,paperCode,verifyPaper} from './exchange'
import {checkHolds,limitsOf} from './protection'

export type QuestionSet={id:string,track:Track,title:string,created:number,updated:number,code:string}
const conflicts='题单已在其他页面更改，请刷新后再试。'
const normalize=(s:string)=>{
  const name=s.trim()
  if(!name||name.length>80)throw Error('题单名称需为 1 至 80 个字')
  return name
}
export const ordered=(items:Entry[])=>items.map(({qid,points})=>({qid,points}))
export async function makeSet(db:RoomDB,track:Track,title:string,items:Entry[],minutes:number,byId:Map<string,Question>,replace?:QuestionSet){
  // Keep only the blank paper code. Even a graded run cannot add a response,
  // flag, rubric, personal question text or handwriting to a saved set.
  const name=normalize(title),now=Date.now()
  const run=makeRun(track,'custom',name,ordered(items),minutes)
  const code=paperCode(run,byId)
  const parsed=parseCode(code)
  const set={id:newId(),track,title:name,created:now,updated:now,code}
  return db.transaction('rw',db.sets,db.profiles,db.runs,async()=>{
    const limits=limitsOf(await db.restrictionKey())
    checkHolds(parsed.items,limits)
    verifyPaper(parsed,byId,(await db.profiles.get(track))?.reserved??[])
    if(replace){
      const old=await db.sets.get(replace.id)
      if(!old||old.track!==track||old.updated!==replace.updated||old.code!==replace.code)throw Error(conflicts)
      const update={...old,title:name,code,updated:Math.max(old.updated+1,now)}
      await db.sets.put(update)
      return update
    }
    await db.sets.add(set)
    return set
  })
}
export function changeSet(db:RoomDB,ref:QuestionSet,title?:string){
  return db.transaction('rw',db.sets,async()=>{
    const old=await db.sets.get(ref.id)
    if(!old||old.updated!==ref.updated||old.track!==ref.track||old.code!==ref.code)throw Error(conflicts)
    if(title===undefined)return db.sets.delete(ref.id)
    await db.sets.put({...old,title:normalize(title),updated:Math.max(Date.now(),old.updated+1)})
  })
}
export function inspectSet(ref:QuestionSet,byId:Map<string,Question>,reserved:number[],holds:Map<string,unknown>){
  const parsed=parseCode(ref.code)
  try{
    if(parsed.track!==ref.track||!parsed.stamp||parsed.mode!=='custom')throw Error('题单标识有误，请核对备份。')
    if(parsed.items.some(i=>holds.has(i.qid)))throw Error('含保留年份或正在考试的题。完成考试或解除保留后可继续。')
    verifyPaper(parsed,byId,reserved)
    return {parsed,warning:''}
  }catch(e){return {parsed,warning:(e as Error).message}}
}
export function additionPlan(row:QuestionSet,extra:Entry[],byId:Map<string,Question>,reserved:number[],holds:Map<string,unknown>){
  const {parsed,warning}=inspectSet(row,byId,reserved,holds)
  const existing=new Set(parsed.items.map(e=>e.qid))
  const add:Entry[]=[]
  for(const {qid,points} of extra)if(!existing.has(qid)){
    existing.add(qid)
    add.push({qid,points})
  }
  const items=[...parsed.items,...add]
  return {
    items,minutes:parsed.minutes,initial:parsed.items.length,added:add.length,skipped:extra.length-add.length,
    warning:warning||(!add.length?'这些题已在题单里，无需重复添加。':
      items.length>100?'合并后超过 100 题，请减少题数或另建一份题单。':'')
  }
}
export async function appendToSet(db:RoomDB,track:Track,row:QuestionSet,extra:Entry[],byId:Map<string,Question>){
  if(row.track!==track)throw Error('请切换到题单对应的卷种。')
  // Validate the original content stamp before deriving a fresh one. The write
  // also verifies the full merged list, current restrictions and row revision.
  const plan=additionPlan(row,extra,byId,[],new Map())
  if(plan.warning)throw Error(plan.warning)
  return makeSet(db,track,row.title,plan.items,plan.minutes,byId,row)
}
export const trayStamp=(p:Profile)=>JSON.stringify([p.tray,p.draft])
export function copyToDraft(db:RoomDB,ref:QuestionSet,byId:Map<string,Question>,expected:string){
  return db.transaction('rw',db.profiles,db.sets,db.runs,async()=>{
    const old=await db.sets.get(ref.id)
    if(!old||old.updated!==ref.updated||old.code!==ref.code||old.track!==ref.track)throw Error(conflicts)
    const parsed=parseCode(ref.code)
    checkHolds(parsed.items,limitsOf(await db.restrictionKey()))
    return db.setProfile(ref.track,p=>{
      if(trayStamp(p)!==expected)throw Error('组卷草稿刚刚发生变化。请重新核对后再载入。')
      verifyPaper(parsed,byId,p.reserved)
      p.tray=parsed.items.map(i=>i.qid)
      p.draft={title:old.title,minutes:parsed.minutes,weights:Object.fromEntries(parsed.items.map(i=>[i.qid,i.points]))}
    })
  })
}
export function setProgress(items:Entry[],h:History){
  const fresh:Entry[]=[],missed:Entry[]=[],marked:Entry[]=[]
  for(const item of items){
    const review=h.reviews.get(item.qid)
    if(!review){fresh.push(item);continue}
    if(!complete(review.latest.i))missed.push(item)
    if(review.latest.i.flag)marked.push(item)
  }
  return {fresh,missed,marked,solved:items.length-fresh.length-missed.length}
}
