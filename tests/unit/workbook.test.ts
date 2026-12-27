import {existsSync,readFileSync} from 'node:fs'
import {afterEach,describe,it,expect,vi} from 'vitest'
import {dataFor} from '../../src/core/library'
import {indexContent,lookup} from '../../src/core/search'
import {bookLinks,bookAnchors,pdfPage,printedPage} from '../../src/core/books'
import {clipList,clipCss,pageClips,type PageWindows} from '../../src/core/windows'
import {workbook,itemUrl,setsFor,workbookLocation} from '../../src/core/workbook'
import {bookIds,sectionSizes,validWorkbookId,volumes} from '../../src/core/volumes'
import {tracks,type Book} from '../../src/core/model'

const root='.local/site/books/'
const read=<T,>(file:string):T=>JSON.parse(readFileSync(file,'utf-8'))
const catalog=process.env.MATH_PREVIEW_BOOKS==='1'?'.local/preview/books/catalog.json':root+'catalog.json'
const books=existsSync(catalog)?read<Book[]>(catalog):[]
const library=books.some(b=>b.id==='z1q')
const counts={1:1299,2:947,3:1161}

describe('教材索引和离线笔记编号',()=>{
  it('每卷分章编号和可用范围都是独立的',()=>{
    expect(bookIds).toHaveLength(21)
    expect(Object.values(volumes).reduce((v,n)=>v+n)).toBe(5530)
    for(const t of tracks){
      const groups=sectionSizes[t]
      expect(Object.values(groups).reduce((v,n)=>v+n)).toBe(counts[t])
      expect(Object.keys(groups).filter(id=>id.startsWith('t'))).toHaveLength(4)
      for(const [key,last] of Object.entries(groups)){
        const prefix='z'+t+'q-'+key+'-'
        for(const no of [1,last])expect(validWorkbookId(t,prefix+no)).toBe(true)
        for(const no of [0,'01',last+1,'1/','3a'])expect(validWorkbookId(t,prefix+no)).toBe(false)
        for(const n of tracks)if(n!==t)expect(validWorkbookId(n,prefix+last)).toBe(false)
      }
    }
    expect(validWorkbookId(2,'z2q-sp04-1')).toBe(false)
    expect(validWorkbookId(3,'z3q-sc18-1')).toBe(false)
  })
  it('只用原书坐标生成矩形和分段视图',()=>{
    expect(clipCss([3,100,0,600,400,1000,1200])).toMatchObject({width:'200%',height:'300%',left:'-20%',clipPath:undefined})
    const stepped=clipCss([3,200,100,600,400,1000,1000,500,100,150,300,350,400])
    expect(stepped.clipPath).toBe('polygon(20% 10%,50% 10%,50% 15%,60% 15%,60% 40%,30% 40%,30% 35%,20% 35%)')
  })
})
describe.runIf(library)('本机书架与各卷单题阅读',()=>{
  afterEach(()=>vi.unstubAllGlobals())
  it('书面页码和 PDF 编号双向换算，跳过封面、隔页和重复扫描',()=>{
    for(const b of books){
      for(let n=1;n<=b.count;n++){
        const printed=printedPage(b,n)
        if(!printed)continue
        expect(pdfPage(b,printed),b.id+' '+n).toBe(b.id==='z3q'&&n===124?123:n)
      }
      expect(pdfPage(b,0)).toBeUndefined()
      expect(pdfPage(b,2.5)).toBeUndefined()
      expect(pdfPage(b,b.count+1)).toBeUndefined()
    }
    for(const [id,page,expected] of [['wu27',212,232],['wu26',292,304],['drill',153,undefined],['drill',155,170],['select',108,113],['z3q',120,125]] as const){
      expect(pdfPage(books.find(b=>b.id===id)!,page)).toBe(expected)
    }
  })
  it('每个教材考点都能定位到对应讲义的有效正文，只呈现当前卷种',()=>{
    const recognized=new Set<string>()
    for(const track of tracks){
      const d=dataFor(track,[],books,[])
      for(const book of d.books){
        const marks=bookAnchors(book,d.topics)
        expect(marks.map(x=>x.n)).toEqual(marks.map(x=>x.n).sort((a,b)=>a-b))
        for(const {topic,n} of marks){
          expect(topic.scope).toContain(String(track))
          expect(printedPage(book,n),book.id+' '+topic.id).toBeGreaterThan(0)
          const ref=bookLinks(d.books,topic.chapter,topic,track).find(link=>link.b===book)
          if(book.id==='zl'&&topic.id==='system-from-solutions'){
            expect(ref).toMatchObject({n:133,precise:false,related:true})
          }else{
            expect(ref?.precise).toBe(true)
            expect(!!ref?.related).toBe(false)
          }
          expect(ref?.n).toEqual(n)
          recognized.add(book.id+':'+topic.id)
        }
      }
    }
    for(const b of books.filter(b=>b.shelf?.topics)){
      for(const k of Object.keys(b.shelf!.topics!))expect(recognized.has(b.id+':'+k),b.id+' '+k).toBe(true)
    }
    const zc=books.find(b=>b.id==='zc')!
    expect(zc.shelf!.topics).toMatchObject({polar:356,elasticity:197,stokes:544,difference:407})
    expect(bookAnchors(zc,dataFor(2,[],books,[]).topics).some(v=>v.topic.id==='elasticity')).toBe(false)
  })
  it.each(tracks)('数%d 每道题的解析、题图和续页都能往返，笔记可定位',t=>{
    const d=dataFor(t,[],books,[]),w=workbook(d.books,t)!
    expect(w.items.length).toBe(counts[t])
    expect(w.byKey.size).toBe(w.items.length)
    expect(w.bySet.size).toBe(Object.keys(sectionSizes[t]).length)
    const pages=new Map([w.q,w.a].map(b=>[b,read<PageWindows>(root+b.id+'/windows.json')]))
    for(const g of w.groups)for(const id of g.chapters)expect(d.chapters.some(ch=>ch.id===id),g.id+' '+id).toBe(true)
    for(const item of w.items){
      expect(validWorkbookId(t,item.key)).toBe(true)
      for(const [b,meta] of pages){
        const spans=clipList(meta,b,item,b===w.a)
        for(const [page] of spans){
          const loc=workbookLocation(w,b.id,page,item.group.id,item.no)!
          expect(loc.active?.key,item.key+' '+page).toBe(item.key)
          expect(loc.answer).toBe(b===w.a)
          expect(printedPage(b,page)).toBeGreaterThan(0)
          expect(page===124&&b.id==='z3q').toBe(false)
        }
      }
    }
    const v=w.bySet.get('sc01')![27]
    const rows=indexContent(d,[{key:'',updated:1,kind:'workbook',id:v.key,track:t,text:'高阶小量笔记'}])
    expect(lookup(rows,'高阶小量笔记','笔记')[0].path).toBe(itemUrl(v))
    expect(lookup(rows,'强化篇 函数极限与连续 第28题','教材')[0].path).toBe(itemUrl(v))
  })
  it.each(tracks)('数%d 讲义和配套练习链接遵守卷种与章节范围',t=>{
    const d=dataFor(t,[],books,[]),w=workbook(d.books,t)!
    for(const b of d.books)if(b.shelf)expect(b.shelf.scope).toContain(String(t))
    for(const topic of d.topics){
      for(const link of bookLinks(books,topic.chapter,topic,t)){
        expect(link.n).toBeGreaterThan(0)
        expect(link.n).toBeLessThanOrEqual(link.b.count)
        if(link.b.shelf)expect(link.b.shelf.scope).toContain(String(t))
      }
      const matching=setsFor(w,topic.chapter,topic)
      expect(matching.length,topic.id).toBeGreaterThan(0)
      expect(matching.every(g=>g.chapters.includes(topic.chapter))).toBe(true)
    }
    if(t===3){
      expect(printedPage(w.q,123)).toBe(119)
      expect(printedPage(w.q,124)).toBe(119)
      expect(printedPage(w.q,125)).toBe(120)
    }
  })
  it('卷种或版本不匹配、越界或缺页都不会错误挂接，网络恢复后允许重读',async()=>{
    const w=workbook(books,2)!,v=w.items[0],id=w.q.id
    expect(workbook([w.q],2)).toBeUndefined()
    expect(workbook([w.q,w.a],1)).toBeUndefined()
    const data=read<PageWindows>(root+id+'/windows.json')
    expect(()=>clipList({...data,hash:w.a.hash},w.q,v,false)).toThrow()
    expect(()=>clipList({...data,clips:{}},w.q,v,false)).toThrow()
    const bad=structuredClone(data)
    bad.clips.bc00[0][0][3]=9999
    const fake=vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce(Response.json(bad)).mockResolvedValueOnce(Response.json(data))
    vi.stubGlobal('fetch',fake)
    await expect(pageClips(w.q,v,false)).rejects.toThrow()
    await expect(pageClips(w.q,v,false)).rejects.toThrow()
    await expect(pageClips(w.q,v,false)).resolves.toEqual(data.clips.bc00[0])
    await expect(pageClips(w.q,w.items[1],false)).resolves.toEqual(data.clips.bc00[1])
    expect(fake).toHaveBeenCalledTimes(3)
  })
})
