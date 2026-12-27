import {existsSync,readFileSync} from 'node:fs'
import {describe,it,expect} from 'vitest'
import {getIndex,itemLocation,drillUrl,exerciseUrl} from '../../src/core/drill'
import {bookIds,drillBlocks,drillId,validDrillId} from '../../src/core/volumes'
import {clipList,fitColumns,type Clip,type PageWindows} from '../../src/core/windows'
import {dataFor,bindBookTopics,type BookTopics} from '../../src/core/library'
import {practice,filterCards,filteredUrl,backToTopics,tagTitle} from '../../src/core/practice'
import {foundationTitles} from '../../src/core/foundations'
import {checkBackup} from '../../src/core/exchange'
import {keyOf,freshProfile,type Note} from '../../src/core/history'
import {resolveNote} from '../../src/core/review'
import {indexContent,lookup} from '../../src/core/search'
import {type Book,tracks,type Track} from '../../src/core/model'

const root='.local/site/books/'
const read=<T,>(path:string):T=>JSON.parse(readFileSync(path,'utf8'))
const base=existsSync(root+'catalog.json')?read<Book[]>(root+'catalog.json'):[]
const active=base.some(v=>v.id==='j3q')
const table=read<BookTopics>('.generated/book-topics.json')
const books=bindBookTopics(base,table)
const stage=(t:Track)=>dataFor(t,[],books,[])
const note=(t:Track,id:string):Note=>({track:t,id,kind:'drill',key:keyOf(t,'drill',id),read:true,text:'下一步用保号性',updated:Date.now()})
const backup=(t:Track,id:string)=>checkBackup({format:'kaoyan-math-1',exported:Date.now(),runs:[],profiles:[freshProfile(t)],notes:[note(t,id)]})

describe('教材题号与自适应题图',()=>{
  it.each(tracks)('数%d 的 660 个题号连续，备份兼容原数字编号，不混用分册',t=>{
    let no=1
    const ids=new Set<string>()
    for(const [book,start,end] of drillBlocks[t]){
      expect(bookIds).toContain(book)
      expect(start).toBe(no)
      for(;no<=end;no++){
        const id=drillId(book,no)
        expect(validDrillId(t,id)).toBe(true)
        ids.add(id)
        if(book!=='drill')for(const alt of tracks)if(alt!==t)expect(validDrillId(alt,id)).toBe(false)
      }
      expect(()=>backup(t,drillId(book,end))).not.toThrow()
      for(const id of [drillId(book,end+1),drillId(book,start-1),book+'-0'+start,book+'-'+start+'-1']){
        expect(()=>backup(t,id)).toThrow()
      }
    }
    expect(ids.size).toBe(660)
    expect(()=>backup(t,'460')).not.toThrow()
    expect(()=>backup(t,'461')).toThrow()
  })
  it('矩形短题只收窄左右空白，宽题和分段切片保留原边界',()=>{
    const c:Clip=[4,30,560,1630,680,1800,2700]
    const grid=new Uint8ClampedArray(800*2*4).fill(255)
    expect(fitColumns(c,grid,800,2)).toBe(c)
    grid[200*4+1]=40
    grid[1180*4]=10
    const [,x,top,r,bot]=fitColumns(c,grid,800,2)
    expect([top,bot]).toEqual([560,680])
    expect(x).toBeGreaterThan(30)
    expect(x).toBeLessThan(430)
    expect(r).toBeLessThan(1630)
    expect(r).toBeGreaterThan(790)
    const stair:Clip=[...c,110,560,570,500,630,680]
    expect(fitColumns(stair,grid,800,2)).toBe(stair)
    grid[0]=grid[799*4]=0
    expect(fitColumns(c,grid,800,2)).toBe(c)
  })
  it('保留原书题号和 12068 条教学习题关联',()=>{
    expect(Object.keys(table).length).toBe(9)
    expect(Object.values(table).flatMap(v=>v.tags).length).toBe(5387)
    expect(Object.values(table).flatMap(v=>v.tags.flat()).length).toBe(12068)
  })
})

describe.runIf(active)('本机三套 660 的原页、解析及两套教材的考点筛选',()=>{
  it.each(tracks)('数%d 全部单题视图、原页锚点和解析续页能相互定位',t=>{
    const d=stage(t),index=getIndex(d.books,t)!
    expect(index.byId.size).toBe(660)
    expect(index.byNo.size).toBe(660)
    expect(index.quizzes).toHaveLength(t===3?6:0)
    expect(index.selected).toHaveLength(t===2?101:0)
    const files=new Map<Book,PageWindows>()
    for(const v of index.items){
      expect(v.track).toEqual(t)
      expect(index.byId.get(v.id)).toBe(v)
      expect(index.byNo.get(v.no)).toBe(v)
      expect(d.subjects).toContain(v.subject)
      expect(d.chapters.some(c=>c.id===v.chapter)).toBe(true)
      expect(drillUrl(v)).toBe('/drill/'+v.q.id+'-'+v.no)
      for(const answer of [false,true]){
        const b=answer?v.a:v.q
        if(!files.has(b))files.set(b,read<PageWindows>(root+b.id+'/windows.json'))
        const clips=clipList(files.get(b)!,b,v,answer)
        const mark=answer?v.answer:v.question
        expect(exerciseUrl(v,answer)).toBe('/book/'+b.id+'/'+mark.page+'?q='+v.no)
        if(!answer)expect(clips.length).toBe(1)
        for(const [j,c] of clips.entries()){
          const loc=itemLocation(index,c[0],v.no,b.id)
          expect(c[0]).toBe(mark.page+j)
          expect(loc.active,v.id+' '+c[0]).toBe(v)
          expect(loc.answer).toBe(answer)
          expect(loc.mark).toBe(j?undefined:mark)
        }
      }
    }
    const sample=index.items.at(-1)!
    const notes=note(t,sample.id)
    expect(resolveNote(notes,d).path).toBe(drillUrl(sample))
    const entries=indexContent(d,[notes])
    expect(lookup(entries,'660-660','教材')[0].path).toBe(drillUrl(sample))
    expect(lookup(entries,notes.text!,'笔记')[0].path).toBe(drillUrl(sample))
  })
  it.each(tracks)('数%d 主考、次考、预备知识、练习状态与筛选结果翻页使用同一份题号',t=>{
    const d=stage(t),index=practice(d),nothing=()=>undefined
    const [size,tags,formal]=[[1959,4408,243],[1607,3575,151],[1821,4085,203]][t-1]
    expect(index.cards.length).toBe(size)
    expect(index.byPath.size).toBe(size)
    expect(index.cards.flatMap(card=>card.tags).length).toBe(tags)
    expect(index.byTag.size).toBe(formal+18)
    for(const key of foundationTitles.keys())expect(index.byTag.has(key),key).toBe(true)
    for(const [key,list] of index.byTag){
      expect(tagTitle(key)).toBeTruthy()
      expect(list.every(v=>v.tags.includes(key))).toBe(true)
      const chapter=d.topicsMap.get(key)?.chapter??'pre'
      const rows=new Set(index.byChapter.get(chapter))
      expect(list.every(v=>rows.has(v))).toBe(true)
    }
    for(const rows of index.byChapter.values())expect(new Set(rows).size).toEqual(rows.length)
    const params=new URLSearchParams('source=j&show=todo&page=2')
    const first=filterCards(d,params,nothing).list[0]
    const noted=(_:string,id:string)=>id===first.id?note(t,first.id):undefined
    expect(filterCards(d,params,nothing).list).toHaveLength(660)
    expect(filterCards(d,params,noted).list).toHaveLength(659)
    expect(filterCards(d,params,noted,first).list[0]).toBe(first)
    for(const mode of ['memo','read']){
      params.set('show',mode)
      expect(filterCards(d,params,noted).list).toEqual([first])
    }
    const p=new URLSearchParams('topic=equivalent&main=1&find=等价&page=3')
    const hit=filterCards(d,p,nothing).list
    expect(hit.length).toBeGreaterThan(0)
    expect(hit.every(v=>v.tags[0]==='equivalent')).toBe(true)
    const stored=new URLSearchParams(filteredUrl(hit[0],p).split('?')[1])
    expect(stored.get('page')).toBeNull()
    expect(stored.get('from')).toEqual('topics')
    expect(backToTopics(stored,36)).toEqual('/books/topics?'+p)
  })
  it('版本和题号数量不符、标记错页、离线缺卷各自降级，不跨卷错配',()=>{
    expect(getIndex(books)?.items.length).toBe(460)
    const broken=structuredClone(base)
    broken.find(b=>b.id==='j1p')!.shelf!.practice!.positions[0][0]=0
    expect(getIndex(broken,1)!.items.length).toBe(510)
    expect(getIndex(books.filter(v=>v.id!=='j3a'),3)).toBeUndefined()
    const sample=base.find(v=>v.id==='j2l')!
    const entry=table.j2l
    for(const invalid of [{...entry,hash:'old'},{...entry,tags:entry.tags.slice(1)},{...entry,tags:[[],...entry.tags.slice(1)]}]){
      expect(bindBookTopics([sample],{j2l:invalid})[0].tags).toBeUndefined()
    }
    const v=getIndex(books,3)!.byNo.get(660)!
    const windows=read<PageWindows>(root+'j3a/windows.json')
    expect(()=>clipList(windows,v.q,v,true)).toThrow()
    windows.clips.a[659]=[]
    expect(()=>clipList(windows,v.a,v,true)).toThrow()
    const index=practice(dataFor(3,[],base,[]))
    expect(index.cards.length).toBe(0)
    expect(index.byPath.size).toBe(1821)
  })
})
