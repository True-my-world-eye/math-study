import type {Book,TextRow,Topic,Track} from './model'
import {revisedPage} from './primary'
import {website} from './edition'
import {loadBookText} from './library'
export const pageUrl=(id:string,n:number)=>'/book/'+id+'/'+n
export const pageKey=(id:string,n:number)=>id+'-'+n
export const pageParts=(id:string)=>[id.slice(0,id.lastIndexOf('-')),Number(id.slice(id.lastIndexOf('-')+1))] as const
export const pageImage=(book:string,n:number)=>'/local/books/'+book+'/'+n+'.webp'
export const shortBook=(b:Book)=>b.shelf?.short??(b.id==='drill'?'基础过关 660':b.id==='select'?'2027 严选题':b.edition+' 基础篇')
export const pageTitle=(b:Book,n:number)=>bookToc(b).findLast(t=>t[2]<=n)?.[1]??'卷首'
type PageRange=[from:number,to:number,offset:number]
const original:Record<string,PageRange[]>={
  wu27:[[21,232,20]],wu26:[[13,304,12]],select:[[6,113,5]],
  drill:[[16,167,15],[170,345,15]]
}
const printRanges=(b:Book):PageRange[]=>b.shelf?.ranges??original[b.id]??[]
export function printedPage(b:Book,n:number){
  const range=printRanges(b).find(([from,to])=>n>=from&&n<=to)
  return range?n-range[2]:undefined
}
// Some editions omit blank folios, or include a duplicate scan. The first
// instance is the one referenced by exercise numbers and the printed index.
export function pdfPage(b:Book,printed:number){
  if(!Number.isInteger(printed)||printed<1)return
  for(const [start,end,offset] of printRanges(b)){
    const n=printed+offset
    if(n>=start&&n<=end&&n<=b.count)return n
  }
}
export function bookAnchors(b:Book,topics:Topic[]){
  return topics.flatMap(tp=>{
    const n=revisedPage(b.id,tp.id,b.id==='wu27'?tp.page:b.shelf?.topics?.[tp.id])
    return n&&n<=b.count?[{topic:tp,n}]:[]
  }).sort((a,b)=>a.n-b.n)
}
export function pageNumber(b:Book,n:number){
  const printed=printedPage(b,n)
  return printed?'正文 '+printed+' 页 · PDF '+n+(b.id==='z3q'&&n===124?'（重复扫描页）':''):'PDF 第 '+n+' 页'
}
export type SectionRef={b:Book,n:number,title:string,precise?:boolean,related?:boolean}
export function bookLinks(books:Book[],chapter:string,topic?:Topic,track?:Track):SectionRef[]{
  const old=traditionalLinks(books.filter(b=>!b.shelf&&(b.id!=='drill'||!track||track===2)),chapter,topic)
  const others:SectionRef[]=[]
  for(const b of books){
    const shelf=b.shelf
    if(!shelf||shelf.subject==='mixed'||track&&!shelf.scope.includes(String(track)))continue
    const ref=topic&&revisedPage(b.id,topic.id,shelf.topics?.[topic.id])
    const first=shelf.chapters[chapter]?.[0]
    const n=ref||first
    const related=!!ref&&topic?.id==='system-from-solutions'
    if(n)others.push({b,n,title:shelf.short,precise:!!ref&&!related,related})
  }
  return [...old.filter(r=>r.b.id==='wu27').map(r=>({...r,precise:!!topic?.page})),...others,...old.filter(r=>r.b.id!=='wu27')]
}
function traditionalLinks(books:Book[],chapter:string,topic?:Topic):SectionRef[]{
  if(!chapter.startsWith('c'))return []
  const i=Number(chapter.slice(1))-1
  if(i===12){
    const b=books.find(v=>v.id==='wu27')
    if(!b)return []
    if(topic){
      const page=revisedPage(b.id,topic.id,topic.page)
      return page?[{b,n:page,title:shortBook(b)}]:[]
    }
    return [{b,n:84,title:'边际与弹性'},{b,n:146,title:'差分方程'}]
  }
  if(i<0||i>11)return []
  const result:SectionRef[]=[]
  for(const b of books){
    if(b.id==='drill'){
      if(i>8)continue
      const rows=b.toc.filter(a=>a[0]===2)
      for(const [k,title] of ['数二 660 填空','数二 660 选择'].entries())if(rows[i+9*k])result.push({b,n:rows[i+9*k][2],title})
    }else{
      const n=b.id==='wu27'&&topic?.page?revisedPage(b.id,topic.id,topic.page):b.toc.filter(a=>a[0]===1&&/^第.*章/.test(a[1]))[i]?.[2]
      if(n)result.push({b,n,title:shortBook(b)})
    }
  }
  return result
}
let corpus:Promise<TextRow[]>|undefined
export function ocrRows(){
  if(website)return loadBookText()
  return corpus??=loadBookText().catch(e=>{corpus=undefined;throw e})
}
// Additional bookmarks in the user's local 660 volume. These are PDF pages.
// Multiple subsections can begin on a page, so links refer to a chapter only.
export const drillAnswers=[170,181,191,194,201,216,221,230,241,248,263,277,285,288,305,310,319,334]
export function bookToc(b:Book):Book['toc']{
  if(b.id!=='drill')return b.toc
  const topics=b.toc.filter(t=>t[0]===2)
  return [...b.toc,[1,'参考答案 · 填空题',168],...topics.slice(0,9).map(([,s],i):Book['toc'][number]=>[2,s,drillAnswers[i]]),
    [1,'参考答案 · 选择题',248],...topics.slice(9,18).map(([,s],i):Book['toc'][number]=>[2,s,drillAnswers[9+i]])]
}
export function sectionPair(b:Book,page:number){
  if(b.id==='select'){
    const start=b.toc.findLast(t=>t[0]===1&&t[2]<=page)
    if(!start||!start[1].startsWith('第'))return
    const answer=b.toc.find(t=>t[1].includes('参考答案')&&t[2]>=start[2])
    if(answer)return page<answer[2]?{label:'本章答案',n:answer[2]}:{label:'本章习题',n:start[2]}
  }
  if(b.id==='drill'&&page>=16&&page<=345){
    const starts=b.toc.filter(t=>t[0]===2).map(t=>t[2])
    if(page<168)return {label:'本章答案',n:drillAnswers[starts.findLastIndex(p=>p<=page)]}
    return {label:'本章习题',n:starts[Math.max(0,drillAnswers.findLastIndex(p=>p<=page))]}
  }
}
export const readerDescription:Record<string,string>={
  j1c:'数一第 1 至 360 题，含级数、空间几何与多元积分。可按题号在原题和解析之间切换。',
  j1l:'数一第 361 至 510 题，含六章填空与选择练习。',
  j1p:'数一第 511 至 660 题，从事件与分布练到参数估计和假设检验。',
  j2l:'数二第 461 至 660 题，接续高数分册的题号，含六章填空与选择练习。',
  j3q:'数三 2026 版，含一阶、二阶练习和分科自测。微积分、线代和概率统计合订。',
  j3a:'数三 2026 版配套答案册。可按题号返回题册，单题视图自动串起跨页解析。',
  zc:'从极限、微积分到级数和多元积分，书末附有图像、公式和变形技巧。',
  zl:'先看变换与消元，再分六讲梳理行列式、矩阵、向量与二次型。',
  zp:'由随机事件推到抽样与估计。部分区间估计和假设检验内容限数一。',
  fl:'可按小节查阅矩阵、方程组、特征值与二次型。向量空间一节限数一。',
  fp:'可从分布函数、数字特征读到参数估计。最后一章假设检验限数一。',
  wu27:'按知识库考点定位相关小节，适合对照定义、方法和例题。',
  select:'按章收录选择、填空和解答题，可在本章习题与参考答案之间切换。',
  drill:'数二高等数学分册，前半部分为填空、选择题，后半部分为参考答案。',
  wu26:'保留上一版的章节、例题和原书页码，可与新版对照。'
}
