import {test,expect} from 'vitest'
import {sources,sourceName,readSource,destinations,resolveMap,trace,upstream,statusOf} from '../../src/core/connections'
import {mapLink} from '../../src/core/map-url'
import {dataFor} from '../../src/core/library'
import {readingOf} from '../../src/core/classroom'
import {foundationTitles} from '../../src/core/foundations'
import {historyOf,keyOf,type Note} from '../../src/core/history'
import {reviewLimits} from '../../src/core/protection'
import {tracks,type Question} from '../../src/core/model'

const free=reviewLimits([],[])
const url=(goal:string,pick='',via:string[]=[],q='')=>new URLSearchParams(mapLink(goal,pick,via,q).split('?')[1])
test('三卷先修顺序、最短路径和反查链接对齐，每条路都有全新的小题',()=>{
  const seen=new Map<string,string>()
  for(const track of tracks){
    const data=dataFor(track,[],[],[])
    let count=0
    for(const {id} of data.topics){
      const order=upstream(data,id)
      expect(order.at(-1)).toBe(id)
      expect(new Set(order).size).toBe(order.length)
      for(const k of order){
        const via=trace(id,k)
        expect(resolveMap(data,free,url(id,'',via))?.current.id).toBe(k)
        expect(sources(k).every(v=>foundationTitles.has(v.from)||order.includes(v.from)&&order.indexOf(v.from)<order.indexOf(k))).toBe(true)
      }
      const edges=sources(id)
      const needs=readingOf(id)!.needs
      if(needs.length)expect(edges.map(v=>v.from)).toEqual(needs)
      else expect(edges).toHaveLength(1)
      for(const e of edges){
        count++
        const tag=id+'.'+e.from
        if(seen.has(e.ask))expect(seen.get(e.ask)).toEqual(tag)
        seen.set(e.ask,tag)
        expect(resolveMap(data,free,url(id,e.from))?.pick).toEqual(e)
        expect(destinations(data,e.from).some(t=>t.id===id)).toBe(true)
        expect(sourceName(e.from)).not.toBe('历年综合题')
        if(needs.length){
          expect(data.topicsMap.has(e.from)).toBe(true)
          expect(trace(id,e.from)).toEqual([e.from])
          expect(readSource(e.from)).toContain('/topic/')
        }else{
          expect(foundationTitles.has(e.from)).toBe(true)
          expect(readSource(e.from)).toContain('/study/basics/')
        }
      }
    }
    expect(count).toBe([390,228,312][track-1])
  }
  expect(seen.size).toBe(402)
})
test('从中间断开的路线只保留合法前缀，切换卷种不跨出范围',()=>{
  const data=dataFor(2,[],[],[])
  const view=resolveMap(data,free,url('eigen','rank',['null-basis','system-rank','event','span']))!
  expect(view.trail).toEqual(['null-basis','system-rank'])
  expect(view.pick.from).toBe('rank')
  expect(resolveMap(data,free,url('domain','bad',['pre-rat']))?.pick.from).toBe('pre-rat')
  expect(resolveMap(data,free,new URLSearchParams('chapter=l04'))?.goal.chapter).toBe('l04')
  expect(resolveMap(data,free,new URLSearchParams('chapter=p01'))?.goal.id).toBe('equivalent')
  expect(sources('__proto__')).toEqual([])
  for(const key of ['event','empirical','test-errors','__proto__','unknown'])expect(resolveMap(data,free,url(key))).toBeUndefined()
  expect(resolveMap(dataFor(3,[],[],[]),free,url('test-errors'))).toBeUndefined()
  expect(resolveMap(dataFor(1,[],[],[]),free,url('empirical'))).toBeUndefined()
})
test('保留卷、关联卷、无关题和越纲题都不能回显真题入口',()=>{
  const q={id:'p2-2026-19',topic:'hessian',paper:{track:2,year:2026,related:['partial']},teaching:{}} as Question
  const data=dataFor(2,[q],[],[])
  const req=url('hessian','',[],q.id)
  expect(resolveMap(data,free,req)?.paper).toBe(q)
  expect(resolveMap(data,free,url('domain','',[],q.id))?.paper).toBeUndefined()
  expect(resolveMap(data,reviewLimits([{track:1,reserved:[2026]}],[]),req)?.paper).toBeUndefined()
  expect(resolveMap(dataFor(2,[q],[],[2026]),free,req)?.paper).toBeUndefined()
  q.paper!.outside=true
  expect(resolveMap(data,free,req)?.paper).toBeUndefined()
})
test('先修状态只统计当前卷的读过与跨日答题，不把看过讲义算成通过',()=>{
  const data=dataFor(1,[],[],[])
  const id='eigen',r=readingOf(id)!
  const note=(kind:Note['kind'],i=id):Note=>({kind,id:i,track:1,key:keyOf(1,kind,i),updated:0})
  const check=note('check')
  const notes=[{...note('topic'),read:true},{...note('foundation','pre-poly'),read:true},check]
  const h=historyOf([],notes)
  expect(statusOf(data,h,'pre-poly')).toBe('读过预备课')
  expect(statusOf(data,h,id)).toBe('已读未测')
  check.checks={stamp:r.stamp,days:[{day:'2027-02-02',basic:-1}]}
  expect(statusOf(data,h,id,'2027-02-02')).toBe('辨析需回看')
  check.checks.days=[{day:'2027-02-02',basic:r.choices.findIndex(c=>c.correct)},
    {day:'2027-02-01',variant:r.alternate!.choices.findIndex(c=>c.correct)}]
  expect(statusOf(data,h,id,'2027-02-02')).toBe('辨析跨日通过')
  expect(statusOf(data,h,id,'2027-02-05')).toBe('辨析已到期')
  expect(statusOf(dataFor(2,[],[],[]),h,id)).toBe('辨析未测')
})
