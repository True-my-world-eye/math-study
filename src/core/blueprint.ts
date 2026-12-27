import {z} from 'zod'
import {chapters,chapterName} from './chapters'
import {uniqueKey,hasTopic,belongsToChapter,topicIndex,titleOf,visible,distinct} from './library'
import {inTrack,names,subjectName,kinds,type Subject,type Track,type Question} from './model'
import {asEntry,shuffle} from './run'

export const formats=['choice','fill','written'] as const
type Format=typeof formats[number]
const nat=z.int().min(0).max(100)
const portions=z.object({choice:nat,fill:nat,written:nat}).strict()
const group=portions.extend({target:z.string().regex(/^[sct]-[a-z0-9-]+$/).max(96)})
const rangeYear=z.int().min(1997).max(2027)
export const patternSchema=z.object({
  title:z.string().trim().min(1).max(60),source:z.enum(['mix','annual','original']),
  from:rangeYear,to:rangeYear,mainOnly:z.boolean(),per:z.enum(['each','total']),minutes:z.int().min(0).max(720),
  total:portions,rows:z.array(group).min(1).max(40)
}).strict().refine(p=>p.from<=p.to&&new Set(p.rows.map(v=>v.target)).size===p.rows.length&&totalOf(p)>=1&&totalOf(p)<=100)
export const presetSchema=z.object({id:z.uuid(),pattern:patternSchema}).strict()
export type Pattern=z.infer<typeof patternSchema>
export type Preset=z.infer<typeof presetSchema>
export type Portions=z.infer<typeof portions>
export type Group=z.infer<typeof group>

export function validFor(p:Pattern,t:Track){
  return p.rows.every(({target})=>{
    const id=target.slice(2)
    if(target.startsWith('s-'))return id==='c'||id==='l'||id==='p'&&t!==2
    const entry=target.startsWith('t-')?topicIndex.get(id):chapters.find(c=>c.id===id)
    return !!entry&&inTrack(entry,t)
  })
}
export const scopeTitle=(target:string,t:Track)=>{
  const id=target.slice(2)
  return target.startsWith('s-')?subjectName(id as Subject,t):target.startsWith('c-')?chapterName(id):target.startsWith('t-')?titleOf(id):'所选范围'
}
export function matches(target:string,q:Question,mainOnly:boolean){
  const id=target.slice(2)
  if(target.startsWith('s-'))return q.chapter.startsWith(id)
  if(target.startsWith('c-'))return mainOnly?q.chapter===id:belongsToChapter(q,id)
  return mainOnly?q.topic===id:hasTopic(q,id)
}
export function part(target:string,choice=1,fill=1,written=1):Group{return {target,choice,fill,written}}
export function defaultPatterns(t:Track):Pattern[]{
  const base={source:'original' as const,from:2010,to:2026,mainOnly:false,per:'each' as const,minutes:0,total:{choice:5,fill:3,written:2}}
  return [
    {...base,title:'积分与方程组',rows:[part('c-c05',2),part('c-c09',2),part('c-l04',1)]},
    {...base,title:names[t]+'小测',minutes:60,rows:t===2?[part('s-c',4,3,2),part('s-l',2)]:[part('s-c',3,2,1),part('s-l',2),part('s-p',2)]},
    {...base,title:'极限与微分',per:'total',rows:[part('c-c01'),part('c-c02'),part('c-c03')]},
    {...base,title:'线代解答题',rows:['l02','l04','l05','l06'].map(c=>part('c-'+c,0,0,1))}
  ]
}
export const countOf=(a:Portions)=>a.choice+a.fill+a.written
export const totalOf=(p:{per:'each'|'total',rows:Portions[],total:Portions}):number=>p.per==='each'?p.rows.reduce((s,v)=>s+countOf(v),0):countOf(p.total)
const blank=()=>({choice:0,fill:0,written:0})
const quantity=(qs:Question[]):Portions=>Object.fromEntries(formats.map(k=>[k,qs.filter(q=>q.kind===k).length])) as Portions
type Slot={candidates:Question[],k:Format,row:number,selection?:Question}

function allocate(slots:Slot[],used:Set<string>){
  // A question shared between topics can be moved to a tighter quota along
  // an alternating path. First maximize fresh matches, then fill the gaps.
  const owner=new Map<string,Slot>()
  const sorted=slots.slice().sort((a,b)=>a.candidates.length-b.candidates.length)
  const assign=(s:Slot,fresh:boolean,seen:Set<string>):boolean=>{
    for(let pass=0;pass<2;pass++){
      for(const q of s.candidates){
        const key=uniqueKey(q)
        if(seen.has(key)||fresh&&used.has(key))continue
        const prior=owner.get(key)
        if(pass===0&&prior)continue
        seen.add(key)
        if(prior&&!assign(prior,fresh,seen))continue
        owner.set(key,s)
        s.selection=q
        return true
      }
    }
    return false
  }
  for(const fresh of [true,false])for(const s of sorted)if(!s.selection)assign(s,fresh,new Set())
}
export function pickPattern(t:Track,p:Pattern,all:Question[],reserved:number[],used:Set<string>,onlyNew=false,random?:()=>number){
  const past=new Set(all.filter(q=>used.has(q.id)).map(uniqueKey))
  const pool=distinct(visible(all,reserved).filter(q=>inTrack(q,t)&&(!q.paper||q.paper.track===t&&q.paper.year>=p.from&&q.paper.year<=p.to)&&
    (p.source==='mix'||!!q.paper===(p.source==='annual'))&&(!onlyNew||!past.has(uniqueKey(q)))&&q.kind!=='judge'))
  const hits=p.rows.map(v=>pool.filter(q=>matches(v.target,q,p.mainOnly)))
  const union=new Set(hits.flat())
  const rows=(p.per==='total'?[{...p.total,target:'total'}]:p.rows).map((v,index)=>{
    const qs=p.per==='total'?[...union]:hits[index]
    return {...v,available:quantity(qs),fillCount:blank(),qs}
  })
  const n=totalOf(p)
  const slots:Slot[]=[]
  const errors:string[]=[]
  if(n<1||n>100)errors.push('题量合计应在 1 至 100 题之间')
  if(p.from>p.to)errors.push('起始年份不能晚于结束年份')
  if(!p.rows.length||!validFor(p,t))errors.push('请选择当前卷种的科目、章节或考点')
  if(!errors.length){
    for(const k of formats)rows.forEach((v,row)=>{
      const options=v.qs.filter(q=>q.kind===k)
      const candidates=random?shuffle(options,random):options
      // Spread a broad selection across more topics in the first pass.
      const repeats=new Map<string,number>()
      const order=new Map<string,number>()
      for(const q of candidates){
        const j=repeats.get(q.topic)??0
        repeats.set(q.topic,j+1)
        const cost=k==='written'&&q.focus?-1:0
        order.set(q.id,j*2+cost)
      }
      candidates.sort((a,b)=>order.get(a.id)!-order.get(b.id)!)
      for(let j=0;j<v[k];j++)slots.push({row,k,candidates})
    })
    allocate(slots,past)
    for(const s of slots)if(s.selection)rows[s.row].fillCount[s.k]++
    for(const v of rows){
      for(const k of formats)if(v[k]>v.fillCount[k])errors.push(scopeTitle(v.target,t)+kinds[k]+'还差 '+(v[k]-v.fillCount[k])+' 题')
    }
  }
  const qs=slots.flatMap(v=>v.selection?[v.selection]:[])
  const fresh=qs.filter(q=>!past.has(uniqueKey(q))).length
  return {rows,n,errors,items:qs.map(asEntry),fresh,available:union.size}
}
