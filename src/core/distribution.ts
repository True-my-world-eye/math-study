import { type Data,isExtended } from './library'
import { type Question,type Kind,type Subject,currentYear,introYears } from './model'
import { pointsSum } from './run'

export type Metric='count'|'score'
export type Horizon='5'|'10'|'all'
export type DistributionQuery={
  years:Horizon,recall:boolean,kind:Kind|'',subject:Subject|'',chapter:string
}
export type Grouping={id:string,title:string,subject:Subject}
export const amount=(qs:Question[],mode:Metric)=>mode==='count'?qs.length:pointsSum(qs)

// A question can be found via several topics but contributes to one row only here.
export function distribution(data:Data,query:DistributionQuery){
  const {years:horizon,recall,kind,subject,chapter}=query
  const from=horizon==='all'?introYears:currentYear-Number(horizon)
  const candidates=data.years.filter(y=>y>=from&&(y<currentYear||recall&&y===currentYear))
  const years=candidates.filter(y=>!data.reserved.includes(y))
  const eligible=years.flatMap(y=>data.paperMap.get(y)??[]).filter(q=>
    !data.holds.has(q.id)&&q.chapter.startsWith(subject)&&(!chapter||chapter===q.chapter)&&(!kind||kind===q.kind))
  const qs=eligible.filter(q=>!isExtended(q))
  const groups:Grouping[]=chapter?
    data.topics.filter(t=>t.chapter===chapter).map(t=>({id:t.id,title:t.title,subject:t.chapter[0] as Subject})):
    data.chapters.filter(c=>!subject||c.subject===subject)
  const rows=groups.map(g=>{
    const items=qs.filter(q=>g.id===(chapter?q.topic:q.chapter))
    const cells=years.map(y=>items.filter(q=>q.paper!.year===y))
    return {...g,items,cells,hits:cells.filter(c=>c.length).length,score:pointsSum(items)}
  })
  const totals=years.map(y=>qs.filter(q=>q.paper!.year===y))
  return {years,rows,qs,totals,from,omitted:eligible.length-qs.length,locked:candidates.length-years.length}
}
export type Distribution=ReturnType<typeof distribution>
export function exportDistribution(d:Distribution,mode:Metric,caption:string){
  const field=mode==='count'?'题':'分'
  const heading=[caption+'（'+field+'）','出现年数','合计',...d.years.map(y=>y===currentYear?y+' 回忆版':y)]
  const rows=d.rows.map(r=>[r.title,r.hits,amount(r.items,mode),...r.cells.map(cell=>amount(cell,mode))])
  const total=['全部',d.totals.filter(r=>r.length).length,amount(d.qs,mode),...d.totals.map(qs=>amount(qs,mode))]
  return '\ufeff'+[heading,...rows,total].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n'
}
