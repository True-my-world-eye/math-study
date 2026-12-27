import {describe,expect,test} from 'vitest'
import {dataFor,topicIndex} from '../../src/core/library'
import {lookup,indexContent} from '../../src/core/search'
import {insightOf,insightText,readingPath} from '../../src/core/insights'

describe('推导与追问',()=>{
  test('各篇有推理、有独立问题，均能从知识库和搜索框定位',()=>{
    const prompts=new Set(),answers=new Set()
    for(const track of [1,2,3] as const){
      const d=dataFor(track,[],[],[]),rows=indexContent(d)
      const indexed=rows.filter(r=>r.path.endsWith('?section=why'))
      expect(indexed.length).toBe(d.topics.length)
      for(const t of d.topics){
        const x=insightOf(t.id)!
        prompts.add(x.question)
        answers.add(x.answer)
        expect(insightText(x).length,t.id).toBeGreaterThan(125)
        expect(x.body.length,t.id).toBeGreaterThanOrEqual(3)
        expect(lookup(rows,x.title,'考点')[0]?.path,t.id).toBe('/topic/'+t.id+'?section=why')
        expect(readingPath(t,x.title)).toBe('/topic/'+t.id+'?section=why')
        expect(readingPath(t,t.title)).toBe('/topic/'+t.id)
      }
    }
    expect(prompts.size).toBe(256)
    expect(answers.size).toBe(prompts.size)
    expect(topicIndex.size).toBe(prompts.size)
  })
  test('常规考点优先，匹配细节时只保留一次',()=>{
    const data=dataFor(2,[],[],[])
    const rows=indexContent(data)
    for(const term of ['等价无穷小','代换损失的那一项']){
      const entries=lookup(rows,term,'考点').filter(v=>v.path.startsWith('/topic/equivalent'))
      expect(entries).toHaveLength(1)
      expect(entries[0].path.includes('?section=why')).toBe(!term.startsWith('等价'))
    }
    expect(lookup(rows,'泊松概率','考点')).toEqual([])
    expect(lookup(rows,'反需求函数','考点')).toEqual([])
  })
})
