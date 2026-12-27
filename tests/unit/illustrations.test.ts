import {createElement} from 'react'
import {renderToStaticMarkup as html} from 'react-dom/server'
import {test,expect} from 'vitest'
import {topicIndex} from '../../src/core/library'
import {figureMatches,figureOf} from '../../src/core/figures'
import {hasConceptDemo} from '../../src/ui/ConceptDemo'
import {Rich} from '../../src/ui/Math'
import {bridgeScenes} from '../../src/ui/explain/bridges'
import {Viewer,type Collection,type Example} from '../../src/ui/explain/model'

const loaded=import.meta.glob<{examples:Collection}>('../../src/ui/explain/chapters/*.tsx',{eager:true})
const examples=new Map<string,Example>()
for(const [file,{examples:contents}] of Object.entries(loaded)){
  const ch=file.split('/').pop()!.split('.')[0]
  for(const [key,example] of Object.entries(contents)){
    if(examples.has(key)||hasConceptDemo(key)||topicIndex.get(key)?.chapter!==ch)throw Error('图解归属 '+key)
    examples.set(key,example)
  }
}
const invalid=/katex-error|(?:NaN|Infinity|undefined)|\$\{|\\(?:NaN|null)/
const rich=(s:string)=>{
  if(s.split('$').length%2!==1)throw Error(s)
  return html(createElement(Rich,{s}))
}
const detailed=new Map([...examples,...Object.entries(bridgeScenes)])
for(const [id,entry] of detailed)test('讲义互动 · '+id,()=>{
  const {controls,draw}=entry
  const view=html(createElement(Viewer,{example:entry}))
  expect(view).not.toMatch(invalid)
  expect(view).toContain('复原')
  let samples:number[][]=[[]]
  for(const c of controls){
    const units=(c.init-c.min)/c.step
    expect(units).toBeCloseTo(Math.round(units),8)
    expect(c.init).toBeGreaterThanOrEqual(c.min)
    expect(c.init).toBeLessThanOrEqual(c.max)
    const len=Math.round((c.max-c.min)/c.step)
    const options=c.buttons?c.buttons.map((_,j)=>j):[c.min,c.init,c.max,+(c.min+Math.floor(len/2)*c.step).toFixed(8)]
    samples=samples.flatMap(row=>[...new Set(options)].map(x=>[...row,x]))
  }
  const states=new Set<string>()
  for(const inputs of samples){
    const q=draw(...inputs)
    if('space'in q){
      expect(q.space.pins.length+q.space.wires.length+q.space.surfaces.length).toBeGreaterThan(0)
      for(const pt of [...q.space.pins.map(p=>p.point),...q.space.wires.flatMap(w=>w.path),...q.space.surfaces.flatMap(s=>s.grid.flat()),...q.space.extent])
        if(pt.length!==3||pt.some(x=>!Number.isFinite(x)))throw Error(id+' '+inputs+' 三维坐标异常')
    }
    const output=rich(q.caption)+rich(q.note)+('space'in q?q.desc:'board'in q?html(q.board):html(createElement('svg',null,q.plot))+html(q.legend))
    if(invalid.test(output))throw Error(id+' '+inputs+' '+output.match(/.{0,120}(katex-error|NaN|Infinity|undefined|\$\{).{0,180}/)?.[0])
    if('plot'in q&&q.point)expect(Number.isFinite(q.point(83,87))).toBe(true)
    states.add(output)
  }
  expect(states.size).toBeGreaterThan(1)
})
const at=(k:string,...args:number[])=>examples.get(k)!.draw(...args)
test('图解中的临界点与解析量',()=>{
  expect(at('implicit',0).caption).toContain('x=2')
  expect(at('implicit-system',0).caption).toContain('行列式为零')
  expect(at('implicit-system',1).caption).toContain("v'\\approx2")
  expect(at('ratio-dist',1).caption).toContain('0.5')
  expect(at('ratio-dist',2).caption).toContain('0.75')
  expect(at('geometric-prob',15,15).caption).toContain('43.75%')
  expect(at('pressure',.5,0).caption).toContain('25%')
  expect(at('pressure',.5,1).caption).toContain('50%')
  expect(at('double-improper',4,1).caption).toContain((2*Math.PI*Math.log(16)).toFixed(3))
  expect(at('binomial-series',0,6).caption).toContain('4.096')
})

test('知识库中每个考点都有一个互动图解',()=>{
  const ids=[...topicIndex.keys()]
  expect(ids.length).toBe(256)
  expect(ids.filter(k=>!examples.has(k)&&!hasConceptDemo(k))).toEqual([])
  expect(examples.size).toBe(253)
  expect(ids.filter(k=>!figureOf(k))).toEqual([])
  for(const [id,item] of examples){
    const info=figureOf(id)!
    expect(info.title).toBe(item.title)
    const frame=item.draw(...item.controls.map(c=>c.init))
    expect(info.kind).toBe('space'in frame?'space':'board'in frame?'board':'plot')
  }
  expect(figureMatches(topicIndex.get('squeeze')!,'plot','夹逼 观察半径')).toBe(true)
  expect(figureMatches(topicIndex.get('squeeze')!,'space','夹逼')).toBe(false)
  expect(figureOf('__proto__')).toBeUndefined()
})

test('抽样分布和检验的概率约定',()=>{
  expect(at('quantile',.05,3).caption).toContain('3.325835')
  expect(at('student-t',5,1).caption).toContain('2.57058')
  expect(at('test-errors',1,2).caption.match(/0\.15866/g)).toHaveLength(2)
  expect(at('test-mean',-1.8,0).caption).toContain('，拒绝')
  expect(at('test-mean',-1.8,2).caption).toContain('，不拒绝')
  expect(at('test-two',1,1).caption).toContain('0.5，')
  expect(at('test-two',5,-1).caption).toContain('<0.000001')
  for(const kind of [0,1]){
    expect(at('test-variance',1,kind).caption).toContain('，不拒绝')
    expect(at('test-variance',.05,kind).caption).toContain('，拒绝')
    expect(at('test-variance',5,kind).caption).toContain('，拒绝')
  }
})
