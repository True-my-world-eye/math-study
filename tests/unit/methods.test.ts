import {readFileSync,existsSync} from 'node:fs'
import {test,expect} from 'vitest'
import {type Question,tracks} from '../../src/core/model'
import {dataFor,methodList,topicIndex} from '../../src/core/library'
import {methodsFor,exercisesOf,methodPapers,methodChapter,progressOf,relatedMethods,methodMatches} from '../../src/core/methods'
import {selectBank,type Selection} from '../../src/core/select'
import {indexContent,lookup} from '../../src/core/search'
import {makeRun,reduceRun,stepPoints,validRubric,asEntry} from '../../src/core/run'
import {freshProfile,historyOf} from '../../src/core/history'
import {checkBackup,paperCode,parseCode,verifyPaper} from '../../src/core/exchange'

const h=historyOf([],[])
const filter:Selection={subject:'',chapter:'',topic:'',source:'method',kind:'',status:'',from:'',until:'',query:''}
test('覆盖 27 章，每组 3 道原创题，建议分值与自拟卷分值一致',()=>{
  expect(new Set(methodList.map(methodChapter)).size).toBe(27)
  expect(new Set(methodList.flatMap(m=>m.items)).size).toBe(234)
  for(const m of methodList){
    const rows=exercisesOf(m)
    expect(rows.map(q=>q.focus?.stage)).toEqual([0,1,2])
    for(const q of rows){
      expect(q.focus?.method).toBe(m.id)
      expect(stepPoints(q)).toEqual(q.focus!.credits)
      expect(stepPoints(q,4.5)).toEqual([])
      expect(stepPoints(q,Infinity)).toEqual([])
      for(let t=1;t<=150;t++){
        const weights=stepPoints(q,t)
        if(q.steps.length>t){
          if(weights.length)throw Error(q.id+' 分值太少时仅允许总评')
        }else if(Math.min(...weights)<1||!validRubric(q,t,t,weights))throw Error(q.id+' 分配错误 '+t)
      }
    }
  }
})
for(const t of tracks){
  test('数'+t+' 专题在考点、章节、题库、搜索、同卷码中的范围一致',()=>{
    const methods=methodsFor(t)
    const data=dataFor(t,[],[],[])
    const index=indexContent(data)
    const bank=selectBank(data,h,filter)
    expect(bank.length).toBe(({1:219,2:129,3:174})[t])
    expect(selectBank(data,h,{...filter,source:'basic'})).toHaveLength(data.topics.length*3)
    expect(data.chapters.map(c=>c.id).filter(id=>!relatedMethods(t,id).length)).toEqual([])
    expect(data.topics.filter(p=>!relatedMethods(t,p.chapter,p.id).length)).toEqual([])
    const order=methods.map(methodChapter)
    expect(order).toEqual(order.slice().sort())
    expect(bank.every(q=>q.focus&&q.kind==='written'&&!q.paper)).toBe(true)
    expect(new Set(bank.map(q=>q.id))).toEqual(new Set(methods.flatMap(m=>m.items)))
    for(const m of methods){
      expect(m.topics.every(id=>data.topicsMap.has(id)&&relatedMethods(t,topicIndex.get(id)!.chapter,id).includes(m))).toBe(true)
      expect(lookup(index,m.title,'练习')[0]?.path).toBe('/methods/'+m.id)
      const r=makeRun(t,'custom',m.title,exercisesOf(m).map(asEntry),28)
      const parsed=parseCode(paperCode(r))
      expect(parsed.items).toEqual(exercisesOf(m).map(asEntry))
      expect(()=>verifyPaper(parsed,data.byId,[])).not.toThrow()
      const extra=exercisesOf(m)[0].focus!.related[0]
      expect(selectBank(data,h,{...filter,topic:extra}).some(q=>q.id===m.items[0])).toBe(true)
    }
  })
  test.skipIf(!existsSync('.local/site/papers/'+t+'.json'))('数'+t+' 关联真题按年份去重且尊重全部保留规则',()=>{
    const qs:Question[]=JSON.parse(readFileSync('.local/site/papers/'+t+'.json','utf8'))
    const data=dataFor(t,qs,[],[2027,2025,2023])
    const hidden=dataFor(t,qs,[],data.years)
    const ids=new Set(data.bank.map(q=>q.id))
    let n=0
    for(const m of methodsFor(t)){
      const rows=methodPapers(m,data)
      n+=rows.length
      expect(new Set(rows.map(q=>q.paper!.year)).size).toBe(rows.length)
      expect(rows.every(q=>q.paper&&!data.reserved.includes(q.paper.year)&&q.kind==='written'&&ids.has(q.id))).toBe(true)
      expect(methodPapers(m,hidden)).toEqual([])
    }
    expect(n).toBeGreaterThan(45)
  })
}
test('专题评分、复习进度与备份拒绝超限分步成绩',()=>{
  const m=methodList[0],q=exercisesOf(m)[0]
  const {byId}=dataFor(2,[],[],[])
  const r=makeRun(2,'practice','专题练习',exercisesOf(m).map(asEntry))
  const w=reduceRun(reduceRun(r,{type:'paperWork',index:0},byId),{type:'reveal',index:0},byId)
  const points=stepPoints(q)
  points[0]--
  const v=reduceRun(w,{type:'grade',index:0,value:11,rubric:points},byId)
  const hist=historyOf([v],[])
  expect(progressOf(m,hist)).toMatchObject({reviewed:1,retry:[q.id],full:0,fresh:m.items.slice(1)})
  expect(methodMatches(m,hist,'retry','')).toBe(true)
  expect(methodMatches(m,hist,'full','')).toBe(false)
  const max=stepPoints(q)
  max[0]++;max[1]-=2
  expect(()=>reduceRun(w,{type:'grade',index:0,value:11,rubric:max},byId)).toThrow(/分步/)
  const backup={format:'kaoyan-math-1',exported:Date.now(),runs:[v],notes:[],profiles:[freshProfile(2)]}
  expect(checkBackup(backup).runs[0].items[0].rubric).toEqual(points)
  v.items[0].rubric=max
  expect(()=>checkBackup(backup)).toThrow()
})
