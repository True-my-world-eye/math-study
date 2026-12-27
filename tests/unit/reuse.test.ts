import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {test,expect,afterEach} from 'vitest'
import {RoomDB} from '../../src/core/store'
import {backupParts,forTrack} from '../../src/core/backup-files'
import {tracks} from '../../src/core/model'
import {findPool,defaultMix,commitMix} from '../../src/core/custom'
import {courseOrder} from '../../src/core/course'
import {dataFor,topicIds} from '../../src/core/library'
import {additionPlan,appendToSet,changeSet,copyToDraft,inspectSet,makeSet,setProgress,trayStamp} from '../../src/core/sets'
import {asEntry,makeRun,reduceRun} from '../../src/core/run'
import {freshProfile,historyOf} from '../../src/core/history'
import {checkBackup,exportBackup,mergeBackup,parseCode} from '../../src/core/exchange'
import {packPoint,padKey,pagesSchema,readPoint,nextPad,savePad,maxPages,maxPageSize} from '../../src/core/pads'

const rooms:RoomDB[]=[]
const create=(name:string=crypto.randomUUID())=>{const db=new RoomDB(name);rooms.push(db);return db}
afterEach(async()=>{await Promise.all(rooms.splice(0).map(db=>db.delete()))})
const lines=['k'+packPoint({x:100,y:100})+packPoint({x:1024,y:768}),'rAAAA','eAAAA']
for(const t of tracks){
  const data=dataFor(t,[],[],[])
  const [a,b,c]=data.original
  const entries=[asEntry(b),{...asEntry(a),points:14}]
  test('数'+t+' 固定题单保留顺序、题面印记和分值，隔离个人作答并支持迁移',async()=>{
    const db=create(),other=create()
    const graded=makeRun(t,'practice','过往练习',entries)
    graded.items[0].response='草稿隐私内容'
    graded.items[0].flag=true
    const s=await makeSet(db,t,'  复习  ',graded.items,60,data.byId)
    expect(s.title).toBe('复习')
    expect(JSON.stringify(s)).not.toContain('草稿隐私')
    expect(parseCode(s.code)).toMatchObject({track:t,mode:'custom',minutes:60,items:entries})
    const file=await exportBackup(db)
    expect(file.sets).toEqual([s])
    expect(await mergeBackup(other,file)).toEqual({changed:1,skipped:0})
    expect(await mergeBackup(other,file)).toEqual({changed:0,skipped:1})
    await changeSet(other,s,'新名称')
    expect((await other.sets.get(s.id))?.title).toBe('新名称')
    await expect(changeSet(other,s)).rejects.toThrow(/更改/)
    const fresh=await other.sets.get(s.id)
    await changeSet(other,fresh!)
    expect(await other.sets.count()).toBe(0)
    expect(()=>checkBackup({...file,sets:[s,s]})).toThrow()
    expect(()=>checkBackup({...file,sets:[{...s,track:t===1?2:1}]})).toThrow()
    expect(()=>checkBackup({...file,sets:[{...s,code:s.code+'a'}]})).toThrow()
    expect(()=>checkBackup({...file,sets:[{...s,response:'x'}]})).toThrow()
  })
  test('数'+t+' 追加题目保留原分值与计时，跳过重复且不覆盖并发修改',async()=>{
    const db=create()
    const s=await makeSet(db,t,'专题',entries,55,data.byId)
    const extra=[asEntry(a),asEntry(c),asEntry(c)]
    const proposed=additionPlan(s,extra,data.byId,[],new Map())
    expect(proposed).toMatchObject({initial:2,added:1,skipped:2,minutes:55,warning:''})
    expect(additionPlan(s,extra,data.byId,[],new Map([[b.id,true]])).warning).toContain('考试')
    const altered=new Map(data.byId)
    altered.set(a.id,{...a,prompt:'替换过的题目'})
    await expect(appendToSet(db,t,s,extra,altered)).rejects.toThrow(/版本/)
    const revised=await appendToSet(db,t,s,extra,data.byId)
    expect(revised).toMatchObject({id:s.id,title:'专题',created:s.created})
    expect(parseCode(revised.code)).toMatchObject({minutes:55,items:[...entries,asEntry(c)]})
    await expect(appendToSet(db,t,s,extra,data.byId)).rejects.toThrow(/更改/)
    await expect(appendToSet(db,t,revised,extra,data.byId)).rejects.toThrow(/无需重复/)
    await expect(appendToSet(db,t,revised,data.original.slice(0,101).map(asEntry),data.byId)).rejects.toThrow(/超过 100/)
    expect(await db.sets.get(s.id)).toEqual(revised)
  })
  test('数'+t+' 题单更新、草稿并发修改、缺题和考试保护',async()=>{
    const db=create()
    const s=await makeSet(db,t,'训练',entries,30,data.byId)
    expect(inspectSet(s,new Map(),[],new Map()).warning).toContain('资料库')
    expect(inspectSet(s,data.byId,[],new Map([[a.id,true]])).warning).toContain('考试')
    const altered=new Map(data.byId)
    altered.set(b.id,{...b,prompt:'修改后'})
    expect(inspectSet(s,altered,[],new Map()).warning).toContain('试题版本')
    const before=trayStamp(freshProfile(t))
    await db.setProfile(t,p=>{p.tray=[c.id]})
    await expect(copyToDraft(db,s,data.byId,before)).rejects.toThrow(/刚刚/)
    const p=await db.profiles.get(t)
    const r=makeRun(t,'custom','测验',entries)
    await db.runs.add(r)
    await expect(copyToDraft(db,s,data.byId,trayStamp(p!))).rejects.toThrow(/正在作答/)
    await expect(makeSet(db,t,'测验',entries,0,data.byId)).rejects.toThrow(/正在作答/)
    await db.act(r.id,{type:'submit'},data.byId)
    const draft=await copyToDraft(db,s,data.byId,trayStamp(p!))
    expect(draft.tray).toEqual([b.id,a.id])
    expect(draft.draft?.weights[a.id]).toBe(14)
    expect(draft.draft?.minutes).toBe(30)
    await db.setProfile(t,p=>p.tray.reverse())
    expect(parseCode((await db.sets.get(s.id))!.code).items).toEqual(entries)
    const revised=await makeSet(db,t,'重组',[asEntry(c)],10,data.byId,s)
    expect(revised.id).toBe(s.id)
    expect(revised.updated).toBeGreaterThan(s.updated)
    await expect(makeSet(db,t,'冲突',entries,0,data.byId,s)).rejects.toThrow()
    expect(await db.sets.count()).toBe(1)
  })
  test('数'+t+' 演算随单题交卷转入本次作答，重做时不带入答案',async()=>{
    const db=create(),target=create()
    const pad=nextPad({track:t,qid:a.id},[lines,['bAAAA']])
    await savePad(db,pad)
    const {run}=await db.single(t,a,undefined,{paperWork:true,response:'',flag:false},'单题')
    const id=run!.id
    expect(await db.pads.get(pad.key)).toBeUndefined()
    const key=padKey(t,a.id,id),saved=(await db.pads.get(key))!
    expect(saved.pages).toEqual(pad.pages)
    expect(saved.revision).not.toBe(pad.revision)
    expect(saved.run).toBe(id)
    await expect(savePad(db,saved,saved.revision)).rejects.toThrow(/已/)
    const next=makeRun(t,'practice','再做一次',[asEntry(a)])
    await db.runs.add(next)
    expect(await db.pads.get(padKey(t,a.id,next.id))).toBeUndefined()
    const upload=await exportBackup(db)
    await mergeBackup(target,upload)
    expect(await target.pads.get(key)).toEqual(saved)
    expect(()=>checkBackup({...upload,pads:[saved,saved]})).toThrow()
    expect(()=>checkBackup({...upload,pads:[{...saved,key:'wrong'}]})).toThrow()
    expect(()=>checkBackup({...upload,runs:[next]})).toThrow(/草稿/)
    expect(()=>checkBackup({...upload,pads:[{...saved,pages:[['<script>']]}]})).toThrow()
    expect(()=>checkBackup({...upload,pads:[{...saved,pages:[['babc']]}]})).toThrow()
  })
  test('数'+t+' 连续落笔、跨页冲突、练习核对后只读、保留原题草稿',async()=>{
    const db=create(),r=makeRun(t,'practice','练习',entries)
    await db.runs.add(r)
    const address={track:t,qid:b.id,run:r.id}
    const one=nextPad(address,[lines.slice(0,1)])
    const two=nextPad(address,[lines.slice(0,2)])
    const three=nextPad(address,[lines])
    await Promise.all([savePad(db,one),savePad(db,two,one.revision),savePad(db,three,two.revision)])
    expect((await db.pads.get(one.key))!.revision).toBe(three.revision)
    await expect(savePad(db,two,one.revision)).rejects.toThrow(/另一页/)
    await db.act(r.id,{type:'reveal',index:0},data.byId)
    await expect(savePad(db,two,three.revision)).rejects.toThrow(/核对/)
    const exam=makeRun(t,'custom','测验',entries)
    await db.runs.add(exam)
    await expect(savePad(db,nextPad({track:t,qid:b.id},[lines]))).rejects.toThrow(/考试/)
    await savePad(db,nextPad({track:t,run:exam.id,qid:b.id},[lines]))
    expect(await db.pads.count()).toBe(2)
  })
}
test('题单仅按最后一次已评分作答统计',()=>{
  const data=dataFor(2,[],[],[]),items=data.original.slice(0,3).map(asEntry)
  const r=reduceRun(makeRun(2,'practice','练习',items.slice(0,2),0,undefined,5000),{type:'submit'},data.byId,5100)
  r.items[0].flag=true;r.items[1].earned=r.items[1].points
  const outcome=setProgress(items,historyOf([r],[]))
  expect(outcome).toEqual({fresh:[items[2]],marked:[items[0]],missed:[items[0]],solved:1})
})
test('草稿尺寸、格式与归一化坐标',()=>{
  expect(pagesSchema.safeParse([...Array(maxPages+1)].map(()=>lines)).success).toBe(false)
  expect(pagesSchema.safeParse([['k'+'A'.repeat(maxPageSize)]]).success).toBe(false)
  expect(pagesSchema.safeParse([['gAAAA']]).success).toBe(false)
  expect(readPoint(packPoint({x:-2,y:1200}),0)).toEqual({x:0,y:768})
  for(let k=0;k<1000;k++){
    const p={x:k,y:k%769},decoded=readPoint(packPoint(p),0)
    expect(Math.abs(p.x-decoded.x)).toBeLessThan(.13)
    expect(Math.abs(p.y-decoded.y)).toBeLessThan(.1)
  }
})
test('旧数据库原位增加题单与演算表，导入原备份不改变旧记录',async()=>{
  const name=crypto.randomUUID(),legacy=new Dexie(name)
  legacy.version(1).stores({runs:'id,track,updated,state',notes:'key,track,kind,updated',profiles:'track'})
  const profile={...freshProfile(2),dailySize:28,updated:Date.now()}
  await legacy.table('profiles').put(profile)
  legacy.close()
  const db=create(name)
  const exported=await exportBackup(db)
  expect(exported).toEqual({format:'kaoyan-math-1',exported:expect.any(Number),profiles:[profile],notes:[],runs:[]})
  expect(await db.pads.count()).toBe(0)
  expect(await db.sets.count()).toBe(0)
  expect(await mergeBackup(db,exported)).toEqual({changed:0,skipped:1})
})

test('仅迁移指定卷种，含演算的大备份按记录分片，逐份可验、可乱序导入',async()=>{
  const db=create(),restored=create()
  for(const t of tracks){
    const data=dataFor(t,[],[],[])
    const items=data.original.slice(0,5).map(asEntry)
    await db.setProfile(t,p=>{p.tray=items.map(i=>i.qid)})
    await makeSet(db,t,'单元自测',items,0,data.byId)
    const r=makeRun(t,'practice','题单练习',items)
    await db.runs.put(r)
    for(const i of items){
      const pad=nextPad({track:t,qid:i.qid,run:r.id},[['k'+'A'.repeat(648)]])
      await savePad(db,pad)
    }
  }
  const data=await exportBackup(db)
  expect(backupParts(data)).toEqual([data])
  const portion=checkBackup(forTrack(data,2))
  expect(portion.sets).toHaveLength(1)
  expect(portion.pads).toHaveLength(5)
  expect(portion.runs.every(row=>row.track===2)).toBe(true)
  const parts=backupParts(data,2450)
  expect(parts.length).toBeGreaterThan(4)
  for(const part of parts.reverse()){
    expect(new TextEncoder().encode(JSON.stringify(part)).length).toBeLessThanOrEqual(2450)
    await mergeBackup(restored,part)
  }
  const result=await exportBackup(restored)
  expect({...result,exported:0}).toEqual({...data,exported:0})
  expect(()=>backupParts(data,150)).toThrow()
})

for(const t of tracks){
  test('数'+t+' 已读范围与选题条件取交集，交叉考点全部读完才入选',async()=>{
    const db=create(),data=dataFor(t,[],[],[])
    const target=data.original.find(q=>topicIds(q).length>1&&topicIds(q).every(id=>data.topicsMap.has(id)))!
    const f={...defaultMix(freshProfile(t),false),topics:[target.topic],studied:true,order:'guided' as const}
    const h=async()=>historyOf([],await db.notes.toArray())
    const mark=async(id:string,read:boolean)=>db.setNote(t,'topic',id,n=>{n.read=read})
    expect(findPool(data,await h(),f).rows).toHaveLength(0)
    await mark(target.topic,true)
    expect(findPool(data,await h(),f).rows).not.toContain(target)
    for(const id of topicIds(target))await mark(id,true)
    expect(findPool(data,await h(),f).rows).toContain(target)
    await mark(target.topic,false)
    await expect(commitMix(db,data,f,[target.id],'practice')).rejects.toThrow(/记录已更新/)
    for(const v of data.topics)await mark(v.id,true)
    const ids=courseOrder(data).topics.map(tp=>tp.id)
    const positions=findPool(data,await h(),{...f,topics:[]}).rows.map(q=>ids.indexOf(q.topic))
    expect(positions).toEqual(positions.slice().sort((a,b)=>a-b))
    await commitMix(db,data,f,[target.id],'practice')
    expect((await exportBackup(db)).runs[0].mix?.studied).toBe(true)
  })
}
test('一笔演算即可续做，清空、随题归档和删除作答均不导致孤立数据',async()=>{
  const db=create(),other=create(),data=dataFor(2,[],[],[]),q=data.original[0]
  const pad=nextPad({track:2,qid:q.id},[lines])
  await savePad(db,pad)
  const notes=(await db.overview(2)).notes
  expect(notes).toHaveLength(1)
  expect(notes[0].inkAt).toBeGreaterThan(0)
  const f={...defaultMix(freshProfile(2),false),status:'new' as const}
  expect(findPool(data,historyOf([],notes),f).rows).not.toContain(q)
  await expect(commitMix(db,data,f,[q.id],'practice')).rejects.toThrow()
  const backup=await exportBackup(db)
  expect(backup.notes).toHaveLength(0)
  await mergeBackup(other,backup)
  expect((await other.overview(2)).notes).toEqual(notes)
  const clear=nextPad({track:2,qid:q.id},[[]])
  await savePad(other,clear,pad.revision)
  expect((await other.overview(2)).notes).toHaveLength(0)
  const {run}=await db.single(2,q,undefined,{response:'',flag:false,paperWork:true},'手写作答')
  expect(await db.padHeads.count()).toBe(0)
  expect((await exportBackup(db)).pads).toHaveLength(1)
  await expect(db.discardRun({...run!,updated:0})).rejects.toThrow()
  await db.discardRun(run!)
  expect(await db.pads.count()).toBe(0)
  expect((await exportBackup(db)).runs).toHaveLength(0)
})
