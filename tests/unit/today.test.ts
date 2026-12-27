import 'fake-indexeddb/auto'
import {readFileSync} from 'node:fs'
import {it,describe,expect,afterEach} from 'vitest'
import {RoomDB} from '../../src/core/store'
import {activeDay,beginLesson,pinLesson,practicePicks,recommendations,viewToday} from '../../src/core/today'
import {historyOf,localDay,keyOf,DAY,freshProfile,type Note} from '../../src/core/history'
import {addCheck} from '../../src/core/checks'
import {readingOf} from '../../src/core/classroom'
import {reviewLimits} from '../../src/core/atlas'
import {dataFor,topicIndex,hasTopic} from '../../src/core/library'
import {makeRun,asEntry,reduceRun,stepPoints} from '../../src/core/run'
import {tracks,type Question} from '../../src/core/model'
import type {ByTrack} from '../../src/core/teaching'
import {checkBackup,mergeBackup,exportBackup} from '../../src/core/exchange'

const databases:RoomDB[]=[]
function create(){const db=new RoomDB(crypto.randomUUID());databases.push(db);return db}
afterEach(async()=>{for(const d of databases.splice(0))await d.delete()})
const none=historyOf([],[]),limits=reviewLimits([],[])
const now=new Date(2027,1,3,10,0).getTime()
const basic=dataFor(2,[],[],[])
const all=tracks.map(t=>{
  const gs:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+t+'.json','utf8'))
  return dataFor(t,Object.entries(gs).map(([id,g])=>{
    const year=+id.slice(3,7)
    return {id,topic:g.topic,chapter:topicIndex.get(g.topic)!.chapter,kind:g.kind,points:g.points,scope:String(t),teaching:g.guide,
      paper:{year,track:t,no:+id.slice(-2),stemVersion:g.version}} as Question
  }),[],[])
})
const local=all[1]
const preview=(data=basic,topic='equivalent')=>{
  const t=recommendations(data,none,limits,now).find(a=>a.row.topic.id===topic)!
  return practicePicks(t,data,none,limits,true).map(x=>x.q.id)
}

describe('今日一课',()=>{
  it('三卷单独选起点，所有可选考点都能组成独立练习，纯离线无真题时仍有分步大题',()=>{
    const first=['derivative','equivalent','marginal']
    for(const d of all){
      const list=recommendations(d,none,limits,now)
      expect(list[0].row.topic.id).toBe(first[d.track-1])
      expect(list.length).toBe(d.topics.length)
      const portable=dataFor(d.track,[],[],[])
      for(const row of list){
        for(const source of [d,portable]){
          const picks=practicePicks(row,source,none,limits,true)
          expect(new Set(picks.map(i=>i.q.id)).size,row.row.topic.id).toBe(3)
          expect(picks.every(({q})=>hasTopic(q,row.row.topic.id)&&(!q.paper||q.paper.year<2027))).toBe(true)
          expect(picks.some(i=>i.q.focus)).toBe(true)
          expect(picks[0].q.paper).toBeUndefined()
        }
      }
    }
  })
  it('优先到期错题，定位最后一次分步失分，保留任一同题卷和进行中考试都能撤回建议',()=>{
    const q=local.byId.get('p2-2026-19')!
    const raw=makeRun(2,'practice','分步',[asEntry(q)],0,undefined,now)
    const reduce=(r:typeof raw,op:Parameters<typeof reduceRun>[1])=>reduceRun(r,op,local.byId,now)
    const grading=reduce(reduce(raw,{type:'paperWork',index:0}),{type:'submit'})
    const rubric=stepPoints(q)
    rubric[2]--
    const graded=reduce(grading,{type:'grade',index:0,value:q.points-1,rubric})
    const record=historyOf([graded],[])
    const next=now+DAY+1
    const pick=recommendations(local,record,limits,next)[0]
    expect(pick.needs[0]).toMatchObject({q:{id:q.id},step:{j:2},due:true})
    const list=practicePicks(pick,local,record,limits,true)
    expect(list[0]).toMatchObject({q:{id:q.id},why:'错题重练',newToTrack:false})
    expect(practicePicks(pick,local,record,limits,false).some(i=>i.q.paper)).toBe(false)
    const twin=all[0].byId.get('p1-2026-17')!
    const work=makeRun(1,'paper','数一',[asEntry(twin)],180,2026,now)
    for(const restricted of [reviewLimits([{track:1,reserved:[2026]}],[]),reviewLimits([],[work])]){
      const targets=recommendations(local,record,restricted,next)
      expect(targets.every(v=>!v.needs.length)).toBe(true)
      expect(practicePicks(pick,local,record,restricted,true).some(v=>v.q.id===q.id)).toBe(false)
    }
  })
  it('到期辨析和已读未测分别优先，保留原来的今日首答',()=>{
    const id='domain',reading=readingOf(id)!
    const topic:Note={track:2,kind:'topic',id:'eigen',key:keyOf(2,'topic','eigen'),seen:now,updated:now}
    expect(recommendations(basic,historyOf([],[topic]),limits,now)[0].row.topic.id).toBe('eigen')
    const checks=addCheck(undefined,reading.stamp,'variant',-1,localDay(now-DAY))
    const n:Note={track:2,kind:'check',id,key:keyOf(2,'check',id),checks,updated:now-DAY}
    const due=recommendations(basic,historyOf([],[topic,n]),limits,now)
    expect(due[0]).toMatchObject({row:{topic:{id:'domain'}},lane:'variant',rank:1})
    const p=freshProfile(2)
    p.today={id:crypto.randomUUID(),day:localDay(now),topic:'eigen',lane:'basic'}
    const model=viewToday(basic,historyOf([],[topic,n]),p,limits,now)
    expect(model.target.row.topic.id).toBe('eigen')
    expect(activeDay(p,now+DAY)).toBeUndefined()
  })
  it('不覆盖草稿或正在练的题，也不从回忆版补题',()=>{
    const wanted=preview()
    const first=wanted[0],second=wanted[1]
    const n:Note={track:2,id:first,kind:'question',key:keyOf(2,'question',first),updated:now,pending:{time:now,paperWork:true,response:'',flag:false}}
    const r=makeRun(2,'practice','练习',[asEntry(basic.byId.get(second)!)])
    const hist=historyOf([r],[n])
    const row=recommendations(local,hist,limits,now).find(v=>v.row.topic.id==='equivalent')!
    const candidates=practicePicks(row,local,hist,limits,true)
    expect(candidates.every(x=>![first,second].includes(x.q.id)&&x.q.paper?.year!==2027)).toBe(true)
  })
  it('双页同时开练只写一份，学习记录可以导出和恢复，换课不覆盖旧练习',async()=>{
    const db=create(),b=create(),ids=preview()
    const start=()=>beginLesson(db,basic,undefined,'equivalent','basic',ids,now)
    const sessions=await Promise.all([start(),start()])
    expect(sessions[0].id).toBe(sessions[1].id)
    const p=(await db.overview(2)).profile
    expect(p.today?.run).toBe(sessions[0].id)
    const raw=await exportBackup(db)
    expect(raw.runs.length).toBe(1)
    await mergeBackup(b,raw)
    expect((await b.overview(2)).profile.today).toEqual(p.today)
    await expect(pinLesson(db,2,undefined,'domain','variant',now)).rejects.toThrow(/变动/)
    await pinLesson(db,2,p.today!.id,'domain','variant',now)
    await pinLesson(db,3,undefined,'marginal','variant',now)
    const r=await db.overview(2)
    expect(r.profile.today).toMatchObject({topic:'domain',lane:'variant'})
    expect(r.profile.today?.run).toBeUndefined()
    expect(r.runs).toEqual([sessions[0]])
    expect((await db.overview(3)).profile.today?.topic).toBe('marginal')
    for(const patch of [{day:'2027-02-29'},{run:'invalid'},{topic:'marginal'},{lane:'C'},{topic:'__proto__'}]){
      expect(()=>checkBackup({...raw,profiles:[{...p,today:{...p.today,...patch}}]})).toThrow()
    }
    expect(checkBackup({...raw,profiles:[freshProfile(2)]}).profiles[0].today).toBeUndefined()
  })
  it('开练前已保留试卷或题目临时变化，原预览不得写入',async()=>{
    const db=create(),ids=preview(local)
    const id=ids.find(i=>i.startsWith('p2-'))!
    expect(id).toBeTruthy()
    await db.setProfile(2,p=>p.reserved=[Number(id.slice(3,7))])
    await expect(beginLesson(db,local,undefined,'equivalent','basic',ids,now)).rejects.toThrow(/变动/)
    await expect(beginLesson(db,local,undefined,'domain','basic',ids,now)).rejects.toThrow(/变动/)
    expect((await db.overview(2)).runs).toEqual([])
    expect((await db.overview(2)).profile.today).toBeUndefined()
  })
})
