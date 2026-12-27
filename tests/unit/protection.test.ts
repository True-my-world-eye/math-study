import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import editions from '../../.generated/edition-groups.json'
import {dataFor} from '../../src/core/library'
import {historyOf} from '../../src/core/history'
import {reviewLimits,holdFor,studyView,snapshot,firstHold,limitsOf} from '../../src/core/protection'
import {RoomDB} from '../../src/core/store'
import {asEntry,makeRun} from '../../src/core/run'
import {questionYear,selectBank} from '../../src/core/select'
import {type Track,type Question} from '../../src/core/model'
import {chooseDiagnostic} from '../../src/core/path'

const entries=(id:string)=>[{qid:id,points:10}]
const group=['p1-2026-17','p2-2026-19','p3-2026-19']
test('所有同题组都保护题号两端，缓存缺讲解也能拦截，不因年份相同整批屏蔽其他卷种',()=>{
  expect(new Set(editions.flat()).size).toBe(editions.flat().length)
  expect(editions.length).toBeGreaterThan(600)
  for(const ids of editions)for(const id of ids){
    const track=Number(id[1]) as Track,year=questionYear(id)
    const r=makeRun(track,'paper','真题',entries(id))
    const active=reviewLimits([],[r]),reserved=reviewLimits([{track,reserved:[year]}],[r])
    for(const to of ids){
      expect(holdFor(to,active)).toEqual({reason:'exam',track,run:r.id})
      expect(holdFor(to,reserved)).toEqual({reason:'reserved',track,year})
    }
  }
  expect(holdFor('p3-2025-01',reviewLimits([{track:1,reserved:[2025]}],[]))).toBeUndefined()
})
test('保留、开考、练习及交卷的边界，学员答案与试卷标题不进入共享缓存键',()=>{
  const q={id:group[1],paper:{track:2,no:19,year:2026}} as Question
  const raw=dataFor(2,[q],[],[]),run=makeRun(1,'custom','秘密标题',entries(group[0]))
  const active=snapshot([],[run])
  run.items[0].response='草稿'
  expect(snapshot([],[run])).toEqual(active)
  expect(JSON.stringify(active)).not.toMatch(/草稿|秘密标题/)
  const data=studyView(raw,limitsOf(active))
  expect(data.available).not.toContain(q)
  expect(data.bank).not.toContain(q)
  expect(data.byId.get(q.id)).toBe(q)
  expect(data.paperMap.get(2026)).toEqual([q])
  expect(firstHold(entries(q.id),data,true)).toBeUndefined()
  expect(firstHold(entries(q.id),data)?.reason).toBe('exam')
  const held=studyView(raw,reviewLimits([{track:3,reserved:[2026]}],[run]))
  expect(firstHold(entries(q.id),held,true)?.reason).toBe('reserved')
  for(const unlocked of [reviewLimits([],[{...run,mode:'retry'}]),reviewLimits([],[{...run,mode:'practice'}]),reviewLimits([],[{...run,state:'grading'}])]){
    expect(studyView(raw,unlocked).available).toContain(q)
  }
})
test('原创题在跨卷考试期间不重复进入练习、摸底或提交，允许保存草稿，交卷后不丢失',async()=>{
  const local=dataFor(2,[],[],[]),h=historyOf([],[])
  const q=chooseDiagnostic(2,'short',h).find(q=>q.scope.includes('1'))!
  const r=makeRun(1,'diagnosis','摸底',[asEntry(q)])
  const data=studyView(local,reviewLimits([],[r]))
  const filters={subject:'',chapter:'',topic:'',source:'original',kind:'',status:'',from:'',until:'',query:''}
  expect(selectBank(data,h,filters)).not.toContain(q)
  expect(chooseDiagnostic(2,'short',h,data.holds)).not.toContain(q)
  const db=new RoomDB('protection-'+crypto.randomUUID())
  try{
    const answer={response:'',flag:true,paperWork:true}
    const {token}=await db.single(2,q,undefined,answer)
    await db.runs.add(r)
    await expect(db.single(2,q,token,answer,'单题')).rejects.toThrow(/交卷/)
    expect((await db.overview(2)).notes[0].pending?.flag).toBe(true)
    await db.runs.update(r.id,{state:'grading'})
    const done=await db.single(2,q,token,answer,'单题')
    expect(done.run?.handed).toBeDefined()
    expect((await db.overview(2)).notes[0].pending).toBeUndefined()
  }finally{await db.delete()}
})
