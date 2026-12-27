import {readFileSync,existsSync} from 'node:fs'
import {describe,expect,test} from 'vitest'
import {compareNumber,numberValue} from '../../src/core/numeric'
import {asEntry,autoScore,makeRun,reduceRun} from '../../src/core/run'
import {tracks,type Question} from '../../src/core/model'
import {reproduce} from '../../scripts/replays'

const rows=readFileSync('content/annual-values.txt','utf8').trim().split('\n').map(s=>s.split(' '))
const table=new Map(rows.map(([id,v])=>[id,v]))
const count={1:164,2:134,3:143}
const active=existsSync('.local/site/papers/1.json')
const originals=tracks.flatMap(n=>active?JSON.parse(readFileSync('.local/site/papers/'+n+'.json','utf8')) as Question[]:[])
const byId=new Map(originals.map(q=>[q.id,q]))

test('四百余条单值答案均有唯一题号，三卷标签完整',()=>{
  expect(table.size).toEqual(rows.length)
  for(const t of tracks)expect(rows.filter(([id])=>id.startsWith('p'+t+'-'))).toHaveLength(count[t])
  for(const [id,v] of table){
    expect(id).toMatch(/^p[123]-(19[89]\d|20[012]\d)-\d\d$/)
    expect(numberValue(v),id).not.toBeUndefined()
  }
})
test('中文输入与常用算式均可比较，保留有歧义写法交给自评',()=>{
  const good=[
    ['p2-2026-12','（1＋2）÷6'],['p1-1988-03','12π/5'],['p1-1988-25','\\frac{24\\pi}{10}'],
    ['p3-2020-12','2π(ln(2)/2-1/6)'],['p2-2026-14','−2π'],['p2-2022-13','\\dfrac{8\\pi}{3\\sqrt{3}}'],
    ['p3-2021-11','sin(1/e)/(2e)'],['p2-2025-11','2'],['p1-2024-13','-1/π']
  ]
  for(const [id,v] of good)expect(compareNumber(v,table.get(id)!),id).toBe(true)
  expect(compareNumber('12/5',table.get('p1-1988-03')!)).toBe(false)
  expect(compareNumber('0.33333','1/3')).toBe(false)
  expect(compareNumber('2 e - 1','2*e-1')).toBe(true)
  expect(compareNumber('2e-1','0.2')).toBe(true)
  for(const v of ['0/0','2/3π','sin2pi','ln2^3','x=1','π，3','(0,1)','未算出','切线','tan(π/2)'])expect(compareNumber(v,'1'),v).toBeUndefined()
})
describe.skipIf(!active)('本机历年填空核对',()=>{
  test('三卷 783 道填空的自动和手动核对分支、同题重复收录一致',()=>{
    const seen=new Map<string,number|undefined>()
    const all=originals.filter(q=>q.kind==='fill')
    expect(all).toHaveLength(783)
    expect(all.filter(q=>!!q.answer)).toHaveLength(table.size)
    for(const q of all){
      expect(q.answer,q.id).toBe(table.get(q.id))
      const item={...asEntry(q),points:7,flag:false,response:q.answer??'1/2'}
      expect(autoScore(q,item)).toBe(q.answer?7:undefined)
      expect(autoScore(q,{...item,paperWork:true})).toBeUndefined()
      expect(autoScore(q,{...item,response:'(0,1)'})).toBeUndefined()
      expect(autoScore(q,{...item,response:''})).toBe(0)
      if(q.answer)expect(autoScore(q,{...item,response:'('+q.answer+')+1'})).toBe(0)
      const key=q.paper!.text,v=q.answer?numberValue(q.answer):undefined
      if(seen.has(key))expect(v,q.id).toBe(seen.get(key))
      seen.set(key,v)
    }
    for(const id of ['p2-1988-03','p2-2026-11','p1-2016-14','p3-2005-06'])expect(table.has(id)).toBe(false)
    expect(byId.get('p2-1988-03')?.paper?.debated).toBe(true)
    for(const id of ['p1-1988-03','p1-1988-25','p3-2020-12'])expect(byId.get(id)?.paper?.correction).toBeTruthy()
  })
  test('交卷前不评分，数值等价得分，多空与无法求值的作答均待评',()=>{
    const qs=['12','13','14','15','16','11'].map(no=>byId.get('p2-2026-'+no)!)
    const r=makeRun(2,'custom','填空专练',qs.map(asEntry))
    const input=['0.5','5','-2π','ln(8)-1','有疑问','1/2']
    for(const [i,item] of r.items.entries())item.response=input[i]
    const s=reduceRun(r,{type:'submit'},byId)
    expect(r.items.every(i=>!i.mark)).toBe(true)
    expect(s.state).toBe('grading')
    expect(s.cursor).toBe(4)
    expect(s.items.map(i=>i.earned)).toEqual([5,0,5,5,undefined,undefined])
    expect(s.items.filter(i=>i.mark==='auto')).toHaveLength(4)
  })
  test('单值真题与 38 个配套算式和积分实验互验，区分所求参数与代入检验结果',()=>{
    let count=0
    for(const [id,a] of table){
      const q=byId.get(id)!
      if(!q.replay||!['integral','scalar'].includes(q.replay.lab))continue
      count++
      let expected=numberValue(a)!
      const result=Number(reproduce(q.replay)[0])
      if(id==='p1-2026-14')expected-=Math.LN2
      if(id==='p2-2024-15')expected=1.5+expected*2/(3*Math.PI)
      if(['p2-2025-11','p3-2025-12'].includes(id))expected=Math.log(1+expected/2)
      expect(result,id).toBeCloseTo(expected,6)
    }
    expect(count).toBeGreaterThanOrEqual(38)
  })
})
