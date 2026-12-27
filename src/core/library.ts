import {principleText} from './principles'
import {webFiles,website} from './edition'
import {localReader} from './reader'
import type {Hold} from './protection'
import topicRows from '../../.generated/topics.json'
import basicRows from '../../.generated/basics.json'
import methods from '../../.generated/methods.json'
import type {Method} from './model'
import { currentYear, names, tracks, inTrack, type Book, type Collection, type Question, type TextRow, type Track, type Topic, type Chapter, type Subject, introYears } from './model'
import { chapterName, chapters as allChapters } from './chapters'

export const methodList=methods.units as Method[]
export const independent:Collection={topics:topicRows as Topic[],questions:[...basicRows,...methods.questions] as Question[]}
export function indexById<T extends {id:string}>(items:T[]){return new Map(items.map(t=>[t.id,t]))}
export const topicIndex=indexById(independent.topics)
export const titleOf=(id:string)=>topicIndex.get(id)?.title??'历年综合题'
export const topicsOf=(chapter:string,track:Track)=>independent.topics.filter(t=>t.chapter===chapter&&inTrack(t,track))
export const isExtended=(q:Question)=>!!q.paper&&(!!q.paper.outside||!!q.paper.debated||q.paper.year<introYears)
export const secondary=(q:Question)=>q.paper?.related??q.focus?.related??[]
export const topicIds=(q:Question)=>[q.topic,...secondary(q)]
export const hasTopic=(q:Question,id:string)=>q.topic===id||secondary(q).includes(id)
export const belongsToChapter=(q:Question,id:string)=>q.chapter===id||secondary(q).some(tp=>topicIndex.get(tp)?.chapter===id)
export const uniqueKey=(q:Question)=>q.paper?.group??q.id
export function distinct(items:Question[]){
  const seen=new Set<string>()
  return items.filter(q=>{const key=uniqueKey(q);if(seen.has(key))return false;seen.add(key);return true})
}
export function visible(items:Question[],reserved:number[],early=false){
  return items.filter(q=>!q.paper||(!reserved.includes(q.paper.year)&&(early||!isExtended(q))))
}
export function fold(s:string){
  return s.normalize('NFKC').toLowerCase().replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/∫/g,'int')
    .replace(/∞/g,'infty').replace(/[\s·\\{}$，。,.、：:()（）_-]/g,'')
}
// Normalize shortcuts before folding punctuation. A search for 2025-1 must not hit 10 to 19.
export function questionQuery(s:string){
  return s.trim().normalize('NFKC').replace(/数学([一二三])/g,'数$1')
    .replace(/^(?:考研)?(数[一二三])(?:真题)?\s*(?=(?:19|20)\d{2})/,'$1 ').replace(
    /((?:19|20)\d{2})\s*(?:[-‐‑–—_/.:#]|年)?\s*(?:考研)?\s*(数[一二三])?\s*(?:真题|·)?\s*第?\s*0?(\d{1,2})\s*题?(?=$|\s)/g,
    (_,year,track,no)=>(track?track+' ':'')+year+'年第'+Number(no)+'题')
}
// Recognize an entire question reference only. A title or arbitrary note
// containing a number is not a past-paper search.
export function paperNumber(text:string){
  const m=/^(?:(数[一二三]) )?(\d{4})年第([1-9]\d?)题$/.exec(questionQuery(text))
  if(!m||+m[2]<1987||+m[2]>currentYear)return
  return {track:tracks.find(t=>names[t]===m[1]),year:+m[2],no:+m[3]}
}
export function match(text:string,query:string){
  const normalized=fold(text)
  return query.trim().split(/\s+/).map(fold).every(k=>normalized.includes(k))
}
export const topicText=(t:Topic)=>[t.title,t.aliases,principleText(t.id),chapterName(t.chapter),t.formula,t.intuition,t.guide,t.trap,t.walk?.prompt,t.walk?.hint,...(t.walk?.steps??[]),t.walk?.takeaway].join(' ')
export const qText=(q:Question)=>[chapterName(q.chapter),...topicIds(q).flatMap(k=>{const tp=topicIndex.get(k);return [tp?.title,tp?.aliases,tp&&chapterName(tp.chapter)]}),q.prompt,q.personal?.source,q.focus?.title,q.paper?.text,q.teaching?.stem?.paragraphs.join(' '),q.teaching?.stem?.options?.join(' '),q.paper?.year,q.id,q.paper?q.paper.year+'年第'+q.paper.no+'题 '+q.paper.year+'年第'+q.paper.label+'题':''].join(' ')
export type Data={
  track:Track,personal:Question[],chapters:Chapter[],topics:Topic[],topicsMap:Map<string,Topic>,all:Question[],
  byId:Map<string,Question>,annual:Question[],years:number[],catalog:Book[],books:Book[],subjects:Subject[],
  bank:Question[],available:Question[],paperMap:Map<number,Question[]>,original:Question[],
  reserved:number[],hasPapers:boolean,holds:Map<string,Hold>
}
// Authored questions are opt-in. Keep curated pools stable for diagnostics,
// course drills, official mock weights and their existing progress counts.
export function activePersonal(data:Data){
  return data.personal.filter(q=>!q.personal?.archived&&!data.holds.has(q.id))
}
export function dataFor(track:Track,annual:Question[],books:Book[],reserved:number[],personal:Question[]=[]):Data{
  const chapters=allChapters.filter(c=>inTrack(c,track))
  const topics=independent.topics.filter(t=>inTrack(t,track))
  const original=independent.questions.filter(q=>inTrack(q,track))
  const paperMap=new Map<number,Question[]>()
  for(const q of annual)if(q.paper){
    const y=q.paper.year
    if(!paperMap.has(y))paperMap.set(y,[])
    paperMap.get(y)!.push(q)
  }
  const years=Array.from(paperMap.keys()).sort((a,b)=>b-a)
  const all=[...original,...annual]
  return {track,personal,holds:new Map(),chapters,topics,topicsMap:indexById(topics),all,byId:indexById(personal.length?[...all,...personal]:all),annual,catalog:books,
    books:books.filter(b=>!b.shelf||inTrack(b.shelf,track)),reserved,years,
    bank:distinct(visible(all,reserved)),available:visible(all,reserved,true),paperMap,original,hasPapers:annual.length>0,
    subjects:track===2?['c','l']:['c','l','p']}
}

async function readJson<T>(path:string,signal?:AbortSignal):Promise<T>{
  if(website)throw Error('网站未附个人书页')
  const r=await fetch('/local/'+path,{signal})
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw new Error('本机资料未加载')
  return await r.json() as T
}
export async function loadTrack(track:Track,signal?:AbortSignal){
  if(webFiles){
    const entry=webFiles[track]
    if(!entry)return []
    const response=await fetch(entry.path,{integrity:entry.integrity,signal})
    if(!response.ok)throw Error('真题文件读取失败')
    const rows=await response.json() as Question[]
    if(!Array.isArray(rows)||rows.length!==entry.count||new Set(rows.map(q=>q.id)).size!==entry.count||
      rows.some(q=>!q.paper?.typeset||q.paper.track!==track||!topicIndex.has(q.topic)||
        !q.teaching?.stem?.paragraphs.length||!q.teaching.steps.length||
        q.teaching.stem.illustration&&!q.paper.diagrams?.length))throw Error('真题文件与网站版本不匹配')
    return rows
  }
  const rows=await readJson<Question[]>('papers/'+track+'.json',signal)
  if(!Array.isArray(rows)||!rows.length||rows.some(q=>!q.paper||q.paper.track!==track||!topicIndex.has(q.topic)||q.paper.related!==undefined&&(!Array.isArray(q.paper.related)||q.paper.related.some(k=>!topicIndex.has(k)))||!q.paper.q.length||!q.paper.a.length))throw Error('本机题目与当前版本不匹配')
  // v1 offline copies contain no guide. The scan must remain usable if that is all we have.
  try{
    const guide=await readJson<import('./teaching').ByTrack>('papers/'+track+'/guide.json',signal)
    for(const q of rows){
      const note=guide[q.id]
      if(note&&note.version&&note.version===q.paper?.stemVersion&&note.topic===q.topic&&
        note.kind===q.kind&&note.points===q.points&&note.answer===(q.answer??'-')&&note.guide?.steps?.length)q.teaching=note.guide
    }
  }catch(err){if(signal?.aborted)throw err}
  return rows
}
export const loadWindows=(id:string)=>website&&localReader()?localReader()!.windows(id):
  readJson<import('./windows').PageWindows>('books/'+id+'/windows.json')
export type BookTopics=Record<string,{hash:string,tags:string[][]}>
export function bindBookTopics(books:Book[],map:BookTopics){
  return books.map(b=>{
    const data=map?.[b.id]
    const count=b.guide?.positions?.length??b.shelf?.practice?.positions?.length??b.shelf?.sets?.reduce((n,g)=>n+g.items.length,0)
    if(count&&data?.hash===b.hash&&Array.isArray(data.tags)&&data.tags.length===count&&
      data.tags.every(row=>Array.isArray(row)&&row.length>0&&row.length<=4&&new Set(row).size===row.length&&row.every(id=>typeof id==='string'&&/^[a-z][a-z0-9-]*$/.test(id)))){
      return {...b,tags:data.tags}
    }
    return b
  })
}
export async function loadBooks(signal?:AbortSignal){
  if(website)return localReader()?.books??[]
  const books=await readJson<Book[]>('books/catalog.json',signal)
  try{
    const map=await readJson<BookTopics>('books/topics.json',signal)
    return bindBookTopics(books,map)
  }catch(e){
    if(signal?.aborted)throw e
    return books
  }
}
export const loadBookText=(signal?:AbortSignal)=>website&&localReader()?localReader()!.text():readJson<TextRow[]>('books/text.json',signal)
