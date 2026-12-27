import {foundationUrl} from './foundations'
import {bridgeList,bridgeText} from './bridge'
import {methodsFor,methodText} from './methods'
import {readingOf,classroomLink,quizLink} from './classroom'
import {probeText} from './teaching'
import {insightOf,insightText,insightLink} from './insights'
import {sheetsFor,sheetLink,rowCaption,formulaTargets} from './reference'
import {itemName,itemInfo,itemUrl,setLink,setTitle} from './workbook'
import {exerciseUrl,drillInfo,drillUrl,getIndex} from './drill'
import {practice,tagTitle} from './practice'
import {names} from './model'
import {inLabs} from '../labs/catalog'
import {activePersonal,fold,paperNumber,questionQuery,titleOf,topicText,qText,type Data} from './library'
import {chapterName} from './chapters'
import {courseRefs,openingOf,providers,readingsFor,resourcesLink} from './readings'
import {type Track,type Annual,type Subject,examTitle,origin,kinds,subjectName,type TextRow,type Book} from './model'
import {printBookmark} from './volumes'
import {hasPrimary,primaryOf,primaryPrint,mainBooks,readingRoute,pageQuery,resolvePage,primaryKeywords,type PrimaryReading} from './primary'
import {bookToc,pageTitle,pageUrl,shortBook,pageParts} from './books'
import {directTerms,readingHit,subjectFor,subjectTerms,termDetail} from './term-search'
import {principleText} from './principles'
import type {Note} from './history'

export const groups=['全部','考点','公式','真题','练习','实验','教材','笔记'] as const
export type Group=typeof groups[number]
export type Result={title:string,detail:string,group:Group,path:string,key:string,heading:string,rank:number,original?:PrimaryReading,topicKey?:string,subject?:Subject,
  paper?:Pick<Annual,'track'|'year'|'no'|'label'>}
function entry(group:Group,path:string,title:string,detail:string,extra='',rank=0):Result{
  return {group,path,title,detail,heading:fold(title),key:fold([title,detail,extra].join(' ')),rank}
}
const top=[
  ['/course','全程复习','从头开始、按先修顺序阅读、继续学习、复习书签'],
  ['/mine','我的题目','自录题、录入题目、编辑与归档、录入个人解析'],
  ['/custom','自定义练习','选多个章节和考点、真题与原创题混合刷题、按年份和题型选题、保存筛选'],
  ['/practice','全部题库','按关键词逐题搜索、预览、专项练习和手动选题'],
  ['/textbooks','纸书对照','按考点查讲义正文页，反查张宇 1000 题、660 题题号和答案页，武忠祥、方浩'],
  ['/resources','学习资源','章节导读、公开课、延伸阅读、对照教材'],
  ['/study','知识库','分科目查看章节'],['/mock','全真模拟','按现行结构组卷'],['/review','错题本','查看到期与错因'],
  ['/study/basics','数学预备课','代数、三角、证明、不等式与数列的基础补习'],
  ['/agenda','复习日历','错题到期、概念、公式、找错和真题混练'],
  ['/study/map','先修地图','从目标考点回查先修知识和练习'],
  ['/papers/solutions?view=changes','真题变式','改变条件独立推导、核对答案、自评和复习'],
  ['/study/today','今日一课','按失分、到期和进度推荐，先辨析再图解和练题'],['/study/figures','互动图解','按章看图与逐步推演'],
  ['/study/corrections','找错训练','诊断推导、找出第一处错误、改正错步、错题复习'],
  ['/study/checks','概念辨析','首答、复习、易错概念与变式自测'],
  ['/path','复习路线','基础摸底、章节顺序与薄弱考点'],
  ['/handouts','讲义与打印','打印考点精讲、随堂习题与解析，下载 PDF'],
  ['/blueprints','专项组卷','按章分配题量、混合考点、保存预设'],
  ['/methods','大题专题','练解答题、证明与分步自评'],['/build','自定义组卷','按条件抽题或手动选题'],['/saved','我的收藏','题目、讲义与批注'],['/flash','考点自测','默写并复习公式'],
  ['/settings','设置与备份','导入、导出或准备离线资料'],['/records','学习记录','继续作答、查看成绩和薄弱章节'],
  ['/papers/solutions','真题研读','按考点、解法、分步失分、互动图解查真题解析'],['/papers/solutions?view=steps','真题关键一步','历年真题小问、判断理由、连练与复习'],['/papers/solutions?view=pairs','对照专题','跨年与跨卷辨析真题条件'],
  ['/papers/distribution','真题考点分布','按年份查看分值、题量与考频'],['/scope','考试范围','数一、数二、数三的考点区别'],['/sources','资料来源','版本、校勘与已知差异']
]
export const shortcuts=top.map(([path,title,detail])=>entry('全部',path,title,detail))
export function indexContent(data:Data,notes:Note[]=[]){
  const list:Result[]=[...shortcuts]
  for(const subject of data.subjects){
    const name=subjectName(subject,data.track)
    const label=subjectTerms[subject].join(' ')
    const count=data.topics.filter(t=>t.chapter.startsWith(subject)).length
    list.push({...entry('考点','/study?subject='+subject,name+' · 章节目录',count+' 个考点',label,3),subject})
    list.push({...entry('公式','/formulas?subject='+subject,name+' · 公式手册',count+' 条公式',label,2),subject})
  }
  for(const r of bridgeList)list.push(entry('考点',foundationUrl(r.id),r.title,r.category+' · 预备知识',bridgeText(r),2))
  for(const c of data.chapters){
    list.push(entry('考点','/chapter/'+c.id,c.title,subjectName(c.subject,data.track)+' · 章节目录',c.goal,3))
    const start=openingOf(c.id),courses=courseRefs(c.id)
    list.push(entry('考点',resourcesLink(c.id),start.title,c.title+' · 本章一问',
      [start.question,start.idea,start.tryIt,...courses.flatMap(r=>[r.title,r.hint])].join(' ')))
    for(const r of readingsFor(c.id,data))list.push(entry('考点',resourcesLink(c.id,r.topics[0]),r.title,
      providers[r.provider]+' · 延伸阅读',r.prompt+" 课程 拓展资料 "+providers[r.provider].replace('’',"'")))
  }
  for(const tp of data.topics){
    list.push({...entry('考点','/topic/'+tp.id,tp.title,chapterName(tp.chapter),topicText(tp),4),topicKey:tp.id})
    const original=primaryOf(tp.id)
    if(original&&(hasPrimary||data.books.some(b=>b.id===original.book))){
      const b=mainBooks[original.book]
      const nums=original.pages.map(n=>primaryPrint(original.book,n))
      list.push({...entry('教材',readingRoute(tp.id),tp.title+' · '+original.kind,
        b.author+' · '+b.title+' · 正文 '+nums.join('、')+' 页',
        tp.aliases+' '+primaryKeywords(original),2),original})
    }
    list.push(entry('练习','/study/corrections?topic='+tp.id,tp.title+' · 找错训练','找出推导里第一处错误',tp.title+' 改错 纠错'))
    const reading=readingOf(tp.id)
    if(reading){
      list.push(entry('考点',classroomLink(tp.id),reading.title,tp.title+' · 概念与辨析',[tp.aliases,...reading.body].join(' '),1))
      for(const variant of [false,true]){
        const probe=variant?reading.alternate:reading
        if(probe)list.push(entry('考点',quizLink(tp.id,variant),tp.title+' · '+(variant?'变式辨析':'随手辨一辨'),chapterName(tp.chapter),tp.aliases+' '+probeText(probe),0))
      }
    }
    const x=insightOf(tp.id)
    if(x)list.push(entry('考点',insightLink(tp.id),x.title,tp.title+' · 推导与追问',tp.aliases+' '+insightText(x),1))
    list.push({...entry('公式','/formula/'+tp.id,tp.title,chapterName(tp.chapter),[tp.aliases,tp.formula,principleText(tp.id)].join(' '),2),topicKey:tp.id})
  }
  list.push(entry('公式','/tables','公式速查表','按用途对照条件 · 打印 · 遮挡默写','公式表 公式大全',4))
  for(const s of sheetsFor(data.track)){
    list.push(entry('公式',sheetLink(s),s.title,'速查表 · '+s.rows.length+' 条',s.aliases,3))
    for(const r of s.rows)list.push(entry('公式',sheetLink(s,r),r.label,'速查表 · '+s.title,rowCaption(r),1))
  }
  for(const m of methodsFor(data.track))list.push(entry('练习','/methods/'+m.id,m.title,subjectName(m.subject,data.track)+' · 大题专题',methodText(m),4))
  for(const y of data.years)if(!data.reserved.includes(y))list.push(entry('真题','/paper/'+y,examTitle(data.track,y),'整卷 · '+data.paperMap.get(y)?.length+' 题',y+'年真题',6))
  for(const q of [...activePersonal(data),...data.available].sort((a,b)=>(b.paper?.year??0)-(a.paper?.year??0))){
    const a=q.paper
    const label=a||q.focus||q.personal?origin(q):titleOf(q.topic)+' · '+kinds[q.kind]
    const info=a?titleOf(q.topic)+' · '+kinds[q.kind]+(a.outside?' · 旧纲':a.debated?' · 存疑':''):chapterName(q.chapter)+(q.personal?' · '+titleOf(q.topic):' · 原创')
    const row=entry(a?'真题':'练习','/question/'+q.id,label,info,qText(q))
    if(a)row.paper={track:a.track,year:a.year,no:a.no,label:a.label}
    list.push(row)
  }
  for(const l of inLabs(data.track))list.push(entry('实验','/lab/'+l.id,l.title,l.sub,l.topics.map(titleOf).join(' '),3))
  for(const b of data.books){
    if(b.id==='drill'&&data.track!==2)continue
    list.push(entry('教材',pageUrl(b.id,1),b.title,b.edition+' · '+b.count+' 页',shortBook(b)+' '+(b.shelf?.author??'')+(/^j|^drill/.test(b.id)?' 李永乐 武忠祥 王式安 宋浩':' '),3))
    for(const [,title,n] of bookToc(b))list.push(entry('教材',pageUrl(b.id,n),title,shortBook(b)+' · PDF '+n,shortBook(b),1))
  }
  const {book:bundle,guide,byPath,cards}=practice(data)
  const tagWords=(path:string)=>byPath.get(path)?.tags.map(tagTitle).join(' ')??''
  if(cards.length)list.push(entry('教材','/books/topics','按考点练教材题','按知识点筛选 660 题与 1000 题','教材习题库 逐题 知识点',5))
  if(bundle){
    list.push(entry('教材','/workbooks','张宇 · 经典 1000 题','按篇章和题号对照原题、解析与笔记','1000题号索引',5))
    for(const s of bundle.groups)list.push(entry('教材',setLink(s),setTitle(s,data.track),'张宇 · 1000 题 · '+s.items.length+' 题','张宇 1000题 '+s.id,2))
    for(const v of bundle.items)list.push(entry('教材',itemUrl(v),itemName(v),itemInfo(v),'张宇 1000第'+v.no+'题 '+v.group.id+' '+tagWords(itemUrl(v))))
  }
  const location=(v:NonNullable<typeof guide>['items'][number])=>v.q.id==='drill'?exerciseUrl(v):drillUrl(v)
  if(guide){
    list.push(entry('教材','/drill',names[data.track]+' · 660 题','按题号查原题与解答，分科练习','李永乐 武忠祥 王式安 660 题号索引',4))
    for(const item of guide.items){
      list.push(entry('教材',location(item),'660 题 · 第 '+item.no+' 题',drillInfo(item),names[data.track]+subjectName(item.subject,data.track)+' 660第'+item.no+'题 '+tagWords(drillUrl(item))))
    }
  }
  const paths=new Map(list.map(row=>[row.path,row]))
  for(const n of notes){
    if(n.track!==data.track||!n.text)continue
    if(!data.books.length&&(n.kind==='workbook'||n.kind==='drill')){
      const ref=printBookmark(n.track,n.kind,n.id)
      if(ref)list.push(entry('笔记',ref.path,ref.name,n.text.slice(0,70),n.text+' '+ref.info,1))
      continue
    }
    if(n.kind==='workbook'){
      const v=bundle?.byKey.get(n.id)
      if(v)list.push(entry('笔记',itemUrl(v),itemName(v),n.text.slice(0,70),n.text+' '+itemInfo(v),1))
    }else if(n.kind==='drill'){
      const v=guide?.byId.get(n.id)??getIndex(data.catalog)?.byId.get(n.id)
      if(v)list.push(entry('笔记',location(v),'660 题 · 第 '+v.no+' 题',n.text.slice(0,70),n.text,1))
    }else if(n.kind==='page'){
      const [id,num]=pageParts(n.id),b=data.books.find(v=>v.id===id)
      if(b)list.push(entry('笔记',pageUrl(id,num),shortBook(b)+' · PDF '+num,n.text.slice(0,70),n.text,1))
    }else{
      const path=n.kind==='foundation'?foundationUrl(n.id):'/'+n.kind+'/'+n.id
      const r=paths.get(path)
      if(r)list.push(entry('笔记',path,r.title,n.text.slice(0,70),n.text,1))
    }
  }
  return list
}
export function indexPages(books:Book[],rows:TextRow[]){
  const list:Result[]=[]
  for(const [id,n,text] of rows){
    const b=books.find(x=>x.id===id)
    if(b)list.push(entry('教材',pageUrl(id,n),shortBook(b)+' · PDF '+n,pageTitle(b,n)+' · 正文检索',text,-2))
  }
  return list
}
// Active-tab navigation only. No queries, answers or private note text in this list.
const recently=new Map<Track,string[]>()
export function rememberOpening(t:Track,path:string){
  if(!/^\/(topic|formula|chapter|question|book|paper|lab|tables|methods|drill|workbooks|study\/basics)\//.test(path))return
  const values=recently.get(t)??[]
  recently.set(t,[path,...values.filter(v=>v!==path)].slice(0,20))
}
export function recentRows(rows:Result[],t:Track){
  const result:Result[]=[]
  for(const path of recently.get(t)??[]){
    const hit=rows.find(item=>item.group!=='笔记'&&item.path===path)
    if(hit)result.push({...hit,detail:'最近浏览 · '+hit.detail})
    if(result.length>=4)break
  }
  return result
}
export function lookup(rows:Result[],input:string,group:Group){
  const ref=group==='全部'||group==='真题'?paperNumber(input):undefined
  if(ref){
    // Only indexed, available questions may satisfy a number. Early papers
    // may restart printed numbering for each question type or variant.
    const sequence:Result[]=[],printed:Result[]=[]
    for(const r of rows){
      const p=r.paper
      if(!p||p.year!==ref.year||(ref.track&&p.track!==ref.track))continue
      if(p.no!==ref.no&&p.label!==String(ref.no))continue
      const hit=p.label===String(p.no)?r:{...r,detail:'题库顺序第 '+p.no+' 题 · '+r.detail}
      if(p.no===ref.no)sequence.push(hit)
      else printed.push(hit)
    }
    return [...sequence,...printed]
  }
  const query=questionQuery(input).replace(/^660\s*(?:题)?\s*(?:[-—/#:]|第)?\s*0*(\d{1,3})\s*题?$/,'660第$1题')
    .replace(/1000\s*(?:题)?\s*(?:[-—/#:]|第)?\s*0*(\d{1,2})\s*题?$/,'1000第$1题')
  const f=fold(query),words=query.split(/\s+/).map(fold).filter(Boolean)
  if(!words.length&&group==='全部')return shortcuts
  const subject=subjectFor(input)
  const page=pageQuery(input)
  const formulas=new Map(formulaTargets(input).map(({path,row,sheet},i)=>[path,{rank:96-i,row,sheet}]))
  const terms=new Map(directTerms(input).map(h=>[h.topic.id,h]))
  const otherWords=page.page===undefined?[]:page.text.split(/\s+/).map(fold).filter(Boolean)
  const ordered:[Result,number][]=[]
  const accepts=(s:string)=>words.length===1?s.includes(words[0]):words.every(k=>s.includes(k))
  for(const r of rows){
    if(group!=='全部'&&r.group!==group)continue
    if(subject&&['全部','考点','公式'].includes(r.group)){
      if(r.subject===subject)ordered.push([r,80+r.rank])
      continue
    }
    const target=r.group==='公式'?formulas.get(r.path):undefined
    if(target){
      const {row,rank,sheet}=target
      ordered.push([row?{...r,title:sheet.title+' · '+r.title,detail:'$'+row.formula+'$'}:r,rank])
      continue
    }
    const hit=r.topicKey?terms.get(r.topicKey):undefined
    if(hit){
      const extra=termDetail(hit.intent)
      const item=r.group==='考点'&&extra?{...r,path:readingHit(hit),detail:hit.cue??(r.detail+' · '+extra)}:r
      ordered.push([item,r.rank+hit.weight])
      continue
    }
    if(r.original&&page.page!==undefined){
      const row=r.original,n=resolvePage(row,page)
      if(!n||!otherWords.every(k=>r.key.includes(k)))continue
      const b=mainBooks[row.book]
      const detail=b.author+' · '+b.title+' · 正文 '+primaryPrint(row.book,n)+' 页 · PDF '+n
      const path=n===row.pages[0]?r.path:readingRoute(row.topic,false,n)
      ordered.push([{...r,path,detail},r.rank+16])
      continue
    }
    if(!accepts(r.key))continue
    const score=r.heading===f?20:r.heading.startsWith(f)?12:r.heading.includes(f)?8:accepts(r.heading)?6:0
    ordered.push([r,r.rank+score])
  }
  ordered.sort((a,b)=>b[1]-a[1])
  const paths=new Set<string>()
  return ordered.flatMap(([r])=>{
    const id=r.group+(r.group==='考点'?r.path.split('?section=')[0]:r.path)
    if(paths.has(id))return []
    paths.add(id)
    return [r]
  })
}
