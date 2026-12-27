import {readFileSync,existsSync} from 'node:fs'
import {describe,expect,test} from 'vitest'
import {type Question,tracks,inTrack} from '../../src/core/model'
import {distribution,exportDistribution,type DistributionQuery} from '../../src/core/distribution'
import {dataFor,hasTopic,qText,belongsToChapter,topicIds,topicIndex,match,isExtended} from '../../src/core/library'
import {selectBank,type Selection} from '../../src/core/select'
import {historyOf} from '../../src/core/history'
import {nextVariant,pointsSum} from '../../src/core/run'

const trackQuery:DistributionQuery={years:'10',kind:'',recall:false,subject:'',chapter:''}
const empty:Selection={query:'',status:'',subject:'',source:'annual',from:'',until:'',chapter:'',topic:'',kind:''}
const h=historyOf([],[])
const json=(f:string)=>JSON.parse(readFileSync(f,'utf-8'))
const main=json('content/annual-topics.json') as Record<string,string[]>
const links=json('content/annual-links.json') as Record<string,string[]>

test('题号、主考点与跨章节索引一致，关联考点全部在本卷范围内',()=>{
  expect(Object.keys(main)).toHaveLength(123)
  expect(Object.values(main).flat()).toHaveLength(3130)
  expect(Object.keys(links).length).toBeGreaterThan(2300)
  for(const [k,topics] of Object.entries(main)){
    topics.forEach((tp,i)=>{
      const n=Number(k[0]) as 1|2|3
      const id='p'+k+'-'+String(i+1).padStart(2,'0')
      const all=[tp,...(links[id]??[])]
      const c=topicIndex.get(tp)!
      expect(c,id).toBeDefined()
      expect(new Set(all).size,id).toEqual(all.length)
      for(const name of all.slice(1)){
        expect(inTrack(topicIndex.get(name)!,n),id).toBe(true)
        expect(topicIndex.get(name)!.chapter[0],id).toBe(c.chapter[0])
      }
    })
  }
  for(const id of Object.keys(links))expect(main[id.slice(1,7)]?.[+id.slice(-2)-1],id).toBeDefined()
})

describe.skipIf(!existsSync('.local/site/papers/1.json'))('基于本机真题的分布统计',()=>{
  for(const t of tracks){
    test('数学'+t+' · 整年、章节、考点三层的总分一致，隐藏锁定年份与存疑题',()=>{
      const qs=json('.local/site/papers/'+t+'.json') as Question[]
      const data=dataFor(t,qs,[],[])
      for(const q of qs){
        expect(q.topic).toBe(main[t+'-'+q.paper!.year][q.paper!.no-1])
        expect(q.paper?.related).toEqual(links[q.id])
        if(q.paper?.debated){expect(q.paper.correction).toBeTruthy();expect(q.answer).toBeUndefined();expect(data.bank).not.toContain(q)}
      }
      const ten=distribution(data,trackQuery)
      expect(ten.qs.length).toBe(224)
      expect(pointsSum(ten.qs)).toBe(1500)
      const hide=dataFor(t,qs,[],[2024,2025,2001])
      for(const years of ['5','10','all'] as const){
        for(const kind of ['','choice','fill','written'] as const){
          const query={...trackQuery,years,kind,recall:true}
          const result=distribution(hide,query)
          const all=result.qs
          expect(result.years[0]).toBe(2027)
          expect(result.locked).toBe(years==='all'?3:2)
          expect(all.some(q=>isExtended(q)||hide.reserved.includes(q.paper!.year))).toBe(false)
          const selected=selectBank(hide,h,{...empty,kind,from:String(result.from)})
          expect(new Set(all)).toEqual(new Set(selected))
          expect(new Set(result.rows.flatMap(r=>r.items))).toEqual(new Set(all))
          expect(result.rows.reduce((n,r)=>n+r.score,0)).toBe(pointsSum(all))
          for(const r of result.rows){
            const details=distribution(hide,{...query,chapter:r.id})
            expect(details.rows.reduce((n,row)=>n+row.score,0)).toBe(r.score)
            expect(r.cells.flat().length).toBe(r.items.length)
          }
        }
      }
      const csv=exportDistribution(ten,'score','卷别')
      expect(csv.startsWith('\ufeff"卷别（分）"')).toBe(true)
      expect(csv.trim().split('\r\n').at(-1)).toBe('"全部","10","1500"'+',"150"'.repeat(10))
    })
  }
  test('综合题能在两个章节检索，变式不再重复同一题',()=>{
    const qs=json('.local/site/papers/2.json') as Question[]
    const d=dataFor(2,qs,[],[])
    const q=d.byId.get('p2-2026-20')!
    expect(topicIds(q)).toEqual(['volume','improper','concavity'])
    expect(match(qText(q),'凹凸性')).toBe(true)
    for(const id of topicIds(q)){
      const chapter=topicIndex.get(id)!.chapter
      expect(belongsToChapter(q,chapter)).toBe(true)
      expect(hasTopic(q,id)).toBe(true)
      expect(selectBank(d,h,{...empty,topic:id,chapter})).toContain(q)
      expect(selectBank(dataFor(2,qs,[],[2026]),h,{...empty,topic:id,chapter})).not.toContain(q)
    }
    const next=nextVariant(q,d.bank,new Set())!
    expect(next.id).not.toBe(q.id)
    expect(next.topic).toBe(q.topic)
    expect(next.paper).toBeTruthy()
  })
})
