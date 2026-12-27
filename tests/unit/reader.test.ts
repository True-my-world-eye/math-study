import {describe,it,expect} from 'vitest'
import {existsSync,readFileSync} from 'node:fs'
import {dataFor,topicIndex} from '../../src/core/library'
import {type Question,type Book,tracks,inTrack} from '../../src/core/model'
import {inLabs,labs} from '../../src/labs/catalog'
import {lookup,indexContent,rememberOpening,recentRows} from '../../src/core/search'
import {outsideCourse,termKey,directTerms} from '../../src/core/term-search'
import {further} from '../../src/core/readings'
import {reviewLimits,studyView} from '../../src/core/protection'
import {makeRun} from '../../src/core/run'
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
  it('查常见写法、公式和意图时先找对应原理或指定小节',()=>{
    const rows=indexContent(dataFor(2,[],[],[]))
    const hits:Record<string,string[]>={
      equivalent:['等价无穷小替换','无穷小等价替换','等价无穷小代换'],
      'equivalent?section=concept':['等价无穷小代换条件','等价无穷小的适用条件'],
      'equivalent?section=pitfall':['等价无穷小的反例'],
      'equivalent?section=example':['无穷小等价替换例题'],
      'hospital?section=concept':['洛必达条件','洛必达使用范围'],
      newton:['牛顿莱布尼茨','牛顿–莱布尼茨公式'],
      'trig-limit':['sinx/x','sin(x)/x','x→0 sinx/x',String.raw`\lim_{x\to0}\frac{\sin x}{x}`],
      'power-limit':['(1+1/n)^n'],'lagrange-mult':['拉格朗日乘数法','拉格朗日乘子'],
      eigen:['特征值和特征向量'],'limit-rules':['极限的四则运算'],'taylor-limit':['麦克劳林公式'],
      differentiable:['连续和可导的关系'],'join-diff':['分段函数求导'],improper:['反常积分敛散性'],
      'total?section=concept':['全微分存在条件'],congruence:['惯性定律'],'multi-domain':['二元函数的连续性'],
      'small-order':['无穷大','无穷大量'],separate:['微分方程的阶','常微分方程的基本概念'],
      'mat-multiply':['矩阵线性运算','矩阵的转置','Aᵀ'],differential:['一阶微分形式不变性'],curvature:['曲率圆']
    }
    for(const [id,words] of Object.entries(hits))for(const q of words){
      expect(lookup(rows,q,'全部')[0]?.path,q).toBe('/topic/'+id)
      expect(lookup(rows,q,'公式')[0]?.path,q).toBe('/formula/'+id.split('?')[0])
    }
    for(const [q,s] of [['线代','l'],['高数','c'],['微积分','c']]){
      expect(lookup(rows,q,'全部')[0]?.path).toBe('/study?subject='+s)
      expect(lookup(rows,q,'公式')[0]?.path).toBe('/formulas?subject='+s)
    }
    expect(termKey('(1-1/n)^n')).not.toBe(termKey('(1+1/n)^n'))
    expect(lookup(rows,'特征值条件分布','考点')).toHaveLength(0)
  })
  it('超出当前卷时提示真正包含它的卷种，不把其他卷题目加进本卷',()=>{
    const results=indexContent(dataFor(2,[],[],[]))
    for(const [q,id] of [['贝叶斯公式','bayes'],['切比雪夫大数定律','lln'],['伯努利大数定律','lln'],['辛钦大数定律','lln'],['幂级数','radius']]){
      expect(outsideCourse(q,2,'全部')).toMatchObject({scope:'13',path:'/topic/'+id})
      expect(lookup(results,q,'考点').some(h=>h.topicKey===id)).toBe(false)
      expect(outsideCourse(q,2,'真题')).toBeUndefined()
      for(const t of [1,3] as const){
        expect(outsideCourse(q,t,'全部')).toBeUndefined()
        expect(lookup(indexContent(dataFor(t,[],[],[])),q,'考点')[0]?.path).toBe('/topic/'+id)
      }
    }
    expect(outsideCourse('概率统计',2,'考点')).toMatchObject({path:'/study?subject=p'})
    expect(outsideCourse('均值区间估计',3,'公式')).toMatchObject({scope:'1',path:'/formula/ci-mean'})
    expect(outsideCourse('分段函数求导',2,'考点')).toBeUndefined()
    expect(outsideCourse('2025-1',2,'全部')).toBeUndefined()
  })
  it('用完整术语理解求法、性质、判敛和辨析类问法，保持一元和多元的适用范围',()=>{
    const rows=indexContent(dataFor(2,[],[],[]))
    for(const [id,...queries] of [
      ['small-order','无穷小同阶和等价','同阶和等价无穷小的区别','等价无穷小与同阶无穷小的关系'],
      ['limit-sides','极限存在的充要条件','一元函数极限存在的条件'],
      ['block','分块矩阵乘法','矩阵分块乘法','分块矩阵的乘法'],
      ['fermat','求极值','如何求极值','极值怎么求','一元函数极值的求法'],
      ['cofactor','行列式按行展开','行列式按列展开','按列展开','余子式和代数余子式的区别'],
      ['similarity','相似矩阵的性质','矩阵相似的基本性质'],
      ['comparison-integral','反常积分判敛法','反常积分的敛散性怎么判断','广义积分审敛法'],
      ['tangent','如何求切线','求切线方程'],['monotone','怎么判断单调性'],
      ['optimization','极值与最值的区别'],['positive','如何判断正定矩阵'],
      ['differential','导数和微分的联系'],['total','多元函数的可微和可导','偏导数存在和可微的关系']
    ])for(const query of queries){
      expect(lookup(rows,query,'全部')[0]?.path.split('?')[0],query).toBe('/topic/'+id)
      expect(lookup(rows,query,'公式')[0]?.path,query).toBe('/formula/'+id)
    }
    for(const q of ['二次型标准型','二次型的标准形','二次型化标准型']){
      expect(lookup(rows,q,'考点').slice(0,2).map(v=>v.topicKey),q).toEqual(['complete-square','orth-form'])
    }
    expect(lookup(rows,'无穷小同阶和等价','全部')[0]?.detail).toContain('同阶未必等价')
    expect(lookup(rows,'极限存在的充要条件','全部')[0]?.detail).toContain('一元函数')
    expect(directTerms('二元极限存在的充要条件').map(v=>v.topic.id)).toEqual(['multi-limit'])
    expect(directTerms('矩阵相似和合同的区别').map(v=>v.topic.id)).toEqual(['similarity','congruence'])
    expect(directTerms('等价矩阵与相似矩阵的关系').map(v=>v.topic.id)).toEqual(['elementary','similarity'])
    for(const query of ['可微和可导','可导性与可微性有什么区别','可微vs可导','可微和可导的关系']){
      const [one,multi]=lookup(rows,query,'全部')
      expect(one,query).toMatchObject({path:'/topic/differentiable?section=concept',detail:expect.stringContaining('一元函数')})
      expect(multi,query).toMatchObject({path:'/topic/total?section=concept',detail:expect.stringContaining('偏导都存在未必可微')})
    }
    expect(directTerms('可微的定义').map(v=>v.topic.id)).toEqual(['differential','total'])
    expect(directTerms('一元函数可导和可微的关系').map(v=>v.topic.id)).toEqual(['differentiable'])
    for(const [q,id] of [['正项级数判敛法','series-compare'],['独立和互斥的区别','independent-event'],['独立和不相关的关系','correlation']]){
      expect(outsideCourse(q,2,'全部'),q).toMatchObject({scope:'13'})
      expect(directTerms(q)[0]?.topic.id,q).toBe(id)
      expect(lookup(rows,q,'考点').some(v=>v.topicKey===id)).toBe(false)
    }
    for(const word of ['矩阵和可微','可导和条件概率','求迹的东西','求和','求导错题','-1/x求导','2025-1','数二2025年第1题','660-11'])
      expect(directTerms(word),word).toEqual([])
  })
  it('以讲义为首选，查课程来源时仍能打开对应的拓展条目',()=>{
    for(const t of tracks){
      const data=dataFor(t,[],[],[])
      const rows=indexContent(data)
      for(const topic of data.topics){
        expect(lookup(rows,topic.title,'全部')[0]?.path.split('?')[0],topic.title).toBe('/topic/'+topic.id)
      }
      for(const r of further){
        const available=r.topics.some(id=>data.topicsMap.has(id))
        if(!available)continue
        const q=lookup(rows,r.title,'全部')
        expect(q[0]?.path,r.title).toMatch(/^\/topic\//)
        expect(q.some(x=>x.path.startsWith('/resources?')&&x.title===r.title),r.title).toBe(true)
        expect(outsideCourse(r.title,t,'全部'),r.title).toBeUndefined()
      }
      for(const [q,target] of [['定积分换元','def-change'],['特征多项式','trace'],['链式法则','chain'],['二元极限','multi-limit'],['正交化','schmidt']])
        expect(lookup(rows,q,'全部')[0]?.path,q).toBe('/topic/'+target)
      for(const [q,target] of [["Paul's Math Notes 定积分换元",'def-change'],['Georgia Tech 特征多项式','trace']])
        expect(lookup(rows,q,'全部')[0]?.path,q).toContain('&topic='+target)
    }
  })
  it('两个重要极限成对查找，条件概率符号受卷种限制',()=>{
    for(const t of tracks){
      const rows=indexContent(dataFor(t,[],[],[]))
      for(const word of ['两个重要极限','两大重要极限','重要极限']){
        for(const group of ['全部','考点','公式'] as const)
          expect(lookup(rows,word,group).slice(0,2).map(r=>r.topicKey),word).toEqual(['trig-limit','power-limit'])
      }
      for(const word of ['P(A|B)','P（B｜A）','P(A∣B)','P(A\\mid B)','P(A | B)的定义']){
        const hit=lookup(rows,word,'全部')[0]
        if(t===2){
          expect(hit?.topicKey).not.toBe('conditional')
          expect(outsideCourse(word,t,'全部'),word).toMatchObject({scope:'13'})
        }else expect(hit?.topicKey,word).toBe('conditional')
      }
    }
    expect(directTerms('P(A∩B)').some(h=>h.topic.id==='conditional')).toBe(false)
  })
  it('跨卷题号仅由输入生成手动换卷提示，不预查另一卷',()=>{
    for(const q of ['数一 2026 17','2026 年数学一第 17 题','数学一2026-17','2026 数一 · 第 17 题']){
      for(const group of ['全部','真题']){
        expect(outsideCourse(q,2,group),q).toMatchObject({scope:'1',paperQuery:'2026-17',path:'/'})
        expect(outsideCourse(q,1,group),q).toBeUndefined()
      }
      for(const group of ['笔记','考点','公式','教材'])expect(outsideCourse(q,2,group)).toBeUndefined()
    }
    for(const q of ['2026-17','数一 2026 0','数一 1800-17','数一2026-17 的笔记','数三660-12','数二 2026-17'])
      expect(outsideCourse(q,2,'全部'),q).toBeUndefined()
  })
  it('keeps a stable resource key for book notes',()=>{
    expect(pageParts(pageKey('wu27',177))).toEqual(['wu27',177])
  })
})
describe.skipIf(!personal)('local reading and search',()=>{
  const books=personal?JSON.parse(readFileSync('.local/site/books/catalog.json','utf-8')) as Book[]:[]
  const qs=personal?JSON.parse(readFileSync('.local/site/papers/2.json','utf-8')) as Question[]:[]
  it('按书名和正文页找到主讲页，过滤卷种外选页',()=>{
    for(const t of tracks){
      const rows=indexContent(dataFor(t,[],books,[]))
      expect(lookup(rows,'武忠祥 等价无穷小 PDF 40','教材')[0].path).toEqual('/topic/equivalent?section=book')
      expect(lookup(rows,'逆矩阵 方浩 正文42页','教材').map(v=>v.path)).toContain('/topic/inverse?section=book&page=48')
      expect(lookup(rows,'方浩 PDF第58页 逆矩阵','教材').map(v=>v.path)).toContain('/topic/inverse?section=book&page=58')
      expect(lookup(rows,'武忠祥 等价无穷小 PDF 4','教材').some(r=>r.path.includes('/topic/equivalent'))).toBe(false)
      expect(lookup(rows,'方浩 条件概率 主讲原页','教材').some(r=>r.path==='/topic/conditional?section=book')).toBe(t!==2)
    }
  })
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
  it('按顺序号和原题号查早年同号题，保留卷和未交卷的跨卷同题都不可见',()=>{
    const papers=(t:1|3)=>JSON.parse(readFileSync('.local/site/papers/'+t+'.json','utf-8')) as Question[]
    const older=lookup(indexContent(dataFor(3,papers(3),[],[])),'数三 1997 1','全部')
    expect(older.map(r=>r.path)).toEqual(['/question/p3-1997-01','/question/p3-1997-06'])
    expect(older[1].detail).toContain('题库顺序第 6 题')
    const d=dataFor(1,papers(1),[],[])
    const run=makeRun(2,'paper','真题',[{qid:'p2-2026-19',points:10}])
    const note={key:'',track:1 as const,id:'equivalent',kind:'topic' as const,updated:1,text:'数一 2026年第17题'}
    for(const limits of [reviewLimits([],[run]),reviewLimits([{track:2,reserved:[2026]}],[])]){
      const safe=indexContent(studyView(d,limits),[note])
      expect(lookup(safe,'数一 2026 17','全部')).toHaveLength(0)
      expect(lookup(safe,'2026-17','真题')).toHaveLength(0)
    }
    expect(lookup(indexContent(d,[note]),'数一 2026 17','全部').map(h=>h.path)).toEqual(['/question/p1-2026-17'])
  })
  it('distinguishes the first problem from 10–19 and respects the active paper',()=>{
    const rows=indexContent(dataFor(2,qs,books,[]))
    for(const q of ['2025-1','2025/01','2025年 第1题','2025 1','2025 年 数学二真题第 1 题','数二 ２０２５－０１','考研数二2025年第1题']){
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
