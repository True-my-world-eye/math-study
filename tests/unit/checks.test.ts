import 'fake-indexeddb/auto'
import {describe,it,expect,afterEach} from 'vitest'
import {RoomDB} from '../../src/core/store'
import {checkBackup,exportBackup,mergeBackup} from '../../src/core/exchange'
import {keyOf,historyOf,type Note,type CheckLog,type CheckLane} from '../../src/core/history'
import {addCheck,recordCheck,forgetChecks,checked,checkProgress,checkRows,eligible,orderedChecks,optionOrder,checkLanes,probeFor,lastDays,validDay} from '../../src/core/checks'
import {dataFor,topicIndex} from '../../src/core/library'
import {makeRun} from '../../src/core/run'
import {readingOf} from '../../src/core/classroom'
import {tracks,type Question} from '../../src/core/model'

const databases:RoomDB[]=[]
const create=()=>{const db=new RoomDB(crypto.randomUUID());databases.push(db);return db}
afterEach(async()=>{for(const db of databases.splice(0))await db.delete()})
const reading=readingOf('domain')!
const right=(lane:CheckLane)=>probeFor(reading,lane).choices.findIndex(c=>c.correct)
const miss=(lane:CheckLane)=>(right(lane)+1)%3
const day='2026-12-31'
const second='2027-01-01'
const third='2027-01-02'
const first=addCheck(undefined,reading.stamp,'basic',right('basic'),day)
const progress=(log?:CheckLog,date=second)=>checkProgress(reading,log,date)
const add=(log:CheckLog,lane:CheckLane,date=second,v=right(lane))=>addCheck(log,reading.stamp,lane,v,date)
describe('三卷随手辨析与换题',()=>{
  it('每个考点有两道可独立作答的选择题，原因与所指向的补课内容在同一卷',()=>{
    const counts={1:496,2:302,3:406}
    const prompts=new Set<string>(),linked=new Set<string>()
    for(const t of tracks){
      const data=dataFor(t,[],[],[])
      const rows=checkRows(data,historyOf([],[]))
      expect(rows.length*2).toBe(counts[t])
      for(const {reading,topic} of rows){
        expect(reading.stamp).toMatch(/^[a-f0-9]{16}$/)
        for(const lane of checkLanes){
          const {ask,choices}=probeFor(reading,lane)
          expect(ask,topic.id).not.toMatch(/上例|上面|这块区域|之前的|这条曲线|前面所说|上题|上述|原值/)
          expect(choices).toHaveLength(3)
          expect(choices.filter(a=>a.correct)).toHaveLength(1)
          for(const {back,correct,why} of choices){
            expect(why.length).toBeGreaterThanOrEqual(8)
            if(!back)continue
            linked.add(topic.id)
            expect(correct).toBe(false)
            expect(back).not.toBe(topic.id)
            expect(data.topicsMap.has(back)).toBe(true)
          }
          prompts.add(ask)
          const a=optionOrder(reading.stamp,lane,day)
          expect(a.slice().sort()).toEqual([0,1,2])
          expect(a.every((v,i)=>optionOrder(reading.stamp,lane,second)[i]!==v)).toBe(true)
        }
      }
    }
    expect(prompts.size).toBe(2*topicIndex.size)
    expect(linked.size).toBeGreaterThan(245)
  })
  it('打开答案记为看过，选项按内容识别，跨日换字母不会影响历史',()=>{
    expect(checked(reading,'basic',undefined)).toBe('blank')
    expect(checked(reading,'basic',-1)).toBe('read')
    expect(checked(reading,'basic',right('basic'))).toBe('ok')
    expect(checked(reading,'basic',miss('basic'))).toBe('miss')
    const read=add(first,'variant',day,-1)
    expect(progress(read,day)).toMatchObject({miss:'variant',pending:true,streak:0,due:false,next:second})
    expect(add(read,'variant',day)).toBe(read)
    expect(progress(read).due).toBe(true)
  })
  it('当天纠正与另一个版本的正确作答均不能清除首次失误或积两天进度',()=>{
    const start=addCheck(undefined,reading.stamp,'basic',miss('basic'),day)
    const again=add(start,'basic',day)
    expect(again).toBe(start)
    expect(progress(start).suggest).toBe('variant')
    const changed=add(again,'variant',day)
    expect(progress(changed)).toMatchObject({miss:'basic',streak:0,pending:true,due:true,suggest:'basic'})
    const one=add(changed,'basic')
    expect(progress(one)).toMatchObject({streak:1,pending:false,due:false,next:third})
    const both=add(one,'variant')
    expect(progress(both)).toMatchObject({streak:1,passed:false})
    expect(progress(add(one,'variant',third),third)).toMatchObject({streak:2,passed:true,next:'2027-01-05'})
    expect(progress(add(add(one,'variant',third),'basic','2027-01-05',miss('basic')),'2027-01-05'))
      .toMatchObject({streak:0,passed:false,next:'2027-01-06'})
  })
  it('只反复练同一题不会延长间隔，版本变化后不借用旧答案',()=>{
    const both=add(first,'basic')
    expect(progress(both)).toMatchObject({streak:2,passed:false,next:third,suggest:'variant'})
    expect(progress({...both,stamp:'0111111111111111'})).toMatchObject({revised:true,days:[],streak:0})
    const replaced=addCheck(both,'0123456789abcdef','variant',0,second)
    expect(replaced.days).toEqual([{day:second,variant:0}])
    expect(both.days).toHaveLength(2)
  })
  it('按本地日期记日，跨闰日、跨年、乱序写入与历史长度可控',()=>{
    const leap=addCheck(undefined,reading.stamp,'variant',1,'2024-02-28')
    expect(progress(leap).next).toBe('2024-02-29')
    for(const bad of ['2025-02-29','2026-01-2','2026-14-01','0000-01-01','x','9999-12-31']){
      expect(validDay(bad)).toBe(false)
      expect(()=>add(first,'basic',bad)).toThrow()
    }
    for(const value of [-2,0.5,3,NaN])expect(()=>add(first,'basic',second,value)).toThrow()
    let log=first
    for(let i=90;i>0;i--)log=add(log,i%2?'variant':'basic',new Date(Date.parse(day)+86400000*i).toISOString().slice(0,10))
    expect(log.days).toHaveLength(lastDays)
    expect(log.days[0].day).toBe('2027-03-31')
    expect(progress(log).next).toBe('2027-05-30')
  })
})
describe('概念复习记录独立保存',()=>{
  it('备份往返、旧档兼容、模拟两页同时提交、只清理本卷本考点',async()=>{
    const a=create(),b=create()
    const note=await a.setNote(2,'topic','domain',n=>Object.assign(n,{star:true,read:true,text:'保留这段'}))
    const old=await exportBackup(a)
    await Promise.all([recordCheck(a,2,'domain','basic',miss('basic'),day),
      recordCheck(a,2,'domain','basic',right('basic'),day),
      recordCheck(a,2,'domain','variant',-1,day),
      recordCheck(a,3,'domain','basic',right('basic'),day)])
    const data=await exportBackup(a)
    expect(data.runs).toEqual([])
    expect(data.notes).toHaveLength(3)
    expect(await mergeBackup(b,old)).toEqual({changed:1,skipped:0})
    expect(await mergeBackup(b,data)).toEqual({changed:2,skipped:1})
    const key=keyOf(2,'check','domain')
    const log=(await b.notes.get(key))!.checks!
    expect(log.days).toEqual([{day,basic:miss('basic'),variant:-1}])
    await recordCheck(b,2,'domain','basic',right('basic'),second)
    await expect(forgetChecks(b,2,'domain',log)).rejects.toThrow(/更新/)
    await forgetChecks(b,2,'domain',(await b.notes.get(key))!.checks!)
    expect((await b.overview(2)).notes).toEqual([note])
    expect((await b.overview(3)).notes[0].checks).toEqual(first)
    expect(()=>recordCheck(b,2,'mle','variant',1,day)).toThrow(/范围/)
  })
  it('拒绝跨卷、篡改选项、无效日期和混入其他类型笔记的备份',()=>{
    const record:Note={key:keyOf(2,'check','domain'),id:'domain',kind:'check',track:2,updated:1,checks:first}
    const backup=(patch:Partial<Note>)=>checkBackup({format:'kaoyan-math-1',exported:1,notes:[{...record,...patch}],profiles:[],runs:[]})
    expect(backup({}).notes).toEqual([record])
    for(const patch of [{key:keyOf(2,'check','mle'),id:'mle'},{star:false},{text:'mixed'},
      {key:keyOf(2,'topic','domain'),kind:'topic' as const},{checks:undefined},{checks:{...first,stamp:'bad'}}])
      expect(()=>backup(patch)).toThrow()
    for(const days of [[],[{day}],[{day,basic:4}],[{day:'2026-02-29',variant:1}],[...first.days,...first.days],
      [...first.days,{day:second,variant:-1}]])expect(()=>backup({checks:{...first,days}})).toThrow()
  })
  it('只建议当前卷已完成且未保留的错题考点，包括副考点',()=>{
    const id='p2-2025-01'
    const q={id,topic:'polar',paper:{track:2,year:2025,related:['area','mle']}} as Question
    const d=(hold:number[]=[])=>dataFor(2,[q],[],hold)
    const r=makeRun(2,'practice','今日',[{qid:id,points:5}])
    Object.assign(r.items[0],{earned:0,gradedAt:1})
    const rows=(state:'done'|'active',reserved:number[])=>checkRows(d(reserved),historyOf([{...r,state}],[]))
    const errors=(xs:ReturnType<typeof checkRows>)=>xs.filter(row=>eligible(row,'errors')).map(row=>row.topic.id)
    expect(errors(rows('active',[]))).toEqual([])
    expect(errors(rows('done',[2025]))).toEqual([])
    const open=rows('done',[])
    expect(errors(open).sort()).toEqual(['area','polar'])
    expect(orderedChecks(open).slice(0,2).map(a=>a.topic.id).sort()).toEqual(['area','polar'])
    q.paper!.debated=true
    expect(errors(rows('done',[]))).toEqual([])
  })
})
