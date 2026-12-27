import {describe,it,expect} from 'vitest'
import {existsSync,readFileSync} from 'node:fs'
import {dataFor,topicIndex} from '../../src/core/library'
import {type Question,type Book,tracks,inTrack} from '../../src/core/model'
import {inLabs,labs} from '../../src/labs/catalog'
import {lookup,indexContent,rememberOpening,recentRows} from '../../src/core/search'
import {getIndex,exerciseUrl,itemLocation} from '../../src/core/drill'
import {bookLinks,pageParts,pageKey,sectionPair,bookToc} from '../../src/core/books'
const personal=existsSync('.local/site/books/catalog.json')&&existsSync('.local/site/papers/2.json')
describe('finding lessons and tools',()=>{
  it('assigns unique lab ids and real topics',()=>{
    expect(new Set(labs.map(v=>v.id)).size).toBe(labs.length)
    for(const l of labs)for(const id of l.topics)expect(topicIndex.has(id),id).toBe(true)
  })
  for(const n of tracks)it('offers only appropriate experiments on track '+n,()=>{
    expect(inLabs(n).every(l=>inTrack(l.first,n))).toBe(true)
    expect(inLabs(n).some(l=>l.subject==='p')).toBe(n!==2)
    expect(inLabs(n).some(l=>l.id==='supply')).toBe(n===3)
    expect(inLabs(n).some(l=>l.id==='gauss')).toBe(n===1)
  })
  it('gives priority to names and aliases over body text',()=>{
    const data=dataFor(2,[],[],[])
    const rows=indexContent(data)
    expect(lookup(rows,'等价无穷小','全部')[0].path).toBe('/topic/equivalent')
    expect(lookup(rows,'卷积','全部')).toHaveLength(0)
    expect(lookup(rows,'行列式','实验').some(x=>x.path==='/lab/matrix')).toBe(true)
    expect(lookup(rows,'抵消','考点').some(x=>x.path==='/topic/equivalent')).toBe(true)
  })
  it('keeps a stable resource key for book notes',()=>{
    expect(pageParts(pageKey('wu27',177))).toEqual(['wu27',177])
  })
})
describe.skipIf(!personal)('local reading and search',()=>{
  const books=personal?JSON.parse(readFileSync('.local/site/books/catalog.json','utf-8')) as Book[]:[]
  const qs=personal?JSON.parse(readFileSync('.local/site/papers/2.json','utf-8')) as Question[]:[]
  it('all links and bookmarks fall inside their own file',()=>{
    for(const tp of topicIndex.values())for(const {b,n} of bookLinks(books,tp.chapter,tp)){
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(b.count)
    }
    for(const b of books)for(const [,,n] of bookToc(b)){
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(b.count)
    }
  })
  it('links chapters in 660 and selected problems both ways',()=>{
    const drill=books.find(b=>b.id==='drill')!,select=books.find(b=>b.id==='select')!
    for(const b of [drill,select])for(const [,s,n] of b.toc.filter(([k])=>k===(b===drill?2:1)).slice(b===drill?0:1)){
      const pair=sectionPair(b,n)!
      expect(pair.n,s).toBeGreaterThan(n)
      expect(sectionPair(b,pair.n)?.n,s).toBe(n)
    }
    expect(topicIndex.get('equivalent')?.page).toBe(40)
  })
  it('resolves all 460 question starts and answer starts without exposing a stale guide',()=>{
    const index=getIndex(books)!
    expect(getIndex([])).toBeUndefined()
    expect(index.items).toHaveLength(460)
    expect(new Set(index.selected.map(v=>v.no)).size).toBe(101)
    for(const v of index.items){
      expect(itemLocation(index,v.question.page,v.no).mark).toBe(v.question)
      expect(itemLocation(index,v.answer.page,v.no).mark).toBe(v.answer)
      expect(exerciseUrl(v)).toMatch(/^\/book\/drill\/\d+\?q=\d+$/)
      expect(v.kind).toBe(v.no<=210?'填空':'选择')
      expect(v.question.page).toBeGreaterThanOrEqual(16)
      expect(v.question.page).toBeLessThanOrEqual(167)
      expect(v.answer.page).toBeGreaterThanOrEqual(170)
      expect(v.answer.page).toBeLessThanOrEqual(344)
    }
    expect(itemLocation(index,345,460).active?.no).toBe(460)
    expect(itemLocation(index,345,460).mark).toBeUndefined()
    expect(itemLocation(index,345,1).active).toBeUndefined()
    expect(index.items[61].chapter).toBe('c03')
    expect(index.items[60].chapter).toBe('c02')
    expect(exerciseUrl(index.items[458],true,true)).toBe('/book/drill/344?q=459&list=picked')
    const rows=indexContent(dataFor(2,qs,books,[]))
    for(const q of ['660 459','660题第459题','660-459','660/459'])expect(lookup(rows,q,'教材')[0].path).toBe('/book/drill/167?q=459')
    expect(lookup(rows,'660-1','教材')).toHaveLength(1)
  })
  it('distinguishes the first problem from 10–19 and respects the active paper',()=>{
    const rows=indexContent(dataFor(2,qs,books,[]))
    for(const q of ['2025-1','2025/01','2025年 第1题','2025 1','2025 年 数学二真题第 1 题','数二 ２０２５－０１']){
      expect(lookup(rows,q,'真题').map(h=>h.path),q).toEqual(['/question/p2-2025-01'])
    }
    expect(lookup(rows,'数一 2025-1','真题')).toHaveLength(0)
    expect(lookup(rows,'1988-6','真题')[0].path).toBe('/question/p2-1988-06')
  })
  it('keeps recent results inside the active and unreserved content',()=>{
    const all=indexContent(dataFor(2,qs,books,[]))
    rememberOpening(2,'/question/p2-2026-01')
    rememberOpening(2,'/topic/equivalent')
    rememberOpening(2,'/question/p2-2026-01')
    rememberOpening(2,'/run/testing')
    expect(recentRows(all,2).map(r=>r.path)).toEqual(['/question/p2-2026-01','/topic/equivalent'])
    expect(recentRows(indexContent(dataFor(2,qs,books,[2026])),2).map(r=>r.path)).toEqual(['/topic/equivalent'])
    expect(recentRows(all,1)).toEqual([])
  })
  it('finds one specific year and question, excluding reserved years and notes on them',()=>{
    const match=lookup(indexContent(dataFor(2,qs,books,[])),'2026 年第 17 题','真题')
    expect(match[0].path).toBe('/question/p2-2026-17')
    const locked=indexContent(dataFor(2,qs,books,[2026]),[{key:'',track:2,id:'p2-2026-17',kind:'question',updated:1,text:'敏感笔记'}])
    expect(locked.some(r=>r.path.includes('p2-2026')||r.path==='/paper/2026')).toBe(false)
    expect(lookup(locked,'敏感笔记','笔记')).toHaveLength(0)
  })
})
