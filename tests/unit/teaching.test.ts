import {readFileSync} from 'node:fs'
import {describe,it,expect,vi,afterEach} from 'vitest'
import {dataFor,loadTrack,topicIndex} from '../../src/core/library'
import {classroomLink,readingOf} from '../../src/core/classroom'
import {readingPath} from '../../src/core/insights'
import {indexContent,lookup} from '../../src/core/search'
import {distribute,stepPoints,validRubric} from '../../src/core/run'
import {tracks,type Question} from '../../src/core/model'
import type {ByTrack,Attached} from '../../src/core/teaching'

const files=tracks.map(n=>JSON.parse(readFileSync('.generated/coaching-'+n+'.json','utf-8')) as ByTrack)
const entry=(id:string)=>files[Number(id[1])-1][id]
const row=(id:string)=>{
  const {version,topic,kind,points,answer}=entry(id)
  return {id,topic,points,kind,answer:answer==='-'?undefined:answer,paper:{track:Number(id[1]),stemVersion:version,q:[[1,10,10]],a:[[1,10,10]]}} as Question
}
describe('概念、前置知识与辨析',()=>{
  it('逐卷可由标题直达，跨讲解搜索结果只保留对应的一条',()=>{
    const seen=new Set<string>(),asks=new Set<string>()
    for(const n of tracks){
      const d=dataFor(n,[],[],[]),rows=indexContent(d)
      for(const t of d.topics){
        const a=readingOf(t.id)!
        expect(a.choices.filter(o=>o.correct)).toHaveLength(1)
        expect(a.choices.every(o=>o.why.length>5)).toBeTruthy()
        for(const prev of a.needs)expect(d.topicsMap.has(prev)).toBe(true)
        expect(readingPath(t,a.title),t.id).toBe(classroomLink(t.id))
        expect(lookup(rows,a.title,'考点')[0]?.path,t.id).toBe(classroomLink(t.id))
        const items=lookup(rows,t.title,'考点').filter(x=>x.path.split('?')[0]==='/topic/'+t.id)
        expect(items,t.id).toHaveLength(1)
        expect(items[0].path).toBe('/topic/'+t.id)
        seen.add(t.id)
        asks.add(a.ask)
      }
    }
    expect(seen.size).toBe(topicIndex.size)
    expect(asks.size).toBe(256)
    expect(readingOf('constructor')).toBeUndefined()
  })
})
describe('逐题解析与自评',()=>{
  afterEach(()=>{vi.unstubAllGlobals()})
  it('2006 数三第 8 题用左差商不收敛的连续反例排除左导数存在',()=>{
    const {answer,guide:g}=entry('p3-2006-08')
    expect(answer).toBe('C')
    expect(g.options!.A).toContain('振荡')
    expect(g.steps[1].body).toContain('左导数可以不存在')
    const f=(x:number)=>x<0?x*Math.sin(1/x):x
    for(const n of [1,30,500,5000]){
      const a=-1/(2*n*Math.PI+Math.PI/2),b=-1/(2*n*Math.PI+3*Math.PI/2)
      expect(f(a*a)/(a*a)).toBe(1)
      expect(f(a)/a).toBeCloseTo(-1,10)
      expect(f(b)/b).toBeCloseTo(1,10)
    }
  })
  it('同题不同卷保持解法与相应的分值，换算后能严格核对分步得分',()=>{
    for(const id of ['p1-2026-17','p2-2026-19','p3-2026-19']){
      const q=row(id)
      expect(stepPoints(q)).toEqual([])
      q.teaching=entry(id).guide
      expect(q.teaching.title).toBe(entry('p2-2026-19').guide.title)
      const raw=stepPoints(q)
      expect(raw).toEqual(q.points===10?[2,3,3,2]:[3,3,4,2])
      for(let total=4;total<=15;total++){
        const max=stepPoints(q,total)
        expect(max.reduce((a,b)=>a+b)).toBe(total)
        expect(max.every(k=>k>=1)).toBe(true)
        expect(validRubric(q,total,total,max)).toBe(true)
        const bad=max.slice()
        bad[0]++;bad[1]--
        expect(validRubric(q,total,total,bad)).toBe(false)
      }
      expect(distribute(raw,3)).toEqual([])
    }
  })
  it('完整收录的每道题具备变式、检查与解法，按题型显示选项或分步建议',()=>{
    for(const track of files)for(const [id,a] of Object.entries(track)){
      const q=row(id),g=a.guide
      expect(g.transfer,id).toHaveLength(2)
      expect(g.verify,id).toBeTruthy()
      expect(g.steps.length,id).toBeGreaterThanOrEqual(2)
      if(q.kind==='choice')expect(Object.keys(g.options!).sort(),id).toEqual(['A','B','C','D'])
      if(q.kind==='written')expect(g.steps.reduce((v,s)=>v+s.points!,0),id).toBe(q.points)
      else expect(stepPoints({...q,teaching:g})).toEqual([])
    }
  })
  it('同解不同选项时逐卷解释，数三多一问时保留首问',()=>{
    const g=(id:string)=>entry(id).guide
    for(const [a,b,rx] of [['p1-2025-04','p2-2025-05',/两次/],['p1-2022-07','p2-2022-10',/正数/]] as const){
      expect(g(a).options?.B).not.toEqual(g(b).options?.B)
      expect(g(b).options?.B).toMatch(rx)
      if(g(a).stem)expect(g(a).stem?.options?.[1]).not.toEqual(g(b).stem?.options?.[1])
    }
    expect(g('p1-2022-07').options?.B).toEqual(g('p3-2022-07').options?.B)
    if(g('p1-2007-19').stem){
      expect(g('p1-2007-19').stem?.paragraphs).toHaveLength(1)
      expect(g('p3-2007-19').stem?.paragraphs).toHaveLength(3)
    }
  })
  it('向量组选项补充只用于缺行的两个版本，不带题解或得分标记',()=>{
    for(const id of ['p1-2012-05','p2-2012-07']){
      const supplement=entry(id).guide.supplement!
      expect(supplement.source).toContain('数三')
      expect(supplement.lines.map(s=>s[0])).toEqual(['A','B','C','D'])
      expect(supplement.lines.join('')).not.toMatch(/正确|错误|答案|排除|选择|分值/)
    }
    expect(entry('p3-2012-05').guide.supplement).toBeUndefined()
  })
  it('题面版本、题型、分值、选项或标签有变化时，保留扫描件且不加载错解',async()=>{
    const id='p2-2026-07'
    const attach=async(override:Partial<Attached>|null)=>{
      vi.stubGlobal('fetch',vi.fn(async(url:string)=>{
        if(url.endsWith('guide.json'))return override?Response.json({[id]:{...entry(id),...override}}):new Response(null,{status:404})
        return Response.json([row(id)])
      }))
      return (await loadTrack(2))[0]
    }
    for(const invalid of [null,{version:'x'},{kind:'fill'},{answer:'A'},{points:1},{topic:'polar'}]){
      const q=await attach(invalid)
      expect(q.paper?.a.length).toBe(1)
      expect(q.teaching).toBeUndefined()
    }
    const q=await attach({})
    expect(q.teaching?.verify).toBe(entry(id).guide.verify)
  })
})

it('数二的解法不依赖无穷级数，求高阶导数可以只用有限展开与递推',()=>{
  for(const [id,{guide}] of Object.entries(files[1])){
    const body=[guide.cue,guide.setup,...guide.steps.map(v=>v.body)].join(' ')
    expect(body,id).not.toMatch(/幂级数|无穷级数|\\sum_\{[^}]*\}\^\{?\\infty/)
  }
  expect(entry('p2-2027-14').guide.setup).toContain('n-1')
  expect(entry('p2-2010-11').guide.steps[0].body).toContain('A_{k+1}')
  expect(entry('p2-2000-13').guide.steps[0].body).toContain('\\binom')
})

it('新题型七套卷的解答题均有另一种切入点，推导遵守原题的定义域',()=>{
  for(const n of tracks){
    const ids=Object.keys(files[n-1]).filter(k=>Number(k.slice(3,7))>=2021&&entry(k).kind==='written')
    expect(ids).toHaveLength(42)
    for(const id of ids){
      const g=entry(id).guide
      expect(g.alternative,id).toBeTruthy()
      expect([g.verify,g.setup,...g.steps.map(v=>v.body)],id).not.toContain(g.alternative)
    }
  }
  const positive=entry('p1-2026-18').guide
  expect(positive.steps.at(-1)?.body).toContain('u>0')
  expect(positive.steps.at(-1)?.body).not.toContain('u\\ge0')
  expect(positive.verify).toContain('延拓')
})
