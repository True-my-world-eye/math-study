import {readFileSync} from 'node:fs'
import {describe,test,expect} from 'vitest'
import {foundationTitles,foundationUrl} from '../../src/core/foundations'
import {bridgeList} from '../../src/core/bridge'
import {bridgeScene,bridgeScenes} from '../../src/ui/explain/bridges'
import {dataFor} from '../../src/core/library'
import {indexContent,lookup} from '../../src/core/search'
import {tracks} from '../../src/core/model'
import {keyOf,freshProfile,type Note} from '../../src/core/history'
import {checkBackup} from '../../src/core/exchange'
import {resolveNote} from '../../src/core/review'
import type {ByTrack} from '../../src/core/teaching'

describe('预备课',()=>{
  test('十八讲各有独立的互动、例题与辨析',()=>{
    expect(bridgeList).toHaveLength(18)
    expect(Object.keys(bridgeScenes)).toEqual(bridgeList.map(r=>r.id))
    for(const r of bridgeList){
      expect(r.choices.filter(c=>c.correct)).toHaveLength(1)
      expect(r.steps).toHaveLength(3)
      expect(r.body).toHaveLength(2)
      expect(r.title).toEqual(foundationTitles.get(r.id))
    }
  })
  test.each(tracks)('数%d 各 18 个具体真题步骤、笔记、搜索与备份',t=>{
    const entries:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+t+'.json','utf-8'))
    const refs=Object.entries(entries).flatMap(([id,row])=>{
      const tip=row.guide.foundation
      if(!tip)return []
      expect(id.startsWith('p'+t+'-')).toBe(true)
      expect(row.guide.steps[tip.at]).toBeDefined()
      expect(tip.text.length).toBeGreaterThan(18)
      return [tip.id]
    })
    expect(refs.slice().sort()).toEqual([...foundationTitles.keys()].sort())
    const d=dataFor(t,[],[],[])
    const notes=bridgeList.map(({id},i):Note=>({id,track:t,key:keyOf(t,'foundation',id),kind:'foundation',updated:Date.now(),star:true,read:true,text:'预备课的批注'+i+'条'}))
    const backup={format:'kaoyan-math-1',exported:Date.now(),runs:[],notes,profiles:[freshProfile(t)]}
    expect(checkBackup(backup).notes).toEqual(notes)
    const n={...notes[0],id:'domain',key:keyOf(t,'foundation','domain')}
    expect(()=>checkBackup({...backup,notes:[n]})).toThrow()
    const index=indexContent(d,notes)
    for(const item of bridgeList){
      const path=foundationUrl(item.id)
      const note=notes[item.number-1]
      expect(item.links.some(k=>d.topicsMap.has(k))).toBe(true)
      expect(lookup(index,item.title,'考点').some(r=>r.path===path)).toBe(true)
      expect(lookup(index,note.text!,'笔记')[0].path).toEqual(path)
      expect(resolveNote(note,d).path).toEqual(path)
    }
  })
  test('改变方向、端点和角色时相应的量也改变',()=>{
    const text=(id:string,...values:number[])=>bridgeScene('pre-'+id).draw(...values).caption
    expect(text('logic',1,1)).toContain('结论失败')
    expect(text('logic',0,1)).toContain('不满足前提')
    expect(text('poly',3)).toContain('-40')
    expect(text('abs',4)).toContain('=7')
    expect(text('sum',3,0)).toContain('0.75')
    expect(text('sum',3,1)).toContain('0.525')
    expect(text('axis',90)).toContain('原点')
    expect(text('axis',60)).toContain('approx1')
    expect(text('mean',4)).toContain('=16')
    expect(text('count',6,0)).toContain('15')
    expect(text('count',6,1)).toContain('30')
  })
})
