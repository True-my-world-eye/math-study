import {guidePrintPath,printSelection} from '../../src/core/guide-print'
import {readFileSync} from 'node:fs'
import {describe,it,expect} from 'vitest'
import {atlasRows,canCompare,keysOf,localComparisons,missedSteps,reviewLimits,reviewable,solutionLink,type AtlasFilter} from '../../src/core/atlas'
import type {ByTrack} from '../../src/core/teaching'
import {dataFor,topicIndex} from '../../src/core/library'
import {historyOf} from '../../src/core/history'
import {asEntry,makeRun,reduceRun,stepPoints} from '../../src/core/run'
import {tracks,type Track,type Question} from '../../src/core/model'
import {questionYear} from '../../src/core/select'
const all=tracks.map(n=>{
  const list:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+n+'.json','utf8'))
  const qs=Object.entries(list).map(([id,a])=>{
    const year=questionYear(id),no=+id.slice(-2)
    return {id,prompt:'',topic:a.topic,chapter:topicIndex.get(a.topic)!.chapter,kind:a.kind,points:a.points,scope:String(n),teaching:a.guide,
      paper:{stemVersion:a.version,track:n,year,no,label:String(no)}} as Question
  })
  return dataFor(n,qs,[],[])
})
const rows=(t:Track)=>all[t-1]
const filter:AtlasFilter={subject:'',chapter:'',topic:'',kind:'',period:'common',progress:'',year:'',show:false,query:'',sort:'',feature:''}
const freely=reviewLimits([],[])
const none=historyOf([],[])
const read=(t:Track,f:Partial<AtlasFilter>={},h=none)=>atlasRows(rows(t),h,freely,{...filter,...f},()=>false)
const pair=(t:Track,id:string)=>localComparisons(rows(t),freely).find(c=>c.id===id)!
describe('真题研读',()=>{
  it('讲义按题号读取并整组复查同题、在考和保留限制',()=>{
    for(const source of all){
      // The public source includes solution metadata but no private stems.
      // Exercise both sides of the print gate without supplying any real exam text.
      const printable=(q:Question):Question=>q.teaching!.stem?q:{...q,teaching:{...q.teaching!,stem:{paragraphs:['示例题面']}}}
      const first=printable(source.annual.find(q=>!!q.teaching?.twins?.some(id=>id[1]!==q.id[1]))!)
      const second=printable(source.annual.find(q=>q.id!==first.id)!)
      const ordered=[second,first]
      const ids=ordered.map(q=>q.id).join(',')
      const data={...source,byId:new Map(source.byId)}
      for(const q of ordered)data.byId.set(q.id,q)
      for(const q of ordered){
        const byId=new Map(data.byId)
        byId.set(q.id,{...q,teaching:{...q.teaching!,stem:undefined}})
        expect(printSelection(ids,{...data,byId},freely)).toBeUndefined()
      }
      expect(guidePrintPath(ordered)).toBe('/print/guides/'+ids)
      expect(printSelection(ids,data,freely)).toEqual(ordered)
      expect(printSelection(ids+','+first.id,data,freely)).toBeUndefined()
      expect(printSelection(first.id+',other',data,freely)).toBeUndefined()
      expect(printSelection(first.id,rows(data.track===2?1:2),freely)).toBeUndefined()
      const twin=first.teaching!.twins!.find(id=>id[1]!==first.id[1])!
      for(const id of [first.id,second.id,twin]){
        const track=+id[1] as Track
        const reserved=reviewLimits([{track,reserved:[questionYear(id)]}],[])
        expect(printSelection(ids,data,reserved)).toBeUndefined()
        const exam=makeRun(track,'mock','在考', [asEntry(rows(track).byId.get(id)!)],180)
        expect(printSelection(ids,data,reviewLimits([],[exam]))).toBeUndefined()
      }
    }
  })
  it('每个专题逐题、逐卷、逐版本验证，必需的三个跨卷比较不漂移',()=>{
    const keys=new Set<string>()
    for(const data of all){
      for(const c of localComparisons(data,freely)){
        expect(c.parts.length).toBeGreaterThan(1)
        expect(c.parts.flatMap(p=>p.keys)).toEqual(keysOf(c))
        for(const key of keysOf(c)){
          const q=rows(+key[1] as Track).byId.get(key)!
          expect(q.paper?.stemVersion).toBe(c.versions[key])
          expect(q.teaching?.comparisons?.find(a=>a.id===c.id)).toEqual(c)
        }
        keys.add(c.id)
      }
    }
    expect(keys.size).toBeGreaterThanOrEqual(163)
    const linked=new Set(all.flatMap(d=>localComparisons(d,freely).flatMap(keysOf)))
    expect(linked.size).toBeGreaterThanOrEqual(518)
    for(const data of all){
      const material=localComparisons(data,freely)
      expect(material.length).toBeGreaterThanOrEqual(80)
      // Each track's unique subject matter is taught in its own examples.
      expect(material.some(c=>c.id===['cap-flux','curvature-units','unit-price'][data.track-1])).toBe(true)
    }
    for(const n of tracks){
      expect(pair(n,'rolle-gaps')).toBeTruthy()
      expect(pair(n,'gaussian-inflection')).toBeTruthy()
      expect(pair(n,'damped-sine')).toBeTruthy()
    }
  })
  it('跨卷保留、同题版本与未交卷试题不会泄露，逐题练习与交卷后恢复可见',()=>{
    const c=pair(2,'moving-limit')
    const check=(t:Track)=>canCompare(c,rows(2),reviewLimits([{track:t,reserved:[2024]}],[]))
    expect([check(1),check(2),check(3)]).toEqual([true,false,false])
    const d=rows(2),q=d.byId.get('p2-2024-19')!,remote=rows(3).byId.get('p3-2024-19')!
    const active=makeRun(3,'paper','真题',[asEntry(remote)])
    expect(canCompare(c,d,reviewLimits([],[active]))).toBeFalsy()
    expect(canCompare(c,d,reviewLimits([],[{...active,mode:'practice'}]))).toBeTruthy()
    expect(canCompare(c,d,reviewLimits([],[{...active,state:'grading'}]))).toBeTruthy()
    const single=reviewLimits([],[makeRun(2,'mock','模拟',[asEntry(q)])])
    expect(reviewable(q,d,single)).toBeFalsy()
    expect(atlasRows(d,none,single,filter,()=>false).rows).not.toContain(q)
    const main=rows(1).byId.get('p1-2026-17')!,twin=d.byId.get('p2-2026-19')!
    expect(reviewable(twin,d,reviewLimits([],[makeRun(1,'custom','组卷',[asEntry(main)])]))).toBeFalsy()
    expect(reviewable(twin,d,reviewLimits([{track:1,reserved:[2026]}],[]))).toBeFalsy()
    expect(canCompare(c,{...d,reserved:[2024]},freely)).toBeFalsy()
  })
  it('常规、回忆与拓展分别检索，题号精确匹配，开启解法搜索才命中解答',()=>{
    expect(read(2,{query:'2024-19'}).rows.map(q=>q.id)).toEqual(['p2-2024-19'])
    expect(read(2,{query:'2024-1'}).rows.map(q=>q.id)).toEqual(['p2-2024-01'])
    expect(read(2,{query:'只填最优位置'}).rows).toHaveLength(0)
    expect(read(2,{query:'只填最优位置',show:true}).rows.map(q=>q.id)).toContain('p2-2024-19')
    for(const n of tracks){
      expect(read(n).pairs.some(c=>c.id==='stationary-border')).toBeFalsy()
      expect(read(n,{period:'recall'}).pairs.some(c=>c.id==='stationary-border')).toBeTruthy()
      expect(read(n,{period:'recall'}).rows).toHaveLength(22)
      expect(read(n,{period:'old',year:'1987'}).rows.length).toBeGreaterThan(10)
    }
  })
  it('数三旧纲附问使整组归入拓展，从数一也能按年份找到',()=>{
    for(const n of [1,3] as const){
      expect(pair(n,'shared-mean').extended).toBe(true)
      expect(read(n).pairs.some(c=>c.id==='shared-mean')).toBe(false)
      const old=read(n,{period:'old',year:'2005'})
      expect(old.years).toContain(2005)
      expect(old.pairs.some(c=>c.id==='shared-mean')).toBe(true)
    }
  })
  it.each([2,3] as const)('数%s 2012 第 19 题保留两步失分，入口准确，重答满分后从分步失分列表消失',t=>{
    const d=rows(t),q=d.byId.get('p'+t+'-2012-19')!
    const max=stepPoints(q)
    expect(max).toEqual([3,3,2,3])
    function trial(rubric:number[],at:number){
      let r=makeRun(t,'practice','对照练习',[asEntry(q)],0,2012,at)
      r=reduceRun(r,{type:'paperWork',index:0},d.byId,at+1)
      r=reduceRun(r,{type:'submit'},d.byId,at+2)
      return reduceRun(r,{type:'grade',index:0,value:rubric.reduce((a,b)=>a+b),rubric},d.byId,at+3)
    }
    const r=trial([3,1,2,0],300)
    const h=historyOf([r],[])
    const gaps=missedSteps(q,h)
    expect(gaps.map(s=>[s.j,s.earned,s.maximum])).toEqual([[1,1,3],[3,0,3]])
    expect(gaps.map(s=>s.title)).toEqual(['一阶关系','判定拐点'])
    expect(solutionLink(q.id,gaps[0].j)).toBe('/question/'+q.id+'?view=guide&step=1')
    expect(read(t,{progress:'steps'},h).rows.map(q=>q.id)).toEqual([q.id])
    expect(missedSteps(q,historyOf([r,trial(max,500)],[]))).toEqual([])
    delete r.items[0].rubric
    expect(missedSteps(q,historyOf([r],[]))).toEqual([])
  })
})
