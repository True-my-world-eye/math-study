import {z} from 'zod'
import katex from 'katex'
import {topicIndex} from './library'
import type {Note} from './history'
import {keyOf} from './history'
import type {Track,Question,Kind,Scope} from './model'
import {newId} from './edition'
import {numberValue} from './numeric'
import {checkHolds,limitsOf} from './protection'
import type {RoomDB} from './store'

// User-authored rows live in the same local record as their annotations. A
// revision receives a new opaque ID so old scores keep their original meaning.
export const personalId=(t:Track,id:string)=>id.startsWith('u'+t+'-')&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id.slice(3))
function mathValid(s:string){
  if(/[\u0000-\u0009\u000b-\u001f\u007f]/.test(s))return false
  const parts=s.split('$')
  if(parts.length%2===0||parts.length>101)return false
  try{
    return parts.every((part,i)=>{
      if(i%2===0)return !part.includes('\\')
      if(!part.trim()||part.length>800||/\\(?:url|href|includegraphics|html\w+|gdef|def|let|futurelet|global|newcommand|renewcommand|providecommand|require|rule|raisebox|kern|hspace)\b/.test(part))return false
      katex.renderToString(part,{throwOnError:true,trust:false,strict:'error',maxSize:12,maxExpand:250})
      return true
    })
  }catch{return false}
}
const rich=(max:number)=>z.string().trim().min(1,'请补齐内容').max(max,'文字超出可保存长度')
  .refine(mathValid,'请核对公式，使用一对 $ 包住每个公式')
export const authoredSchema=z.object({
  topic:z.string().min(1).max(95),source:z.string().trim().max(80).regex(/^[^\r\n]*$/),
  kind:z.enum(['choice','fill','written']),points:z.int().min(1).max(150),
  prompt:rich(2400),options:z.array(rich(360)).length(4).optional(),
  answer:z.string().trim().max(150).optional(),steps:z.array(rich(1200)).min(1).max(12)
}).strict().refine(v=>v.kind==='choice'?
  !!v.options&&new Set(v.options).size===4&&!!v.answer&&/^[A-D]$/.test(v.answer):
  !v.options&&(v.kind==='written'?v.answer===undefined:v.answer===undefined||numberValue(v.answer)!==undefined),
  '单选须有四个不同选项和一个答案，自动核对的填空须为单个数值')
export type Authored=z.infer<typeof authoredSchema>
export type Personal={entry:Authored,created:number,archived?:true}
export const personalSchema=z.object({entry:authoredSchema,created:z.int().nonnegative().max(8640000000000000),archived:z.literal(true).optional()}).strict()
export function toQuestion(n:Pick<Note,'track'|'id'|'personal'>):Question{
  const {entry,created,archived}=n.personal!
  const {source,...fields}=entry
  return {...fields,id:n.id,chapter:topicIndex.get(entry.topic)!.chapter,scope:String(n.track) as Scope,
    personal:{source,created,archived}}
}
export const questionsOf=(notes:Pick<Note,'track'|'id'|'personal'>[])=>notes.filter(n=>n.personal)
  .map(toQuestion).sort((a,b)=>b.personal!.created-a.personal!.created)
export const matchesTrack=(row:Pick<Authored,'topic'>,t:Track)=>topicIndex.get(row.topic)?.scope.includes(String(t))===true
export function sameQuestion(a:Personal,b:Personal){
  return a.created===b.created&&JSON.stringify(a.entry)===JSON.stringify(b.entry)
}

export type Writing={
  topic:string,source:string,kind:Exclude<Kind,'judge'>,points:string,
  prompt:string,options:string[],key:string,number:string,solution:string
}
export function newWriting(topic:string,entry?:Authored):Writing{
  return {topic:entry?.topic??topic,source:entry?.source??'',kind:entry?.kind??'choice',points:String(entry?.points??5),
    prompt:entry?.prompt??'',options:entry?.options??['','','',''],key:entry?.kind==='choice'?entry.answer??'':'',
    number:entry?.kind==='fill'?entry.answer??'':'',solution:entry?.steps.join('\n')??''}
}
export function prepareWriting(v:Writing,t:Track):{entry:Authored,error?:never}|{error:string,entry?:never}{
  if(!matchesTrack(v,t))return {error:'请选择当前卷种的考点。'}
  if(!v.prompt.trim())return {error:'请写下题目。'}
  if(!Number.isInteger(+v.points)||+v.points<1||+v.points>150)return {error:'每题分值为 1 至 150 之间的整数。'}
  if(v.kind==='choice'){
    if(v.options.some(s=>!s.trim()))return {error:'请写全四个选项。'}
    if(new Set(v.options.map(s=>s.trim())).size<4)return {error:'四个选项不能重复。'}
    if(!v.key)return {error:'请指定一个正确选项。'}
  }
  if(v.kind==='fill'&&v.number.trim()&&numberValue(v.number.trim())===undefined)return {error:'自动核对只接受单个数值，可写 1/2 或 sqrt(2)。若需自评，清空数值并在解析中写明答案。'}
  const steps=v.solution.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(!steps.length||steps.length>12)return {error:'请写 1 到 12 行解析，每行作为一步。'}
  const checked=authoredSchema.safeParse({topic:v.topic,source:v.source,kind:v.kind,points:+v.points,prompt:v.prompt,steps,
    ...(v.kind==='choice'?{answer:v.key,options:v.options}:v.kind==='fill'&&v.number.trim()?{answer:v.number}:{})})
  if(checked.success)return {entry:checked.data}
  const issue=checked.error.issues[0]
  const where=issue.path[0]==='options'?'选项 '+String.fromCharCode(65+Number(issue.path[1])):issue.path[0]==='steps'?'解析第 '+(1+Number(issue.path[1]))+' 行':issue.path[0]==='prompt'?'题干':'输入内容'
  return {error:where+'有误。'+issue.message+'。'}
}
export async function keepQuestion(db:RoomDB,t:Track,raw:Authored,previous?:string){
  const entry=authoredSchema.parse(raw)
  if(!matchesTrack(entry,t))throw Error('这道题的考点不在当前卷种范围内。')
  return db.transaction('rw',db.notes,db.profiles,db.runs,async()=>{
    const stamp=Date.now()
    if(previous){
      const key=keyOf(t,'question',previous),old=await db.notes.get(key)
      if(!old?.personal||old.personal.archived)throw Error('原题已变更，请返回我的题目重新打开。')
      checkHolds([{qid:previous}],limitsOf(await db.restrictionKey()))
      if(JSON.stringify(old.personal.entry)===JSON.stringify(entry))return previous
      old.personal.archived=true
      old.updated=stamp
      await db.notes.put(old)
    }
    const id='u'+t+'-'+newId()
    await db.notes.add({key:keyOf(t,'question',id),track:t,id,kind:'question',updated:stamp,personal:{entry,created:stamp}})
    return id
  })
}
export async function archiveQuestion(db:RoomDB,t:Track,id:string,archive:boolean){
  await db.transaction('rw',db.notes,db.profiles,db.runs,async()=>{
    checkHolds([{qid:id}],limitsOf(await db.restrictionKey()))
    const row=await db.notes.get(keyOf(t,'question',id))
    if(!row?.personal)throw Error('未找到原题。')
    if(archive)row.personal.archived=true
    else delete row.personal.archived
    row.updated=Date.now()
    await db.notes.put(row)
  })
}

const collection=z.object({
  format:z.literal('math-questions-1'),track:z.union([z.literal(1),z.literal(2),z.literal(3)]),
  entries:z.array(z.object({id:z.string().max(60),personal:personalSchema}).strict()).min(1).max(50000)
}).strict()
export type QuestionFile=z.infer<typeof collection>
export function questionFile(t:Track,raw:unknown){
  const result=collection.safeParse(raw)
  if(!result.success)throw Error('请使用从“我的题目”导出的题目文件。完整学习记录请到设置中导入。')
  const file=result.data
  if(file.track!==t)throw Error('请先切换到数学'+['','一','二','三'][file.track]+'再导入。')
  if(new Set(file.entries.map(v=>v.id)).size!==file.entries.length||
    file.entries.some(v=>!personalId(t,v.id)||!matchesTrack(v.personal.entry,t)))
    throw Error('自录题中含有重复编号或其他卷种的考点。')
  return file
}
export async function exportQuestions(db:RoomDB,t:Track){
  return db.transaction('r',db.notes,db.runs,db.profiles,async()=>{
    const list=(await db.notes.where('track').equals(t).toArray()).filter(v=>!!v.personal)
    checkHolds(list.map(row=>({qid:row.id})),limitsOf(await db.restrictionKey()))
    return questionFile(t,{format:'math-questions-1',track:t,entries:list.map(({id,personal})=>({id,personal}))})
  })
}
export async function mergeQuestions(db:RoomDB,t:Track,raw:unknown){
  const rows=questionFile(t,raw).entries
  return db.transaction('rw',db.notes,async()=>{
    const existing=await db.notes.bulkGet(rows.map(({id})=>keyOf(t,'question',id)))
    const fresh:Note[]=[]
    rows.forEach(({id,personal},i)=>{
      const before=existing[i]
      if(before){
        if(!before.personal||!sameQuestion(before.personal,personal))throw Error('文件与已有同编号题目内容冲突，未导入任何题目。')
      }else fresh.push({id,key:keyOf(t,'question',id),track:t,kind:'question',personal,updated:0})
    })
    if(fresh.length)await db.notes.bulkAdd(fresh)
    return {added:fresh.length,skipped:existing.length-fresh.length}
  })
}
