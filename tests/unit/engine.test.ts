import 'fake-indexeddb/auto'
import { readFileSync,existsSync } from 'node:fs'
import { describe,expect,test } from 'vitest'
import {numberValue,compareNumber} from '../../src/core/numeric'
import {dataFor,distinct,independent,indexById,topicIndex} from '../../src/core/library'
import {tracks,type Question} from '../../src/core/model'
import {makeRun,reduceRun,mockExam,asEntry,layout,pointsSum,rubricWeights,sample,autoScore,due} from '../../src/core/run'
import {checkBackup,exportBackup,mergeBackup,paperCode,parseCode,checkEntries} from '../../src/core/exchange'
import {historyOf,DAY} from '../../src/core/history'
import {RoomDB} from '../../src/core/store'

const original=independent.questions
const ids=indexById(original)
const choice=original[0],fill=original[1],written=original[2]
const pack=[choice,fill,written].map(asEntry)
describe('受限数值输入',()=>{
  for(const [input,x] of [
    ['2+3*4',14],['-2^2',-4],['2^-3',1/8],['（2＋3）÷5',1],['√2π',Math.SQRT2*Math.PI],
    ['-\\frac35',-.6],['2^3^2',512],['2ln(2)',2*Math.LN2],['(2+3)(2-1)',5],['50%',.5],['1e-3',.001],
    ['\\frac{11}{24}',11/24],['abs(-1)',1],['e^{-1}',1/Math.E],['3e',3*Math.E],['ln(4/3)',Math.log(4/3)]
  ] as const)test(input,()=>expect(numberValue(input)).toBeCloseTo(x,11))
  for(const input of ['2 3','1/2π','1/0','(-1)^0.5','NaN','','sin()','Math.PI','1;throw','sqrt(-2)','Infinity','{}',
    'fetch("x")','1e-999999','0^0','ln(-1)','123abc','0/0','4^100000','2'.repeat(500),'1.2.3','2+','((2)'])test('拒算 '+input.slice(0,24),()=>expect(numberValue(input)).toBeUndefined())
  test('所有原创填空的参考值均可解析',()=>{
    for(const q of original.filter(v=>v.kind==='fill'))expect(numberValue(q.answer!),q.id+' '+q.answer).not.toBeUndefined()
  })
  test('近似值和歧义回复均允许改分',()=>{
    expect(compareNumber('0','1/240000')).toBe(false)
    expect(compareNumber('π','\\pi')).toBe(true)
    expect(autoScore(fill,{...pack[1],flag:false,response:'一'})).toBeUndefined()
  })
})
describe('分卷规则和组卷',()=>{
  for(const n of tracks)test('数学'+n+'结构',()=>{
    const d=dataFor(n,[],[],[])
    expect(d.chapters).toHaveLength(n===1?26:n===2?15:24)
    expect(d.topics.some(t=>t.id==='transition')).toBe(n===1)
    expect(d.topics.some(t=>t.id==='empirical')).toBe(n===3)
    expect(d.topics.some(t=>t.id==='double')).toBe(true)
    expect(d.topics.some(t=>t.id==='radius')).toBe(n!==2)
    expect(d.topics.some(t=>t.id==='bayes')).toBe(n!==2)
    expect(d.topics.some(t=>t.id==='marginal')).toBe(n===3)
    for(let i=0;i<12;i++){
      const items=mockExam(n,original,'original')
      const qs=items.map(e=>d.byId.get(e.qid)!)
      expect(pointsSum(items)).toBe(150)
      expect(new Set(qs.map(q=>q.topic)).size).toBe(22)
      expect(qs.map(q=>q.kind)).toEqual(layout(n).map(s=>s.kind))
      expect(qs.map(q=>q.chapter[0])).toEqual(layout(n).map(s=>s.subject))
      expect(items.filter((_,j)=>qs[j].chapter.startsWith('c')).reduce((a,e)=>a+e.points,0)).toBe(n===2?118:86)
    }
  })
  test('缺题时明确拒绝组卷',()=>expect(()=>mockExam(1,original,'annual')).toThrow())
  test('抽样优先未做过的考点',()=>{
    const rows=sample(original,10,new Set(original.slice(0,30).map(q=>q.id)))
    expect(rows.some(q=>original.indexOf(q)<30)).toBe(false)
    expect(new Set(rows.map(q=>q.topic)).size).toBe(10)
  })
})
describe('作答流程',()=>{
  test('考试前不能揭晓或自行计分，绝对时间到点不接收作答',()=>{
    const start=Date.now()
    let r=makeRun(2,'mock','试卷',pack,3,undefined,start)
    expect(reduceRun(r,{type:'reveal',index:0},ids)).toBe(r)
    expect(reduceRun(r,{type:'grade',index:1,value:3},ids)).toBe(r)
    r=reduceRun(r,{type:'answer',index:0,value:choice.answer!},ids,start+1)
    r=reduceRun(r,{type:'answer',index:2,value:'解题思路'},ids,start+2)
    expect(due(r,start+179999)).toBe(false)
    r=reduceRun(r,{type:'answer',index:1,value:'10'},ids,start+180000)
    expect(r.expired).toBe(true)
    expect(r.items[1].response).toBe('')
    expect(r.items.map(i=>i.earned)).toEqual([5,0,undefined])
    expect(r.state).toBe('grading')
    expect(r.cursor).toBe(2)
    expect(reduceRun(r,{type:'answer',index:0,value:'D'},ids)).toBe(r)
    expect(()=>reduceRun(r,{type:'grade',index:2,value:13},ids)).toThrow()
    r=reduceRun(r,{type:'grade',index:2,value:9},ids,start+180100)
    expect(r.state).toBe('done')
    expect(historyOf([r],[]).mistakes).toHaveLength(2)
  })
  test('单题纸上完成，手动评分后结算，可修正误判',()=>{
    let r=makeRun(2,'practice','纸上',pack.slice(0,1))
    r=reduceRun(r,{type:'paperWork',index:0},ids)
    r=reduceRun(r,{type:'reveal',index:0},ids)
    expect(r.state).toBe('active')
    r=reduceRun(r,{type:'grade',index:0,value:0},ids)
    expect(r.state).toBe('done')
    r=reduceRun(r,{type:'reason',index:0,value:'时间不够'},ids)
    expect(r.items[0].reason).toBe('时间不够')
    r=reduceRun(r,{type:'grade',index:0,value:5},ids)
    expect(r.items[0].reason).toBeUndefined()
    expect(historyOf([r],[]).mistakes).toHaveLength(0)
  })
  test('错题按天计回忆，三天答对后移出活跃列表，重错重新收录',()=>{
    const start=Date.now()
    const attempt=(days:number,pass:boolean)=>{
      let r=makeRun(2,'retry','本次',pack.slice(0,1),0,undefined,start+days*DAY)
      if(pass)r=reduceRun(r,{type:'answer',index:0,value:choice.answer!},ids)
      return reduceRun(r,{type:'reveal',index:0},ids,start+days*DAY+(pass?100:0))
    }
    const runs=[attempt(0,false),attempt(0,true),attempt(1,true),attempt(1,true)]
    expect(historyOf(runs,[]).mistakes[0].streak).toBe(1)
    runs.push(attempt(2,true),attempt(4,true))
    expect(historyOf(runs,[]).mistakes).toHaveLength(0)
    expect(historyOf([...runs,attempt(9,false)],[]).mistakes).toHaveLength(1)
  })
  test('步骤分还原总分',()=>{
    for(let n=1;n<=150;n++)for(let k=1;k<=5;k++)expect(rubricWeights(n,k).reduce((a,b)=>a+b)).toBe(n)
  })
  test('同卷码不夹带分数、草稿或笔记',()=>{
    const run=makeRun(2,'paper','姓名',pack,180)
    run.items[0].response='私人草稿'
    const code=paperCode(run)
    expect(code).not.toMatch(/私人|姓名/)
    expect(parseCode(code).items).toEqual(pack)
    expect(()=>parseCode('m1.2.mock.180.p1-2024-01~5')).toThrow()
    expect(()=>parseCode(code+'.'+pack[0].qid+'~5')).toThrow()
  })
})
describe('本地存储',()=>{
  test('批量修改写入前重查已变动的答案，冲突时整批放弃',async()=>{
    const a=new RoomDB(crypto.randomUUID())
    try{
      const r=makeRun(2,'custom','两页',pack)
      await a.runs.add(r)
      await a.act(r.id,{type:'answer',index:0,value:'C'},ids)
      await expect(a.actMany(r.id,[{type:'paperWork',index:2},{type:'answer',index:0,value:'A'}],ids,undefined,r.items)).rejects.toThrow(/其他页面/)
      const s=(await a.runs.get(r.id))!
      expect(s.items[2].paperWork).not.toBe(true)
      expect(s.items[0].response).toBe('C')
      const t=await a.actMany(r.id,[{type:'paperWork',index:2}],ids,undefined,r.items)
      expect(t.items[2].paperWork).toBe(true)
    }finally{await a.delete()}
  })
  test('跨标签并发更新不丢失，完整备份可合并，损坏导入不动原库',async()=>{
    const a=new RoomDB(crypto.randomUUID()),b=new RoomDB(crypto.randomUUID())
    try{
      const r=makeRun(2,'practice','练习',pack)
      await a.runs.add(r)
      await Promise.all([
        a.act(r.id,{type:'answer',index:0,value:'C'},ids),a.act(r.id,{type:'flag',index:1},ids),
        a.setNote(2,'topic',choice.topic,n=>n.text='自己的笔记'),
        a.setNote(2,'topic',choice.topic,n=>n.star=true),
        a.setProfile(2,p=>p.reserved=[2027,2026])
      ])
      const data=await exportBackup(a)
      expect(data.notes[0]).toMatchObject({star:true,text:'自己的笔记'})
      expect(data.runs[0].items[0].response).toBe('C')
      expect(data.runs[0].items[1].flag).toBe(true)
      expect(await mergeBackup(b,data)).toEqual({changed:3,skipped:0})
      expect(await mergeBackup(b,data)).toEqual({changed:0,skipped:3})
      expect((await b.overview(1)).runs.length).toBe(0)
      expect((await b.overview(2)).profile.reserved).toEqual([2027,2026])
      expect(()=>checkBackup({...data,format:'unrelated'})).toThrow()
      data.runs[0].items[1].points=-1
      expect(()=>mergeBackup(b,data)).toThrow()
      expect((await b.runs.get(r.id))!.items[1].points).toBe(5)
    }finally{await a.delete();await b.delete()}
  })
})
describe.skipIf(!existsSync('.local/site/papers/1.json'))('本机真题',()=>{
  for(const n of tracks)test('数学'+n+'年份保护与分值',()=>{
    const qs:Question[]=JSON.parse(readFileSync('.local/site/papers/'+n+'.json','utf-8'))
    const d=dataFor(n,qs,[],[2027,2026])
    expect(d.years.length).toBe(41)
    expect(d.available.filter(q=>q.paper&&q.paper.year>2025)).toHaveLength(0)
    expect(distinct(d.available).length).toBeLessThanOrEqual(d.available.length)
    expect(()=>checkEntries([asEntry(d.paperMap.get(2026)![0])],d.byId,d.reserved)).toThrow(/保留/)
    expect(d.bank.filter(q=>q.paper?.outside||q.paper&&q.paper.year<1997)).toHaveLength(0)
    for(const q of qs)if(!q.paper?.outside)expect(topicIndex.get(q.topic)!.scope).toContain(String(n))
    for(const [year,rows] of d.paperMap)if(year>=1997)expect(pointsSum(rows)).toBe(year>=2003?150:100)
    for(const y of [2024,2025,2026,2027]){
      const reference=d.paperMap.get(y)!.map(q=>({subject:q.chapter[0],kind:q.kind,points:q.points}))
      expect(layout(n)).toEqual(reference)
    }
    for(const source of ['mix','annual'] as const)for(let i=0;i<5;i++){
      const r=mockExam(n,d.bank,source)
      expect(pointsSum(r)).toBe(150)
      expect(r.every(i=>(d.byId.get(i.qid)!.paper?.year??0)<=2025)).toBe(true)
    }
  })
})

describe('复习标记独立于成绩，按触发时间重新排期',()=>{
  const q=ids.get('equivalent-c')!
  const start=Date.UTC(2026,10,1,1)
  const once=(d:number,flag=false)=>{
    const at=start+d*DAY
    const answer=makeRun(2,'practice','单题',[asEntry(q)],0,undefined,at)
    answer.items[0].response=q.answer!
    answer.items[0].flag=flag
    return reduceRun(answer,{type:'submit'},ids,at)
  }
  test('全对标记也入本、备注可导出、取消后保留满分',()=>{
    const a=once(0,true)
    const b=reduceRun(a,{type:'reason',index:0,value:'凭感觉选的'},ids)
    const v=historyOf([b],[]).mistakes[0]
    expect(v).toMatchObject({wrong:0,marked:1,reviewAt:start+DAY,streak:0})
    expect(v.latest.i.earned).toBe(q.points)
    const backup={format:'kaoyan-math-1',exported:start,runs:[b],notes:[],profiles:[]}
    expect(checkBackup(backup).runs[0].items[0].reason).toBe('凭感觉选的')
    const unmarked=reduceRun(b,{type:'flag',index:0},ids)
    expect(unmarked.items[0].reason).toBeUndefined()
    expect(historyOf([unmarked],[]).mistakes).toEqual([])
    expect(unmarked.items[0].earned).toBe(q.points)
  })
  test('旧题重新标记会重新排期且不回填历史答题日',()=>{
    const runs=[once(0,true),once(1),once(3),once(8)]
    expect(historyOf(runs,[]).mistakes).toHaveLength(0)
    runs[1]=reduceRun(runs[1],{type:'flag',index:0},ids,start+DAY*12)
    const v=historyOf(runs,[]).mistakes[0]
    expect(v).toMatchObject({streak:0,marked:2,wrong:0,reviewAt:start+DAY*13})
    expect(v.trigger?.time).toBe(start+DAY)
    expect(v.latest.time).toBe(start+DAY*8)
    expect(historyOf([...runs,once(12),once(13)],[]).mistakes[0].streak).toBe(1)
    expect(historyOf([...runs,once(13),once(17),once(30)],[]).mistakes).toEqual([])
  })
})

describe('单题草稿',()=>{
  const q=ids.get('volume-f')!
  const ans={response:'9π',paperWork:false,flag:true}
  test('只保留一份最新草稿，提交后作答入库并清空草稿，迟到的更新不能复活草稿',async()=>{
    const a=new RoomDB(crypto.randomUUID())
    try{
      await a.setNote(2,'question',q.id,n=>n.text='一条笔记')
      const draft=await a.single(2,q,undefined,ans)
      const copy=await exportBackup(a)
      expect(copy.runs).toHaveLength(0)
      expect(copy.notes[0]).toMatchObject({text:'一条笔记',pending:ans})
      const live=await a.single(2,q,draft.token,ans,'测试题')
      await expect(a.single(2,q,draft.token,ans,'重复提交')).rejects.toThrow(/其他页面/)
      await expect(a.single(2,q,draft.token,ans)).rejects.toThrow(/其他页面/)
      const state=await exportBackup(a)
      expect(state.notes[0].pending).toBeUndefined()
      expect(state.notes[0].text).toBe('一条笔记')
      expect(live.run?.items[0].earned).toBe(q.points)
      expect(state.runs).toHaveLength(1)
    }finally{await a.delete()}
  })
  test('不同标签同时提交同一份草稿，至多产生一条记录',async()=>{
    const a=new RoomDB(crypto.randomUUID())
    try{
      const result=await Promise.allSettled([a.single(2,q,undefined,ans,'第一次'),a.single(2,q,undefined,ans,'第二次')])
      expect(result.filter(x=>x.status==='rejected')).toHaveLength(1)
      expect(await a.runs.count()).toBe(1)
    }finally{await a.delete()}
  })
})
