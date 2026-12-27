import 'fake-indexeddb/auto'
import {it,describe,expect,afterEach} from 'vitest'
import {readFileSync} from 'node:fs'
import {RoomDB} from '../../src/core/store'
import {historyOf,localDay,keyOf,DAY,type Note} from '../../src/core/history'
import {checkBackup,exportBackup,mergeBackup} from '../../src/core/exchange'
import {changeProgress,changeRows,updateChange,forgetChange,passed,needWork,inReview,readFirst} from '../../src/core/changes'
import {makeMix,mix,mixSize,readMix,schedule,resultOf,type ShortTask} from '../../src/core/agenda'
import {reviewLimits} from '../../src/core/protection'
import {dataFor,topicIndex} from '../../src/core/library'
import {makeRun,asEntry,reduceRun} from '../../src/core/run'
import {tracks,type Question} from '../../src/core/model'
import type {ByTrack} from '../../src/core/teaching'

const dbs:RoomDB[]=[]
function create(){const db=new RoomDB(crypto.randomUUID());dbs.push(db);return db}
afterEach(async()=>{for(const db of dbs.splice(0))await db.delete()})
const empty=historyOf([],[]),free=reviewLimits([],[])
const now=Date.now(),day=localDay(now),yesterday=localDay(now-DAY)
const data=tracks.map(t=>{
  const byId:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+t+'.json','utf8'))
  return dataFor(t,Object.entries(byId).map(([id,g])=>({
    id,topic:g.topic,chapter:topicIndex.get(g.topic)!.chapter,kind:g.kind,points:g.points,scope:String(t),teaching:g.guide,
    paper:{year:+id.slice(3,7),track:t,no:+id.slice(-2),stemVersion:g.version,label:id.slice(-2)}
  } as Question)),[],[])
})
const d=data[1],q=d.byId.get('p2-2026-19')!,twin=data[0].byId.get('p1-2026-17')!
const stamp=q.teaching!.transferStamp!,key=keyOf(2,'question',q.id)
const base:Note={id:q.id,key,track:2,kind:'question',updated:now}
describe('变式手写、纸笔与核对',()=>{
  it('三卷全部原题有独立版本，原题与讲解未展开也能找到追问',()=>{
    const all=data.flatMap(v=>v.annual)
    expect(all.length).toBe(3130)
    expect(all.every(item=>changeProgress(item,empty,day)?.task.every(v=>v.length>1))).toBe(true)
    expect(new Set(all.map(item=>item.teaching?.transferStamp)).size).toBe(3130)
    for(const v of data)expect(changeRows(v.annual,empty,day,'new',false).eligible).toHaveLength(v.annual.length)
  })
  it('同时保存只有一份成功，保留原题数据。核对时可备份，当天只有一次自评',async()=>{
    const db=create()
    const pending={response:'原题笔算',time:now,paperWork:true,flag:true}
    await db.notes.add({...base,pending,revision:crypto.randomUUID(),text:'笔记',star:true,
      step:{stamp:q.teaching!.card!.stamp,days:[{day,line:1}]}})
    const write=(text:string,token?:string)=>updateChange(db,q,{day,token},{type:'write',text})
    const commits=await Promise.allSettled([write('甲'),write('乙')])
    expect(commits.filter(v=>v.status==='fulfilled')).toHaveLength(1)
    const v=(await db.notes.get(key))!
    const draft=v.changeDraft!
    expect(draft.text).toMatch(/甲|乙/)
    const old=await exportBackup(db)
    const n=await write('先看符号\n再代入',draft.token)
    await expect(updateChange(db,q,{day,token:draft.token},{type:'peek'})).rejects.toThrow(/草稿/)
    const m=await updateChange(db,q,{day,token:n.changeDraft!.token},{type:'reveal'})
    expect(m.change?.days[0]).toEqual({day,text:'先看符号\n再代入',line:inReview})
    expect(m.changeDraft).toBeUndefined()
    expect(m.step).toEqual(v.step)
    const copied=create()
    await mergeBackup(copied,await exportBackup(db))
    expect(await copied.notes.get(key)).toEqual(m)
    await mergeBackup(copied,old)
    const s=schedule(d,historyOf([],[m]),free,false,now)
    expect(s.due.map(i=>i.key)).toEqual(['change:'+q.id])
    expect(s.protectedStep.has(s.due[0].key)).toBe(true)
    const grade=(ok:boolean)=>updateChange(copied,q,{day},{type:'grade',ok})
    const saved=await Promise.allSettled([grade(true),grade(false)])
    expect(saved.filter(v=>v.status==='fulfilled')).toHaveLength(1)
    await expect(grade(false)).rejects.toThrow(/自评/)
    await expect(write('再做一次')).rejects.toThrow(/首次/)
    const log=(await copied.notes.get(key))!.change!
    expect([needWork,passed]).toContain(log.days[0].line)
    await expect(forgetChange(copied,q,m.change!)).rejects.toThrow(/变动/)
    await forgetChange(copied,q,log)
    expect(await copied.notes.get(key)).toMatchObject({pending,star:true,text:'笔记',step:v.step})
    expect((await copied.notes.get(key))!.change).toBeUndefined()
  })
  it('先看解法不能补评。跨日和版本、重复日期、错误题号或超长思路均有拦截',async()=>{
    const db=create()
    await expect(updateChange(db,q,{day:yesterday},{type:'reveal'})).rejects.toThrow(/跨日/)
    const prior={stamp:'0'.repeat(16),days:[{day:yesterday,line:passed}]}
    await db.notes.add({...base,change:prior})
    await expect(updateChange(db,q,{day},{type:'peek'})).rejects.toThrow(/版本/)
    const n=await updateChange(db,q,{day,oldStamp:prior.stamp},{type:'peek'})
    expect(n.change?.days).toEqual([{day,line:readFirst}])
    await expect(updateChange(db,q,{day},{type:'grade',ok:true})).rejects.toThrow(/自评/)
    expect(changeProgress(q,historyOf([],[n]),day)).toMatchObject({pending:true,streak:0,due:false})
    const b=await exportBackup(db)
    for(const v of [{day,line:2},{day,line:0,text:'a'.repeat(1201)},{day:'2025-02-29',line:1}]){
      expect(()=>checkBackup({...b,notes:[{...base,change:{stamp,days:[v]}}]})).toThrow()
    }
    const days=n.change!.days
    expect(()=>checkBackup({...b,notes:[{...base,change:{stamp,days:[...days,...days]}}]})).toThrow()
    expect(()=>checkBackup({...b,notes:[{...n,id:twin.id,key:keyOf(2,'question',twin.id)}]})).toThrow()
  })
  it('原题优先，错开同一题的两个问法。交卷、保留或其他页面的在考锁即时生效',async()=>{
    const db=create()
    const step={stamp:q.teaching!.card!.stamp,days:[{day:yesterday,line:0}]}
    const change={stamp,days:[{day:yesterday,line:passed}]}
    const s=schedule(d,historyOf([],[{...base,step,change}]),free,true,now)
    expect(s.due).toHaveLength(2)
    expect(mixSize(s.due as ShortTask[],5)).toBe(1)
    expect(mix(s.tasks,s,false,5).items).toHaveLength(1)
    expect(readMix(makeMix(s.due as ShortTask[],s),s)).toBeUndefined()
    const item=s.byKey.get('change:'+q.id)! as ShortTask
    const saved=makeMix([item],s)
    expect(resultOf(item,saved.items[0])).toBeUndefined()
    await db.notes.add({...base,change})
    const m=await updateChange(db,q,{day,oldStamp:stamp},{type:'reveal'})
    const pending=schedule(d,historyOf([],[m]),free,false,now)
    expect(resultOf(readMix(saved,pending)!.items[0],saved.items[0])).toBeUndefined()
    const n=await updateChange(db,q,{day},{type:'grade',ok:true})
    const graded=schedule(d,historyOf([],[n]),free,false,now)
    expect(resultOf(readMix(saved,graded)!.items[0],saved.items[0])).toEqual({ok:true,label:'独立做对'})
    expect(graded.due).toHaveLength(0)
    const h=historyOf([],[{...base,change}])
    const active=makeRun(1,'mock','保留期',[asEntry(twin)],180)
    expect(readMix(saved,schedule(d,h,reviewLimits([],[active]),true,now))).toBeUndefined()
    await db.setProfile(1,p=>{p.reserved=[2026]})
    await expect(updateChange(db,q,{day},{type:'write',text:'原题锁定'})).rejects.toThrow(/保留/)
    const wrong=reduceRun(makeRun(2,'practice','原题',[asEntry(q)],0,undefined,now),{type:'submit'},d.byId,now)
    expect(schedule(d,empty,free,true,now).byKey.has('change:'+q.id)).toBe(false)
    const g=historyOf([wrong],[])
    expect(schedule(d,g,free,true,now).byKey.has('change:'+q.id)).toBe(true)
    expect(schedule(d,g,free,true,now+DAY).byKey.has('change:'+q.id)).toBe(false)
    expect(schedule(d,g,free,false,now).byKey.has('change:'+q.id)).toBe(false)
  })
})

describe('修订后保留变式草稿和学习记录',()=>{
  it('已核对的纯讲解更新沿用原进度和草稿，同日不能重复计分',async()=>{
    const db=create()
    const all=data.flatMap(v=>v.annual)
    const updates=all.filter(item=>item.teaching?.transferPrevious)
    expect(updates.length).toBeGreaterThanOrEqual(178)
    expect(new Set(updates.map(item=>item.teaching?.transferPrevious)).size).toBe(updates.length)
    for(const course of data){
      const item=course.annual.find(v=>v.teaching?.transferPrevious)!
      const track=item.paper!.track,stamp=item.teaching!.transferPrevious!,current=item.teaching!.transferStamp!
      const token=crypto.randomUUID()
      const changed={...base,track,key:keyOf(track,'question',item.id),id:item.id,
        change:{stamp,days:[{day:yesterday,line:passed}]},changeDraft:{stamp,token,day,text:'先对照定义'}}
      await db.notes.add(changed)
      const p=changeProgress(item,historyOf([],[changed]),day)!
      expect(p).toMatchObject({revised:false,due:true,streak:1,draft:{token,text:'先对照定义',stamp:current}})
      const n=await updateChange(db,item,{day,token,oldStamp:stamp},{type:'reveal'})
      expect(n.change).toEqual({stamp:current,days:[{day,line:inReview,text:'先对照定义'},...changed.change.days]})
      expect(n.changeArchive).toBeUndefined()
      await expect(updateChange(db,item,{day},{type:'peek'})).rejects.toThrow(/首次/)
      const done=await updateChange(db,item,{day},{type:'grade',ok:true})
      expect(changeProgress(item,historyOf([],[done]),day)?.streak).toBe(2)
    }
  })
  it('改题后将旧稿和作答分开存放，备份往返保留内容，清除旧版不影响新版',async()=>{
    const db=create()
    const oldStamp='a'.repeat(16),token=crypto.randomUUID()
    const change={stamp:oldStamp,days:[{day:yesterday,line:passed,text:'旧版解题记录'}]}
    const changeDraft={stamp:oldStamp,day,text:'旧稿未完成',token}
    const prev={...base,text:'笔记保留',change,changeDraft}
    await db.notes.add(prev)
    expect(changeProgress(q,historyOf([],[prev]),day)).toMatchObject({revised:true,days:[]})
    const n=await updateChange(db,q,{day,token,oldStamp},{type:'write',text:'新版练习'})
    expect(n.changeArchive).toEqual([changeDraft])
    const next=await updateChange(db,q,{day,token:n.changeDraft?.token,oldStamp},{type:'reveal'})
    expect(next.changeArchive).toEqual([change,changeDraft])
    expect(next.change?.days).toEqual([{day,text:'新版练习',line:inReview}])
    const exportFile=await exportBackup(db)
    const restored=create()
    await mergeBackup(restored,exportFile)
    expect(await restored.notes.get(key)).toEqual(next)
    await expect(forgetChange(restored,q,n.changeArchive!)).rejects.toThrow(/变动/)
    await forgetChange(restored,q,next.changeArchive!)
    const fresh=await restored.notes.get(key)
    expect(fresh).toMatchObject({text:'笔记保留',change:next.change})
    expect(fresh?.changeArchive).toBeUndefined()
    for(const bad of [[],[{...changeDraft,text:'过'.repeat(1201)}],[{...change,days:[...change.days,...change.days]}]]){
      expect(()=>checkBackup({...exportFile,notes:[{...next,changeArchive:bad}]})).toThrow()
    }
    await db.setProfile(1,p=>{p.reserved=[2026]})
    await expect(forgetChange(db,q,next.changeArchive!)).rejects.toThrow(/保留/)
  })
  it('旧稿与新版题目不一致时，直接看解法不会把旧稿写进新记录',async()=>{
    const db=create()
    const token=crypto.randomUUID()
    const changeDraft={stamp:'e'.repeat(16),day,text:'草稿',token}
    await db.notes.add({...base,changeDraft})
    const result=await updateChange(db,q,{token,day},{type:'peek'})
    expect(result.changeDraft).toBeUndefined()
    expect(result.changeArchive).toEqual([changeDraft])
    expect(result.change?.days).toEqual([{day,line:readFirst}])
  })
})
