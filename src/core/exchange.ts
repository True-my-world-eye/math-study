import { z } from 'zod'
import {personalId,personalSchema,sameQuestion,toQuestion,matchesTrack} from './personal'
import {mixSchema,mixPresetSchema,fitsTrack} from './custom'
import {patternSchema,presetSchema,validFor} from './blueprint'
import {validDiagnostic} from './path'
import { keyOf } from './history'
import {foundationTitles} from './foundations'
import {validDay,lastDays} from './checks'
import { names, tracks, type Question, type Track } from './model'
import { modes, reasons, practiceMode, validRubric, fitsRubric, distribute, type Run, type Entry, type Mode } from './run'
import type {RoomDB} from './store'
import { indexById, independent, topicIndex } from './library'
import { inLabs } from '../labs/catalog'
import sizes from '../../.generated/year-sizes.json'
import credits from '../../.generated/annual-credits.json'
import {headOf,padSchema} from './pads'

const annualCredits:Record<string,number[]>=credits
const yearSizes:Record<string,number>=sizes
import {volumes as bPages,bookIds,validWorkbookId,validDrillId} from './volumes'
const labKeys=new Map(tracks.map(n=>[n,new Set(inLabs(n).map(l=>l.id))]))

const time=z.int().nonnegative().max(8640000000000000)
const track=z.union([z.literal(1),z.literal(2),z.literal(3)])
const slug=z.string().min(1).max(95).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const year=z.int().min(1987).max(2027)
const item=z.object({
  qid:slug,points:z.int().min(1).max(150),response:z.string().max(5000),flag:z.boolean(),flaggedAt:time.optional(),
  earned:z.int().nonnegative().optional(),gradedAt:time.optional(),openedAt:time.optional(),
  mark:z.enum(['self','auto','empty']).optional(),reason:z.enum(reasons).optional(),
  rubric:z.array(z.int().nonnegative().max(150)).max(12).optional(),paperWork:z.boolean().optional()
}).strict().refine(i=>{
  if(i.flaggedAt!==undefined&&!i.flag||i.reason&&i.earned===i.points&&!i.flag)return false
  if(i.earned===undefined)return !i.reason&&i.mark===undefined&&i.gradedAt===undefined&&!i.rubric
  if(!i.mark||i.earned>i.points||i.gradedAt===undefined||i.openedAt===undefined)return false
  if(i.mark==='empty'&&(i.earned!==0||i.response.trim()||i.paperWork))return false
  if(i.mark==='auto'&&(!i.response.trim()||i.paperWork||i.earned!==0&&i.earned!==i.points))return false
  return !i.rubric||i.mark==='self'&&!!i.rubric.length&&i.rubric.reduce((a,b)=>a+b,0)===i.earned
})
const originals=indexById(independent.questions)
function validId(t:Track,id:string){
  if(personalId(t,id))return true
  if(originals.get(id)?.scope.includes(String(t)))return true
  const m=/^p([123])-(\d{4})-(\d{2})$/.exec(id)
  return !!m&&Number(m[1])===t&&+m[3]>0&&+m[3]<=yearSizes[id.slice(0,-3)]
}
const runSchema=z.object({
  id:z.uuid(),track,pattern:patternSchema.optional(),mix:mixSchema.optional(),title:z.string().min(1).max(80),
  lesson:z.object({topic:z.string().min(1).max(96),guided:z.boolean()}).strict().optional(),
  mode:z.enum(['practice','retry','mock','paper','custom','diagnosis']),
  items:z.array(item).min(1).max(100),cursor:z.int().nonnegative(),state:z.enum(['active','grading','done']),
  created:time,updated:time,deadline:time.optional(),handed:time.optional(),finished:time.optional(),
  expired:z.boolean().optional(),year:year.optional()
}).strict().refine(r=>r.cursor<r.items.length&&
  (!r.lesson||r.mode==='practice'&&!r.pattern&&!r.mix&&!r.year&&!r.deadline&&r.items.every(i=>{
    const q=originals.get(i.qid)
    return q&&q.topic===r.lesson!.topic&&!q.focus&&q.points===i.points
  }))&&
  (!r.mix||r.mode==='practice'&&!r.pattern&&fitsTrack(r.mix,r.track)&&r.items.length<=r.mix.count)&&
  (!r.pattern||validFor(r.pattern,r.track)&&(r.mode==='practice'||r.mode==='custom'))&&
  new Set(r.items.map(i=>i.qid)).size===r.items.length&&
  r.items.every(i=>!i.rubric||personalId(r.track,i.qid)||(originals.has(i.qid)?validRubric(originals.get(i.qid)!,i.points,i.earned!,i.rubric):
    Object.hasOwn(annualCredits,i.qid)&&fitsRubric(distribute(annualCredits[i.qid],i.points),i.earned!,i.rubric)))&&
  r.items.every(i=>validId(r.track,i.qid)&&(r.year===undefined||i.qid.startsWith('p'+r.track+'-'+r.year+'-')))&&
  (r.mode!=='diagnosis'||validDiagnostic(r.items,originals))&&
  (r.mode!=='paper'||r.year!==undefined)&&
  (r.state==='done'||r.finished===undefined&&r.items.some(i=>i.earned===undefined))&&
  (r.state!=='active'||r.handed===undefined)&&
  (!r.expired||r.deadline!==undefined&&r.handed===r.deadline)&&
  (r.state!=='done'||r.items.every(i=>i.earned!==undefined)&&r.finished!==undefined)&&
  (r.state==='active'||r.handed!==undefined&&r.items.every(i=>i.openedAt!==undefined))&&
  (r.state!=='active'||practiceMode(r.mode)||r.items.every(i=>i.openedAt===undefined))&&
  (r.deadline===undefined||(r.deadline>r.created&&r.deadline<=r.created+720*60000&&(r.deadline-r.created)%60000===0)))
const choice=z.int().min(-1).max(2).optional()
const checkDay=z.object({day:z.string().refine(validDay),basic:choice,variant:choice})
  .strict().refine(d=>d.basic!==undefined||d.variant!==undefined)
const checkFields={stamp:z.string().regex(/^[0-9a-f]{16}$/),days:z.array(checkDay).min(1).max(lastDays)}
const checkVersion=z.object(checkFields).strict().refine(log=>log.days.every((d,i)=>!i||log.days[i-1].day>d.day))
const checks=z.object({...checkFields,archive:z.array(checkVersion).min(1).max(lastDays-1).optional()})
  .strict().refine(log=>{
    const past=log.archive??[]
    return log.days.every((d,i)=>!i||log.days[i-1].day>d.day)&&
      new Set([log.stamp,...past.map(r=>r.stamp)]).size===past.length+1&&
      past.reduce((n,r)=>n+r.days.length,log.days.length)<=lastDays
  })
const trail=z.object({
  stamp:z.string().regex(/^[0-9a-f]{16}$/),
  days:z.array(z.object({day:z.string().refine(validDay),line:z.int().min(-2).max(2)}).strict()).min(1).max(lastDays)
}).strict().refine(log=>log.days.every((d,i)=>!i||log.days[i-1].day>d.day))
const changeText=z.string().max(1200)
const changeStamp=z.string().regex(/^[0-9a-f]{16}$/)
const changeDay=z.object({day:z.string().refine(validDay),line:z.int().min(-2).max(1),text:changeText.optional()}).strict()
const change=z.object({stamp:changeStamp,days:z.array(changeDay).min(1).max(lastDays)})
  .strict().refine(log=>log.days.every((d,i)=>!i||log.days[i-1].day>d.day))
const changeDraft=z.object({day:z.string().refine(validDay),stamp:changeStamp,text:changeText,token:z.uuid()}).strict()
const noteSchema=z.object({
  personal:personalSchema.optional(),
  change:change.optional(),changeDraft:changeDraft.optional(),
  changeArchive:z.array(z.union([change,changeDraft])).min(1).optional(),
  step:trail.refine(v=>v.days.every(d=>d.line>=-1)).optional(),
  trail:trail.optional(),
  checks:checks.optional(),
  key:z.string().max(120),track,kind:z.enum(['repair','foundation','check','topic','page','formula','question','lab','drill','workbook']),id:slug,
  revision:z.uuid().optional(),pending:z.object({time,response:z.string().max(5000),paperWork:z.boolean(),flag:z.boolean()}).strict().optional(),
  star:z.boolean().optional(),text:z.string().max(15000).optional(),read:z.boolean().optional(),
  updated:time,seen:time.optional(),level:z.int().min(0).max(6).optional(),due:time.optional(),cleared:time.optional()
}).strict().refine(n=>{
  if(n.key!==keyOf(n.track,n.kind,n.id))return false
  if(n.personal&&(n.kind!=='question'||!personalId(n.track,n.id)||!matchesTrack(n.personal.entry,n.track)))return false
  if((n.step||n.change||n.changeDraft||n.changeArchive)&&(n.kind!=='question'||!/^p[123]-\d{4}-\d\d$/.test(n.id)))return false
  if(n.kind==='repair')return !!n.trail&&topicIndex.get(n.id)?.scope.includes(String(n.track))===true&&
    Object.entries(n).every(([key,value])=>value===undefined||['id','key','track','updated','kind','trail'].includes(key))
  if(n.trail)return false
  if(n.kind==='check')return !!n.checks&&topicIndex.get(n.id)?.scope.includes(String(n.track))===true&&
    Object.entries(n).every(([key,value])=>value===undefined||['id','key','track','updated','kind','checks'].includes(key))
  if(n.checks)return false
  if(n.kind==='question'){
    if(!validId(n.track,n.id)||personalId(n.track,n.id)!==!!n.personal)return false
    if(n.pending){
      if(!n.revision||!n.pending.response&&!n.pending.flag&&!n.pending.paperWork)return false
      const q=n.personal?.entry??originals.get(n.id)
      if(q?.kind==='choice'&&n.pending.response&&!/^[ABCD]$/.test(n.pending.response))return false
    }
    return true
  }
  if(n.pending||n.revision)return false
  if(n.kind==='foundation')return foundationTitles.has(n.id)
  if(n.kind==='workbook')return validWorkbookId(n.track,n.id)
  if(n.kind==='drill')return validDrillId(n.track,n.id)
  if(n.kind==='page'){
    const m=/^([a-z0-9]+)-([1-9]\d{0,2})$/.exec(n.id)
    return !!m&&Object.hasOwn(bPages,m[1])&&+m[2]<=bPages[m[1]]
  }
  if(n.kind==='lab')return labKeys.get(n.track)?.has(n.id)===true
  return topicIndex.get(n.id)?.scope.includes(String(n.track))===true
})
const dayLesson=z.object({day:z.string().refine(validDay),id:z.uuid(),topic:slug,lane:z.enum(['basic','variant']),run:z.uuid().optional()}).strict()
const profile=z.object({
  today:dayLesson.optional(),
  course:z.object({at:slug,end:z.literal(true).optional()}).strict().optional(),
  track,updated:time,reserved:z.array(year).max(41),tray:z.array(slug).max(100),
  bookPages:z.partialRecord(z.enum(bookIds),z.int().positive().max(1000)),
  dailySize:z.int().min(1).max(50),includeAnnual:z.boolean(),
  mixes:z.array(mixPresetSchema).max(100).optional(),
  presets:z.array(presetSchema).max(40).optional(),
  draft:z.object({title:z.string().max(80),minutes:z.int().min(0).max(720),weights:z.record(slug,z.int().min(1).max(150))}).strict().optional()
}).strict().refine(p=>p.tray.every(k=>validId(p.track,k))&&new Set(p.tray).size===p.tray.length&&
  (!p.course||topicIndex.get(p.course.at)?.scope.includes(String(p.track))===true)&&
  (!p.today||topicIndex.get(p.today.topic)?.scope.includes(String(p.track))===true)&&
  new Set(p.reserved).size===p.reserved.length&&
  (!p.mixes||new Set(p.mixes.map(m=>m.id)).size===p.mixes.length&&p.mixes.every(m=>fitsTrack(m.filter,p.track)))&&
  (!p.presets||new Set(p.presets.map(v=>v.id)).size===p.presets.length&&p.presets.every(v=>validFor(v.pattern,p.track)))&&
  Object.entries(p.bookPages).every(([id,v])=>v<=bPages[id])&&
  Object.keys(p.draft?.weights??{}).every(k=>p.tray.includes(k)))
const savedSet=z.object({id:z.uuid(),track,title:z.string().min(1).max(80),created:time,updated:time,code:z.string().min(1).max(11000)})
  .strict().refine(s=>{
    if(!s.title.trim()||s.updated<s.created)return false
    try{
      const sheet=parseCode(s.code)
      return sheet.track===s.track&&sheet.mode==='custom'&&!!sheet.stamp
    }catch{return false}
  })
const format='kaoyan-math-1'
const backup=z.object({format:z.literal(format),exported:time,runs:z.array(runSchema).max(50000),notes:z.array(noteSchema).max(50000),
  profiles:z.array(profile).max(3),sets:z.array(savedSet).max(50000).optional(),pads:z.array(padSchema).max(100000).optional(),
}).strict()
export type Backup=z.infer<typeof backup>
export function checkBackup(value:unknown):Backup{
  const result=backup.safeParse(value)
  if(!result.success)throw new Error('文件不是本版本有效备份。请使用从复习室导出的完整 JSON 文件。')
  const b=result.data
  if(new Set(b.runs.map(r=>r.id)).size!==b.runs.length||new Set(b.notes.map(n=>n.key)).size!==b.notes.length||new Set(b.profiles.map(p=>p.track)).size!==b.profiles.length)throw Error('备份内有重复记录，已放弃导入。')
  const mine=new Map(b.notes.filter(n=>n.personal).map(n=>[n.id,toQuestion(n)]))
  const runs=new Map(b.runs.map(r=>[r.id,r]))
  if(new Set(b.sets?.map(s=>s.id)).size!==(b.sets?.length??0)||new Set(b.pads?.map(s=>s.key)).size!==(b.pads?.length??0))
    throw Error('备份内有重复题单或演算草稿。')
  for(const set of b.sets??[]){
    if(parseCode(set.code).items.some(i=>personalId(set.track,i.qid)&&!mine.has(i.qid)))throw Error('题单缺少自录题，请使用完整备份。')
  }
  for(const pad of b.pads??[]){
    const r=pad.run&&runs.get(pad.run)
    if(!validId(pad.track,pad.qid)||personalId(pad.track,pad.qid)&&!mine.has(pad.qid)||
      pad.run&&(!r||r.track!==pad.track||!r.items.some(i=>i.qid===pad.qid)))throw Error('演算草稿与试题或作答不匹配，请检查备份。')
  }
  for(const p of b.profiles)if(p.tray.some(id=>personalId(p.track,id)&&!mine.has(id)))throw Error('试卷草稿缺少自录题，请导入完整备份。')
  for(const r of b.runs)for(const i of r.items){
    if(!personalId(r.track,i.qid))continue
    const q=mine.get(i.qid)
    if(!q||i.rubric&&!validRubric(q,i.points,i.earned!,i.rubric))throw Error('自录题与作答记录不匹配，请检查备份。')
  }
  return b
}
export function exportBackup(db:RoomDB){
  return db.transaction('r',[db.runs,db.notes,db.profiles,db.sets,db.pads],async()=>{
    const [runs,notes,profiles,sets,pads]=await Promise.all([db.runs.toArray(),db.notes.toArray(),db.profiles.toArray(),db.sets.toArray(),db.pads.toArray()])
    return checkBackup({format,exported:Date.now(),runs,notes,profiles,...sets.length?{sets}:{},...pads.length?{pads}:{}})
  })
}
export function mergeBackup(db:RoomDB,raw:unknown,preferNewer=false){
  const b=checkBackup(raw)
  const sets=b.sets??[],pads=b.pads??[]
  return db.transaction('rw',[db.runs,db.notes,db.profiles,db.sets,db.pads,db.padHeads],async()=>{
    const [runs,notes,profiles,priorSets,priorPads]=await Promise.all([
      db.runs.bulkGet(b.runs.map(r=>r.id)),db.notes.bulkGet(b.notes.map(r=>r.key)),db.profiles.bulkGet(b.profiles.map(r=>r.track)),
      db.sets.bulkGet(sets.map(s=>s.id)),db.pads.bulkGet(pads.map(s=>s.key))])
    const use=(item:{updated:number},old?:{updated:number})=>!old||preferNewer&&item.updated>old.updated
    b.notes.forEach((row,i)=>{
      const original=notes[i]?.personal
      if(original&&(!row.personal||!sameQuestion(original,row.personal)))throw Error('同一题号出现不同的自录题，已取消导入。')
    })
    b.runs.forEach((r,i)=>{
      const old=runs[i]
      if(old&&(old.track!==r.track||old.items.length!==r.items.length||old.items.some((item,k)=>r.items[k].qid!==item.qid)))
        throw Error('同一作答编号包含不同试题，已取消导入。')
    })
    const ss=sets.filter((v,i)=>use(v,priorSets[i]))
    const ds=pads.filter((v,i)=>use(v,priorPads[i]))
    const rs=b.runs.filter((v,i)=>use(v,runs[i]))
    const ns=b.notes.filter((v,i)=>use(v,notes[i])||!!v.personal&&notes[i]?.updated===0&&v.updated>0)
    const ps=b.profiles.filter((v,i)=>use(v,profiles[i]))
    await db.runs.bulkPut(rs)
    await db.notes.bulkPut(ns)
    await db.profiles.bulkPut(ps)
    if(ss.length)await db.sets.bulkPut(ss)
    if(ds.length){
      await db.pads.bulkPut(ds)
      const heads=ds.flatMap(d=>headOf(d)??[])
      if(heads.length)await db.padHeads.bulkPut(heads)
      const cleared=ds.filter(d=>!d.run&&!headOf(d)).map(d=>d.key)
      if(cleared.length)await db.padHeads.bulkDelete(cleared)
    }
    const changed=rs.length+ns.length+ps.length+ss.length+ds.length
    return {changed,skipped:b.runs.length+b.notes.length+b.profiles.length+sets.length+pads.length-changed}
  })
}
// These checksums detect accidental edits and different editions, not identity.
// Only the numbered questions, printed options and blank-paper settings are inputs.
function checksum(s:string){
  let v=2166136261
  for(let i=0;i<s.length;i++)v=Math.imul(v^s.charCodeAt(i),16777619)
  return (v>>>0).toString(16).padStart(8,'0')
}
function stemStamp(items:Entry[],byId:Map<string,Question>){
  return checksum(JSON.stringify(items.map(({qid})=>{
    const q=byId.get(qid)
    if(!q)throw Error('本机缺少试题，请核对题库。')
    return [qid,q.kind,q.prompt,q.options,q.paper?.stemVersion??q.paper?.text]
  })))
}
export function paperCode(run:Pick<Run,'track'|'mode'|'items'|'deadline'|'created'>,byId=originals){
  const fields=[String(run.track),practiceMode(run.mode)?'practice':run.mode==='mock'||run.mode==='diagnosis'?run.mode:'custom',
    String(run.deadline?Math.floor((run.deadline-run.created)/60000):0),stemStamp(run.items,byId),
    ...run.items.map(i=>i.qid+'~'+i.points)]
  const body=fields.join('.')
  return 'm2.'+body+'.'+checksum(body)
}
export const isPaperCode=(s:string)=>/^m[12]\./.test(s)
export function parseCode(code:string){
  const bad=()=>{throw Error('同卷码格式不正确，请复制完整的同卷码。')}
  if(code.length>11000||!isPaperCode(code))bad()
  const [head,n,mode,m,...s]=code.split('.')
  const t=Number(n) as Track,minutes=Number(m)
  const stamp=head==='m2'?s.shift():undefined
  if(head==='m2'){
    const check=s.pop()
    if(!stamp||!/^[0-9a-f]{8}$/.test(stamp)||check!==checksum([n,mode,m,stamp,...s].join('.')))bad()
  }
  if(!/^[123]$/.test(n)||!['practice','custom','mock','diagnosis'].includes(mode)||!(/^(?:0|[1-9]\d{0,2})$/.test(m))||minutes>720||
    !s.length||s.length>100)bad()
  const items:Entry[]=s.map(row=>{
    const parts=row.split('~'),[qid,p]=parts
    const points=Number(p)
    if(parts.length!==2||!validId(t,qid)||!(/^[1-9]\d{0,2}$/.test(p))||points<1||points>150)bad()
    return {qid,points}
  })
  if(new Set(items.map(i=>i.qid)).size!==items.length||mode==='diagnosis'&&(head!=='m2'||!validDiagnostic(items,originals)))bad()
  return {track:t,mode:mode as Mode,minutes,items,stamp,title:names[t]+' · 同卷'+modes[mode as Mode]}
}
export function verifyPaper(parsed:ReturnType<typeof parseCode>,byId:Map<string,Question>,reserved:number[]){
  checkEntries(parsed.items,byId,reserved)
  if(parsed.stamp&&stemStamp(parsed.items,byId)!==parsed.stamp)throw Error('试题版本不一致。请先核对两端的题库，再重新生成同卷码。')
}
export function checkEntries(items:Entry[],byId:Map<string,Question>,reserved:number[]){
  for(const i of items){
    const q=byId.get(i.qid)
    if(!q&&/^u[123]-/.test(i.qid))throw Error('同卷码中含有自录题，请先在此设备导入相应的题目文件或个人备份。')
    if(!q)throw Error('本卷有题目不在当前资料库，请检查卷种和题库版本。')
    if(q.paper&&reserved.includes(q.paper.year))throw Error('含有 '+q.paper.year+' 年保留题，请先在「历年真题」中解除保留。')
  }
}
