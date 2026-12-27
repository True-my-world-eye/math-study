import rows from '../../content/reading/primary-pages.json'

export const mainBooks={
  wu27:{subject:'c',author:'武忠祥',title:'高等数学基础篇',offset:20},
  zc:{subject:'c',author:'张宇',title:'基础 30 讲 · 高等数学',offset:6},
  fl:{subject:'l',author:'方浩',title:'线性代数就这点事 · 基础篇',offset:6},
  fp:{subject:'p',author:'方浩',title:'概率论与数理统计就这点事 · 基础篇',offset:5},
} as const
export type MainBook=keyof typeof mainBooks
export type PrimaryReading={
  topic:string,book:MainBook,pages:number[],kind:'主讲原页'|'先修原页'|'相关原页',section:string,note:string
}
export const primaryRows=rows as PrimaryReading[]
const primaryByTopic=new Map(primaryRows.map(v=>[v.topic,v]))
export const primaryOf=(id:string)=>primaryByTopic.get(id)
export const primaryPrint=(book:MainBook,n:number)=>n-mainBooks[book].offset
export function revisedPage(book:string,topic:string,original?:number){
  if(book==='wu27'&&topic==='section')return undefined // the syllabus alone is not a lesson
  const ref=primaryOf(topic)
  return ref&&ref.book===book&&ref.kind==='主讲原页'?ref.pages[0]:original
}
export function primaryKey(book:string,n:number){return book+'-'+n}
type SourceFile={path:string,integrity:string,size:number}
declare const __MATH_PAGES__:Record<string,SourceFile>|undefined
export const pageFiles=typeof __MATH_PAGES__==='undefined'?undefined:__MATH_PAGES__
export const hasPrimary=!!pageFiles
export function primaryFile(book:string,n:number){
  return pageFiles?.[primaryKey(book,n)]
}
export function readingRoute(id:string,course=false,page?:number){
  return '/topic/'+id+'?section=book'+(course?'&course=1':'')+(page?'&page='+page:'')
}

// Treat an explicit page as an exact number, not a substring of another page.
// Bare numbers remain searchable, e.g. a book title with “30 讲”.
export function pageQuery(raw:string){
  const text=raw.normalize('NFKC')
  const m=/(pdf|正文|纸书|页码)\s*[:#]?\s*第?\s*(\d+)\s*页?|第\s*(\d+)\s*页/i.exec(text)
  if(!m)return {text}
  const page=Number(m[2]??m[3])
  return {text:text.replace(m[0],' ').trim(),page,pdf:m[1]?.toLowerCase()==='pdf'}
}
export function resolvePage(row:PrimaryReading,q:ReturnType<typeof pageQuery>){
  if(q.page===undefined)return row.pages[0]
  return row.pages.find(n=>(q.pdf?n:primaryPrint(row.book,n))===q.page)
}
export function primaryKeywords(row:PrimaryReading){
  const b=mainBooks[row.book]
  return [b.author,b.title,row.section,row.kind,'对照原书 教材原页',
    ...row.pages.map(n=>'PDF '+n+' 正文 '+primaryPrint(row.book,n)+' 页')].join(' ')
}
