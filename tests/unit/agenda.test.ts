import 'fake-indexeddb/auto'
import {it,describe,expect,afterEach} from 'vitest'
import {readFileSync} from 'node:fs'
import {RoomDB} from '../../src/core/store'
import {historyOf,localDay,keyOf,DAY,type Note} from '../../src/core/history'
import {addCheck} from '../../src/core/checks'
import {correctionIndex,firstHint,addDecision} from '../../src/core/corrections'
import {readingOf} from '../../src/core/classroom'
import {reviewLimits,studyView} from '../../src/core/protection'
import {dataFor,topicIndex} from '../../src/core/library'
import {makeRun,asEntry,reduceRun} from '../../src/core/run'
import {tracks,type Question} from '../../src/core/model'
import type {ByTrack} from '../../src/core/teaching'
import {canMix,makeMix,mix,nextText,readMix,readyOriginals,resultOf,schedule,startRetry,type ShortTask} from '../../src/core/agenda'
import {rateFormula,ratingKey} from '../../src/core/formula-rating'

const dbs:RoomDB[]=[]
function create(){const db=new RoomDB(crypto.randomUUID());dbs.push(db);return db}
afterEach(async()=>{for(const db of dbs.splice(0))await db.delete()})
const empty=historyOf([],[]),free=reviewLimits([],[])
const now=new Date(2026,11,31,23,40).getTime(),day=localDay(now)
const local=tracks.map(t=>{
  const byId:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+t+'.json','utf8'))
  return dataFor(t,Object.entries(byId).map(([id,g])=>({
    id,topic:g.topic,chapter:topicIndex.get(g.topic)!.chapter,kind:g.kind,points:g.points,scope:String(t),teaching:g.guide,
    paper:{year:+id.slice(3,7),track:t,no:+id.slice(-2),stemVersion:g.version,label:id.slice(-2)}
  } as Question)),[],[])
})
const d=local[1],id='equivalent',r=readingOf(id)!,card=correctionIndex.get(id)!
const q=d.byId.get('p2-2026-19')!,twin=local[0].byId.get('p1-2026-17')!
const wrong=reduceRun(makeRun(2,'practice','错题',[asEntry(q)],0,undefined,now),{type:'submit'},d.byId,now)
const memo=(kind:Note['kind'],key:string,body:Partial<Note>):Note=>({track:2,id:key,key:keyOf(2,kind,key),kind,updated:now,...body})
const concept=memo('check',id,{checks:addCheck(undefined,r.stamp,'variant',-1,day)})
const repair=memo('repair',id,{trail:addDecision(undefined,card.stamp,day,firstHint)})
const step=memo('question',q.id,{step:addDecision(undefined,q.teaching!.card!.stamp,day,-1)})
const formula=memo('formula',id,{level:0,due:now+600000})
const h=historyOf([wrong],[formula,concept,repair,step])
const available=(at:number)=>schedule(d,h,free,true,at)
describe('复习日历',()=>{
  it('在三卷内分开出题。无本机资料时可用概念、公式和找错，未练题主动选才出',()=>{
    for(const data of local){
      const a=schedule(data,empty,free,true,now)
      expect(a.due).toEqual([])
      expect(a.planned).toEqual([])
      expect(mix(a.tasks,a,false,10).items).toEqual([])
      const b=schedule(data,empty,free,false,now)
      const c=schedule(dataFor(data.track,[],[],[]),empty,free,true,now)
      expect(b.tasks.length).toBe(data.topics.length*3)
      expect(c.tasks.length).toBe(b.tasks.length)
      expect(a.tasks.length).toBeGreaterThan(b.tasks.length)
      expect(a.tasks.every(v=>v.kind!=='step'||v.q.paper!.year<2027)).toBe(true)
      const set=mix(a.tasks,a,true,20,()=>0.99)
      const chosen=readMix(set,a)!.items
      expect(new Set(chosen.map(v=>v.topic)).size).toBe(20)
      expect(chosen.every((v,i)=>i===0||v.kind!==chosen[i-1].kind)).toBe(true)
      expect(chosen.every(v=>!v.at&&!v.due)).toBe(true)
      expect(schedule(data,empty,free,true,now,false).tasks).toHaveLength(0)
    }
  })
  it('同一天按时间点和本地日期分开，跨年能区分今天稍后、零点后和评分满一天',()=>{
    const s=available(now)
    expect(s.due).toHaveLength(0)
    expect(s.planned.map(i=>i.kind)).toEqual(['formula','check','repair','step','mistake'])
    expect(nextText(s.planned[0],day)).toBe('今天 23:50')
    expect(nextText(s.planned[1],day)).toBe('2027 年 1 月 1 日')
    expect(nextText(s.planned[4],day)).toBe('2027 年 1 月 1 日 23:40')
    expect(available(now+599999).due.length).toBe(0)
    expect(available(now+600000).due.length).toBe(1)
    expect(available(now+1200000).due.length).toBe(4)
    expect(available(now+DAY).due.length).toBe(5)
    expect(schedule(d,h,free,true,now+DAY,false).due.length).toBe(5)
    const early=available(now+1200000)
    const batch=mix(early.tasks,early,false,10)
    expect(batch.items[0].key).toBe('formula:'+id)
    expect(batch.items).toHaveLength(4)
    expect(batch.items.find(n=>n.key==='check:'+id)?.lane).toBe('variant')
    expect(batch.items.some(n=>n.key==='step:'+q.id)).toBe(true)
    const later=available(now+DAY)
    expect(readMix(batch,later)).toBeUndefined()
    expect(mix(later.tasks,later,false,10).items.length).toBe(3)
    expect(readyOriginals(later.due,5).map(v=>v.id)).toEqual([q.id])
  })
  it('保留卷和在考同题无法从昨日组、到期项或新题混入。旧题可复习，原题有草稿时让路',()=>{
    const view=available(now+1200000)
    const one=makeMix([view.byKey.get('step:'+q.id)! as ShortTask],view)
    const active=makeRun(1,'mock','在考',[asEntry(twin)],180)
    for(const policy of [reviewLimits([{track:1,reserved:[2026]}],[]),reviewLimits([],[active])]){
      const restricted=schedule(studyView(d,policy),h,policy,true,now+DAY)
      expect(restricted.tasks.some(v=>v.id===q.id)).toBe(false)
      expect(readMix(one,restricted)).toBeUndefined()
      expect(restricted.due.length).toBe(3)
    }
    const f={...step,pending:{response:'待完成',paperWork:false,time:now,flag:false}}
    const held=schedule(d,historyOf([wrong],[f]),free,true,now+DAY)
    expect(readyOriginals(held.due,1)).toEqual([])
    expect(held.due.filter(v=>canMix(v,held))).toHaveLength(0)
    const recalled=d.byId.get('p2-2027-17')!
    const note=memo('question',recalled.id,{step:addDecision(undefined,recalled.teaching!.card!.stamp,day,-1)})
    expect(schedule(d,historyOf([],[note]),free,false,now+DAY).due[0].id).toBe(recalled.id)
  })
  it('跨日、换卷、重复键、版本和作答类型不匹配时失效。首答改变推荐顺序后仍指向原问法',()=>{
    const first=schedule(d,empty,free,true,now)
    const items=['check:'+id,'repair:'+id,'step:'+q.id,'formula:'+id].map(k=>first.byKey.get(k) as ShortTask)
    const raw=makeMix(items,first)
    const check=memo('check',id,{checks:addCheck(undefined,r.stamp,'basic',-1,day)})
    const second=schedule(d,historyOf([],[check,repair,step,formula]),free,true,now)
    const {items:saved}=readMix(raw,second)!
    expect(saved.map((v,i)=>resultOf(v,raw.items[i])?.label)).toEqual(['先看解析','先看提示','先看依据','忘记了'])
    expect(items.every((v,i)=>!resultOf(v,raw.items[i]))).toBe(true)
    for(const patch of [{day:'2027-01-01'},{track:1},{at:-1},{at:5},{items:[]},{items:[null]},
      {items:[...raw.items,raw.items[0]]},{items:[{...raw.items[0],lane:'evil'}]},
      {items:[{...raw.items[1],stamp:'0'}]},{items:[{...raw.items[3],prior:'a/7'}]}])
      expect(readMix({...raw,...patch},second)).toBeUndefined()
  })
  it('两个页面并发创建同一组重练只开一份，重练中能返回，预览后锁卷也不能出题',async()=>{
    const db=create(),s=available(now+DAY)
    const rows=readyOriginals(s.due,1)
    await db.runs.add(wrong)
    await db.setProfile(1,p=>{p.reserved=[2026]})
    const start=()=>startRetry(db,d,rows,now+DAY)
    await expect(start()).rejects.toThrow(/变动/)
    await db.setProfile(1,p=>{p.reserved=[]})
    const res=await Promise.allSettled([start(),start()])
    expect(res.filter(v=>v.status==='fulfilled')).toHaveLength(1)
    const ctx=await db.overview(2)
    expect(ctx.runs.length).toBe(2)
    const next=schedule(d,historyOf(ctx.runs,ctx.notes),free,true,now+DAY)
    expect(next.due[0]).toMatchObject({resume:'/run/'+ctx.runs.find(v=>v.mode==='retry')!.id+'?at=0'})
    expect(readyOriginals(next.due,1)).toHaveLength(0)
  })
  it('两个页面重复翻公式不增加间隔。更新保留星标、笔记并校验卷种',async()=>{
    const db=create()
    await db.setNote(2,'formula',id,n=>{n.star=true;n.text='先比阶'})
    const submit=()=>rateFormula(db,2,id,ratingKey(),true,now)
    const out=await Promise.allSettled([submit(),submit()])
    expect(out.filter(r=>r.status==='fulfilled')).toHaveLength(1)
    const latest=async()=>(await db.overview(2)).notes[0]
    expect(await latest()).toMatchObject({star:true,text:'先比阶',level:1,due:now+DAY})
    await rateFormula(db,2,id,ratingKey(await latest()),false,now+DAY)
    expect(await latest()).toMatchObject({level:0,due:now+DAY+600000})
    expect(()=>rateFormula(db,2,'marginal',ratingKey(),true)).toThrow(/卷种/)
  })
})
