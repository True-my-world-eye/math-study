import 'fake-indexeddb/auto'
import {afterEach,describe,expect,it} from 'vitest'
import {RoomDB} from '../../src/core/store'
import {exportBackup,checkBackup,mergeBackup} from '../../src/core/exchange'
import {historyOf,keyOf} from '../../src/core/history'
import {futureDay,lastDays} from '../../src/core/checks'
import {tracks} from '../../src/core/model'
import {topicIndex,dataFor} from '../../src/core/library'
import {parseCorrection} from '../../scripts/corrections'
import {addDecision,correctionIndex,correctionRows,correctionVerdict,firstHint,firstReveal,fitsRepair,forgetCorrection,prioritizeRepairs,repairProgress,submitCorrection} from '../../src/core/corrections'
const instances:RoomDB[]=[]
function fresh(){
  const db=new RoomDB(crypto.randomUUID())
  instances.push(db)
  return db
}
afterEach(async()=>{for(const db of instances.splice(0))await db.delete()})
const c=correctionIndex.get('equivalent')!
const miss=(c.at+1)%3,day='2028-02-28',tomorrow='2028-02-29',third='2028-03-01'
describe('分卷找错训练',()=>{
  it('三份考纲分别覆盖所有考点，每题都是三行推导，有独立的提示、错因和修正',()=>{
    const prompts=new Set<string>()
    for(const t of tracks){
      const data=dataFor(t,[],[],[])
      const tasks=correctionRows(data,historyOf([],[]))
      expect(tasks.map(r=>r.topic.id)).toEqual(data.topics.map(v=>v.id))
      expect(tasks.length).toBe([0,248,151,203][t])
      const slots=[0,0,0]
      for(const {c,topic} of tasks){
        prompts.add(c.prompt)
        expect(c.id).toBe(topic.id)
        expect(c.stamp).toMatch(/^[0-9a-f]{16}$/)
        expect(c.lines).toHaveLength(3)
        expect(c.at).toBeGreaterThanOrEqual(0)
        expect(c.at).toBeLessThan(3)
        slots[c.at]++
        expect(c.why.length).toBeGreaterThanOrEqual(16)
        expect(c.fix.length).toBeGreaterThanOrEqual(12)
        expect(c.hint).not.toMatch(/第[一二三123]行|最后一行|首行/)
        expect(c.prompt).not.toMatch(/上例|上题|前文|如[上图]|下面这张图/)
      }
      expect(Math.min(...slots)).toBeGreaterThan(tasks.length*.21)
    }
    expect(prompts.size).toBe(topicIndex.size)
  })
  it('阻止无首错、多首错及缺提示的残缺草稿，解析润色保留原始题面版本',()=>{
    const raw=['@equivalent 代换条件','? '+c.prompt,...c.lines.map((v,i)=>(i===c.at?'! ':'- ')+v),'> '+c.hint,'# '+c.why,'= '+c.fix].join('\n')
    expect(parseCorrection(raw)).toEqual(c)
    expect(()=>parseCorrection(raw.replace('\n!','\n-'))).toThrow()
    expect(()=>parseCorrection(raw.replace('\n-','\n!'))).toThrow()
    expect(()=>parseCorrection(raw.replace('\n>','\n-'))).toThrow()
    expect(parseCorrection(raw.replace(c.hint,c.hint+' ')).stamp).toBe(c.stamp)
    expect(parseCorrection(raw.replace(c.why,c.why+' 注意。')).stamp).toBe(c.stamp)
    expect(parseCorrection(raw.replace(c.lines[0],c.lines[0]+'。')).stamp).not.toBe(c.stamp)
  })
  it('跨闰日只计首次，提示和先读解答均需复习，题面更新会重置该题进度',()=>{
    for(const v of [firstHint,firstReveal,miss,c.at]){
      const trail=addDecision(undefined,c.stamp,day,v)
      expect(addDecision(trail,c.stamp,day,c.at)).toBe(trail)
      expect(repairProgress(c,trail,day)).toMatchObject({pending:v!==c.at,due:false,next:tomorrow})
      expect(repairProgress(c,trail,tomorrow).due).toBe(true)
      const b=addDecision(trail,c.stamp,tomorrow,c.at)
      const final=addDecision(b,c.stamp,third,c.at)
      expect(repairProgress(c,final,third)).toMatchObject({streak:v===c.at?3:2,next:v===c.at?'2028-03-08':'2028-03-04',pending:false})
      expect(repairProgress({...c,stamp:'changed'},final,day)).toMatchObject({days:[],revised:true})
      expect(addDecision(final,'changed',third,miss).days).toHaveLength(1)
    }
    expect(correctionVerdict(c,firstHint)).toBe('先看提示')
    expect(correctionVerdict(c,firstReveal)).toBe('先看修正')
    let log=addDecision(undefined,c.stamp,day,firstHint)
    for(let i=1;i<95;i++)log=addDecision(log,c.stamp,futureDay(day,i),c.at)
    expect(log.days.length).toBe(lastDays)
    expect(repairProgress(c,log,day).next).toBe(futureDay(day,154))
    expect(()=>addDecision(log,c.stamp,'2027-02-29',1)).toThrow()
    expect(()=>addDecision(log,c.stamp,day,-3)).toThrow()
  })
  it('跨页同时提交只记一次，按卷与练习类型隔离。旧对话框不能清除另一个页面的新记录',async()=>{
    const db=fresh()
    await Promise.all([submitCorrection(db,2,c,day,miss),submitCorrection(db,2,c,day,c.at)])
    await submitCorrection(db,1,c,day,firstHint)
    expect(()=>submitCorrection(db,2,correctionIndex.get('gauss')!,day,1)).toThrow()
    const current=(await db.notes.get(keyOf(2,'repair',c.id)))!.trail!
    expect(current.days).toEqual([{day,line:miss}])
    const data=dataFor(2,[],[],[])
    const rows=correctionRows(data,historyOf([],await db.notes.toArray()),new Date(2028,1,29,12).getTime())
    expect(rows.filter(r=>fitsRepair(r,'due')).map(r=>r.c.id)).toEqual([c.id])
    expect(prioritizeRepairs(rows)[0].c.id).toBe(c.id)
    expect(rows.find(r=>r.c.id===c.id)!.progress.latest).toBeUndefined()
    const freshTrail=(await submitCorrection(db,2,c,tomorrow,firstReveal)).trail!
    await expect(forgetCorrection(db,2,c.id,current)).rejects.toThrow(/变动/)
    await forgetCorrection(db,2,c.id,freshTrail)
    expect(await db.notes.count()).toBe(1)
    expect(await db.runs.count()).toBe(0)
  })
  it('备份往返及异常输入检查',async()=>{
    const db=fresh(),other=fresh()
    await submitCorrection(db,3,c,day,firstHint)
    await submitCorrection(db,3,c,tomorrow,miss)
    const b=await exportBackup(db)
    await mergeBackup(other,b)
    expect((await exportBackup(other)).notes).toEqual(b.notes)
    for(const change of [{text:'test'},{kind:'topic',key:'3:topic:equivalent'},{trail:{stamp:c.stamp,days:[{day,line:3}]}},
      {trail:{stamp:c.stamp,days:[{day,line:1},{day,line:2}]}},{trail:{stamp:c.stamp,days:[{day,line:1},{day:tomorrow,line:0}]}},
      {trail:{stamp:c.stamp,days:[]}},{id:'gauss',key:'3:repair:gauss'}]){
      expect(()=>checkBackup({...b,notes:[{...b.notes[0],...change}]})).toThrow()
    }
  })
})
