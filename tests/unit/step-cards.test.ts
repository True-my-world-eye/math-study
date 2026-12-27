import 'fake-indexeddb/auto'
import {readFileSync} from 'node:fs'
import {test,expect} from 'vitest'
import {validChoice,stepRows,stepProgress,recordStep,forgetStep} from '../../src/core/step-cards'
import {checkBackup,exportBackup,mergeBackup} from '../../src/core/exchange'
import {historyOf,keyOf,localDay} from '../../src/core/history'
import {RoomDB} from '../../src/core/store'
import {tracks,type Question} from '../../src/core/model'
import {makeRun} from '../../src/core/run'
import {optionOrder,futureDay} from '../../src/core/checks'
import type {ByTrack} from '../../src/core/teaching'

const all=tracks.flatMap(track=>{
  const list:ByTrack=JSON.parse(readFileSync('.generated/coaching-'+track+'.json','utf8'))
  return Object.entries(list).map(([id,item])=>({id,kind:item.kind,scope:String(track),topic:item.topic,
    paper:{track,year:+id.slice(3,7)},teaching:item.guide} as Question))
})
const paperIds=readFileSync('content/annual-versions.txt','utf8').trim().split(/\r?\n/).map(line=>line.split(' ')[0])
const items=all.filter(q=>q.teaching?.card)
const day=localDay(Date.now()),tomorrow=futureDay(day,1)
const p=all.find(q=>q.id==='p2-2026-19')!
const card=p.teaching!.card!
const right=validChoice(card),wrong=(right+1)%3
test('各卷小问与本卷讲解对齐，跨日改变顺序，回应编号在本题中唯一',()=>{
  const set=new Set<string>()
  for(const q of items){
    const k=q.teaching!.card!
    expect(k.choices.filter(c=>c.correct)).toHaveLength(1)
    expect(q.teaching!.steps[k.at].title).toBeTruthy()
    expect(k.choices.every(c=>c.why&&c.text)).toBe(true)
    const place=[0,1,2].map(n=>optionOrder(k.stamp,'basic',futureDay(day,n)).indexOf(validChoice(k)))
    expect(new Set(place).size).toBe(3)
    set.add(k.stamp)
  }
  expect(set.size).toBe(items.length)
  expect(set.size).toBe(paperIds.length)
  expect(items.filter(q=>q.kind==='written').every(q=>q.teaching!.alternative)).toBe(true)
  for(const track of tracks)for(let year=1987;year<=2027;year++){
    const edition=items.filter(q=>q.paper!.track===track&&q.paper!.year===year)
    const expected=paperIds.filter(id=>id.startsWith('p'+track+'-'+year+'-')).sort()
    expect(expected.length).toBeGreaterThan(0)
    expect(edition.map(q=>q.id).sort()).toEqual(expected)
  }
})
test('首选判断与看解保存一次，草稿、笔记、收藏互不覆盖，备份可迁移和按题清除',async()=>{
  const db=new RoomDB('key-'+crypto.randomUUID()),dest=new RoomDB(crypto.randomUUID())
  try{
    const draft=await db.single(2,p,undefined,{response:'保留我的解法',flag:false,paperWork:false})
    await db.setNote(2,'question',p.id,n=>{n.text='我的记录';n.star=true})
    const a=await Promise.all([wrong,right,-1].map(line=>recordStep(db,p,day,line)))
    expect(a.every(log=>log.days.length===1&&log.days[0].line===wrong)).toBe(true)
    const raw=await exportBackup(db)
    const [n]=raw.notes
    expect(n.revision).toBe(draft.token)
    expect(n.step?.stamp).toBe(card.stamp)
    expect(raw.runs).toEqual([])
    for(const line of [-2,3]){
      const bad=structuredClone(raw)
      bad.notes[0].step!.days[0].line=line
      expect(()=>checkBackup(bad)).toThrow()
    }
    await mergeBackup(dest,raw)
    const key=keyOf(2,'question',p.id)
    const copy=await dest.notes.get(key)
    expect(copy).toEqual(n)
    const h=historyOf([],[copy!])
    const s=stepProgress(p,h,day)!
    expect(s.pending&&!s.due&&s.next===tomorrow).toBe(true)
    expect(stepRows(items,h,tomorrow,'due',false).selected).toEqual([p])
    expect(stepRows(items,h,tomorrow,'',false).selected[0]).toBe(p)
    expect(stepRows(items,h,tomorrow,'pending',false).selected).toEqual([p])
    expect(stepRows(items,h,day,'new',false).selected.length).toBe(items.length-1)
    expect(h.reviews.size).toBe(0)
    await forgetStep(dest,p,n.step!)
    const after=await dest.notes.get(key)
    expect(after?.step).toBeUndefined()
    expect(after).toMatchObject({star:true,pending:{response:'保留我的解法'},text:'我的记录',revision:draft.token})
  }finally{await db.delete();await dest.delete()}
})
test('其他标签页已保留或开考则在写入时拦下同题，交卷后可练习',async()=>{
  const db=new RoomDB(crypto.randomUUID())
  try{
    await db.setProfile(1,t=>t.reserved=[2026])
    await expect(recordStep(db,p,day,right)).rejects.toThrow(/保留/)
    await db.setProfile(1,t=>t.reserved=[])
    const r=makeRun(3,'paper','测试',[{qid:'p3-2026-19',points:10}])
    await db.runs.add(r)
    await expect(recordStep(db,p,day,right)).rejects.toThrow(/交卷/)
    expect(await db.notes.count()).toBe(0)
    await db.runs.update(r.id,{state:'grading'})
    const trail=await recordStep(db,p,day,-1)
    expect(trail.days[0].line).toBe(-1)
    await expect(forgetStep(db,p,{...trail,days:[]})).rejects.toThrow(/变动/)
    await forgetStep(db,p,trail)
    expect(await db.notes.count()).toBe(0)
  }finally{await db.delete()}
})
