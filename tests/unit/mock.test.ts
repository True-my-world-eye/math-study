import 'fake-indexeddb/auto'
import {readFileSync,existsSync} from 'node:fs'
import {test,expect} from 'vitest'
import {tracks,type Question} from '../../src/core/model'
import {dataFor,independent} from '../../src/core/library'
import {mockExam,mockInventory,usedInRuns,pointsSum,layout,makeRun} from '../../src/core/run'
import {RoomDB} from '../../src/core/store'

const source=independent.questions
for(const n of tracks){
  test('数'+n+' 原创模拟优先全新完整试题，逐套抽到短缺后给出科目及题型',()=>{
    const data=dataFor(n,[],[],[])
    const opts={freshOnly:true}
    const initial=mockInventory(n,data.bank,'original',undefined,opts)
    const used=new Set<string>()
    expect(initial.sets).toBeGreaterThan(8)
    for(let k=0;k<initial.sets;k++){
      const entries=mockExam(n,data.bank,'original',used,()=>.37,k%2===0?opts:{})
      expect(entries).toHaveLength(22)
      expect(pointsSum(entries)).toBe(150)
      for(const e of entries){
        expect(used.has(e.qid)).toBe(false)
        used.add(e.qid)
      }
      expect(mockInventory(n,data.bank,'original',used,opts).sets).toBe(initial.sets-k-1)
    }
    const shortage=mockInventory(n,data.bank,'original',used,opts)
    expect(shortage.warning).toMatch(/(高等数学|微积分|线性代数|概率论与数理统计)(单选|填空|解答)题还差 \d+ 题/)
    expect(()=>mockExam(n,data.bank,'original',used,Math.random,opts)).toThrow(shortage.warning)
    const deficits=shortage.rows.reduce((sum,r)=>sum+r.missing,0)
    const final=mockExam(n,data.bank,'original',used)
    expect(final.filter(q=>used.has(q.qid)).length).toBe(deficits)
  })
  test.skipIf(!existsSync('.local/site/papers/'+n+'.json'))('数'+n+' 过滤早年题、回忆题和保留年份，按本卷库存抽取',()=>{
    const qs:Question[]=JSON.parse(readFileSync('.local/site/papers/'+n+'.json','utf8'))
    const data=dataFor(n,qs,[],[2025,2026])
    const pool=mockInventory(n,data.available,'annual',undefined,{includeRecall:false})
    expect(pool.all.every(q=>q.paper&&q.paper.year>=2008&&q.paper.year<2025&&!q.paper.outside&&!q.paper.debated)).toBe(true)
    expect(pool.sets).toBeGreaterThan(5)
    const entries=mockExam(n,data.bank,'annual',undefined,()=>.01,{includeRecall:false})
    expect(entries.every(e=>pool.all.some(q=>q.id===e.qid))).toBe(true)
    expect(entries.map(e=>data.byId.get(e.qid)!.chapter[0])).toEqual(layout(n).map(c=>c.subject))
  })
}
test('非限时打印、未交卷、专项练习均占用；不排除其他卷种同时可用的题',()=>{
  const first=mockExam(2,source,'original')
  const runs=[makeRun(2,'mock','第一套',first.slice(0,10)),makeRun(2,'practice','第二组',first.slice(10)),makeRun(3,'practice','第三组',first)]
  expect(usedInRuns(runs,2)).toEqual(new Set(first.map(e=>e.qid)))
  expect(usedInRuns(runs,1).size).toBe(0)
})
test('不同数据库连接并行争取最后一套新题，在事务内复查余量',async()=>{
  const name='fresh-'+crypto.randomUUID(),a=new RoomDB(name),b=new RoomDB(name)
  const data=dataFor(2,[],[],[])
  const tiny=mockExam(2,data.bank,'original').map(i=>data.byId.get(i.qid)!)
  try{
    const acts=await Promise.allSettled([a,b].map(db=>db.drawMock(2,tiny,'original',0,{freshOnly:true})))
    expect(acts.filter(v=>v.status==='fulfilled')).toHaveLength(1)
    expect(acts.filter(v=>v.status==='rejected').map(v=>v.reason.message)[0]).toMatch(/还差/)
    const stored=await a.runs.toArray()
    expect(stored).toHaveLength(1)
    expect(stored[0].deadline).toBeUndefined()
    expect(stored[0].state).toBe('active')
  }finally{b.close();await a.delete()}
})
test('严格模式不复用未交卷题，解答题优先来自专题',async()=>{
  const db=new RoomDB('draw-'+crypto.randomUUID())
  try{
    const r=await Promise.all(Array.from({length:5},()=>db.drawMock(2,source,'original',180,{freshOnly:true})))
    expect(new Set(r.flatMap(v=>v.items.map(i=>i.qid))).size).toBe(110)
    expect(r.every(x=>x.deadline===x.created+10800000)).toBe(true)
    expect(r[0].items.slice(16).filter(q=>q.qid.startsWith('m-')).length).toBeGreaterThanOrEqual(3)
  }finally{await db.delete()}
})

test('抽新原创卷只打破同优先级平局，保留知识覆盖、选择项与题源',()=>{
  let state=77239233
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(const track of tracks){
    const d=dataFor(track,[],[],[]),keys=['A','B','C','D'],counts=[0,0,0,0]
    const pool=d.original.filter(q=>q.kind==='choice')
    const answers=pool.map(q=>[q.id,q.answer,...q.options!])
    const coverage=new Set<string>()
    for(let j=0;j<100;j++){
      const items=mockExam(track,d.bank,'original',new Set(),random)
      const chosen=items.map(e=>d.byId.get(e.qid)!)
      expect(new Set(chosen.map(q=>q.topic)).size).toBe(22)
      expect(pointsSum(items)).toBe(150)
      for(const q of chosen.filter(q=>q.kind==='choice')){
        counts[keys.indexOf(q.answer!)]++
        coverage.add(q.id)
      }
    }
    // Aggregate sanity check only. Any individual paper may repeat answers.
    expect(Math.max(...counts)).toBeLessThan(325)
    expect(coverage.size).toBeGreaterThan(.91*pool.length)
    expect(pool.map(q=>[q.id,q.answer,...q.options!])).toEqual(answers)
  }
})
