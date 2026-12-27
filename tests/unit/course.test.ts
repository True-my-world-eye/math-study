import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import {courseOrder,courseProgress,setCoursePosition,startLessonPractice,lessonReturn} from '../../src/core/course'
import {RoomDB} from '../../src/core/store'
import {readingOf} from '../../src/core/classroom'
import {dataFor} from '../../src/core/library'
import {tracks} from '../../src/core/model'
import {freshProfile,historyOf,keyOf} from '../../src/core/history'
import {exportBackup,checkBackup,mergeBackup} from '../../src/core/exchange'

for(const t of tracks)test('数'+t+' 按先修顺序无重无漏，跨科目相连，查阅不占用书签',async()=>{
  const data=dataFor(t,[],[],[])
  const {topics,units}=courseOrder(data)
  const ids=topics.map(v=>v.id)
  expect(ids.length).toBe([0,248,151,203][t])
  expect(ids.toSorted()).toEqual(data.topics.map(v=>v.id).toSorted())
  expect(ids[0]).toBe('domain')
  expect(units.length).toBe(data.chapters.length)
  expect(topics[units.find(v=>v.chapter.id==='l01')!.offset].id).toBe('det-sign')
  expect(ids.includes('marginal')).toBe(t===3)
  expect(ids.includes('stokes')).toBe(t===1)
  for(const [j,id] of ids.entries()){
    for(const k of readingOf(id)!.needs){
      expect(ids.indexOf(k),id+' 之前要有 '+k).toBeGreaterThanOrEqual(0)
      expect(ids.indexOf(k),id+' 之前要有 '+k).toBeLessThan(j)
    }
  }
  const db=new RoomDB('course-'+t)
  const copy=new RoomDB('course-copy-'+t)
  try{
    const get=async()=>{
      const {profile,notes}=await db.overview(t)
      return courseProgress(data,historyOf([],notes),profile)
    }
    expect((await get()).pos).toBe(0)
    await setCoursePosition(db,data,'domain')
    await db.setNote(t,'topic','equivalent',n=>{n.seen=Date.now()})
    expect((await get()).current.id).toBe('domain')
    expect((await get()).count).toBe(0)
    expect(await setCoursePosition(db,data,'domain',true)).toBe('/topic/compose?course=1')
    expect((await get()).pos).toBe(1)
    expect((await get()).count).toBe(1)
    expect(await setCoursePosition(db,data,ids[ids.indexOf('det-sign')-1],true)).toBe('/topic/det-sign?course=1')
    const backup=await exportBackup(db)
    await mergeBackup(copy,backup)
    expect((await copy.overview(t)).profile.course?.at).toBe('det-sign')
    expect((await copy.notes.get(keyOf(t,'topic','domain')))?.read).toBe(true)
    expect(()=>checkBackup({...backup,profiles:[{...backup.profiles[0],course:{at:t===1?'marginal':'stokes'}}]})).toThrow()
    expect(await setCoursePosition(db,data,ids.at(-1)!,true)).toBe('/course?report=1')
    expect((await get()).current.id).toBe('compose')
    expect((await get()).finished).toBe(false)
    await db.notes.bulkPut(ids.map(id=>({track:t,key:keyOf(t,'topic',id),kind:'topic' as const,id,read:true,updated:Date.now()})))
    expect((await get()).finished).toBe(true)
    expect((await get()).current.id).toBe('domain')
    expect(await db.profiles.get(t===1?2:1)).toBeUndefined()
    expect(()=>checkBackup({...backup,profiles:[freshProfile(t)]})).not.toThrow()
  }finally{await db.delete();await copy.delete()}
})

for(const t of tracks)test('数'+t+' 随堂练习可重入和迁移，复查旧成绩不能改动后来的书签',async()=>{
  const db=new RoomDB('classroom-work-'+t)
  const copy=new RoomDB('classroom-work-copy-'+t)
  const data=dataFor(t,[],[],[])
  try{
    await setCoursePosition(db,data,'domain')
    const start=()=>startLessonPractice(db,data,'domain',true)
    const both=await Promise.all([start(),start()])
    expect(both[0]).toBe(both[1])
    expect(await db.runs.count()).toBe(1)
    const backup=await exportBackup(db)
    expect(backup.runs[0].items).toHaveLength(3)
    expect(backup.runs[0].lesson).toEqual({topic:'domain',guided:true})
    const altered={...backup,runs:[{...backup.runs[0],lesson:{topic:'compose',guided:true}}]}
    expect(()=>checkBackup(altered)).toThrow()
    await mergeBackup(copy,backup)
    expect(await startLessonPractice(copy,data,'domain',true)).toBe(both[0])
    const returnLink=async()=>lessonReturn((await copy.overview(t)).profile,backup.runs[0].lesson!)
    expect(await returnLink()).toBe('/topic/domain?section=tasks&course=1')
    await setCoursePosition(copy,data,'compose')
    expect(await returnLink()).toBe('/topic/domain?section=tasks')
    await expect(setCoursePosition(copy,data,'domain',true,true)).rejects.toThrow(/书签/)
    expect((await copy.overview(t)).profile.course?.at).toBe('compose')
    expect((await copy.notes.get(keyOf(t,'topic','domain')))?.read).not.toBe(true)
    await setCoursePosition(copy,data,'domain')
    expect(await setCoursePosition(copy,data,'domain',true,true)).toBe('/topic/compose?course=1')
    expect((await copy.notes.get(keyOf(t,'topic','domain')))?.read).toBe(true)
  }finally{await db.delete();await copy.delete()}
})
