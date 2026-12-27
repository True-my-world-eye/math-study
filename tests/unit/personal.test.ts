import 'fake-indexeddb/auto'
import {expect,test} from 'vitest'
import {activePersonal,dataFor} from '../../src/core/library'
import {freshProfile,historyOf,keyOf} from '../../src/core/history'
import {RoomDB} from '../../src/core/store'
import {checkBackup,exportBackup,mergeBackup,paperCode,parseCode,verifyPaper} from '../../src/core/exchange'
import {archiveQuestion,keepQuestion,mergeQuestions,exportQuestions,questionsOf,newWriting,prepareWriting,type Authored} from '../../src/core/personal'
import {asEntry,makeRun,stepPoints} from '../../src/core/run'
import {studyView,reviewLimits} from '../../src/core/protection'
import {defaultMix,findPool,commitMix,mixSchema} from '../../src/core/custom'
import {tracks} from '../../src/core/model'

const example:Authored={topic:'domain',source:'错题 1',prompt:'求 $\\log_2 8$ 的值。',options:['1','2','3','4'],answer:'C',steps:['写成 $2^3=8$。'],kind:'choice',points:5}
const mine=mixSchema.parse({...defaultMix(freshProfile(2),false),sources:['personal']})
test('输入公式、题型与分值检查，拒绝不完整或无法渲染的题面',()=>{
  const v=newWriting('domain',example)
  expect(prepareWriting(v,2)).toEqual({entry:example})
  expect(prepareWriting({...v,kind:'fill',number:'sqrt(4)'},2).entry?.answer).toBe('sqrt(4)')
  expect(prepareWriting({...v,kind:'fill',number:''},2).entry?.answer).toBeUndefined()
  expect(prepareWriting({...v,kind:'written'},2).entry?.options).toBeUndefined()
  for(const bad of [{key:''},{points:'1.5'},{topic:'stokes'},{points:'-1'},{prompt:'未配对 $x'},{prompt:'$\\invalid{}$'},
    {prompt:'$\\href{http://example.org}{test}$'},{prompt:'$\\htmlStyle{position:fixed}{abc}$'},{solution:''},{solution:'x\n'.repeat(13)},
    {options:['1','1','2','3']},{options:['1','2','3','']},{number:'x+1',kind:'fill' as const}]){
    expect(prepareWriting({...v,...bad},2).error,JSON.stringify(bad)).toBeTruthy()
  }
})
for(const t of tracks)test('自录题与系统题库隔离，考试保护、旧题版次及两种迁移方式 '+t,async()=>{
  const db=new RoomDB('mine-'+t),peer=new RoomDB('mine-other-'+t)
  const read=async(conn=db)=>{
    const {notes,profile,runs}=await conn.overview(t)
    return {data:dataFor(t,[],[],profile.reserved,questionsOf(notes)),h:historyOf(runs,notes),runs}
  }
  try{
    const id=await keepQuestion(db,t,example)
    const {data,h}=await read()
    expect(data.bank.every(q=>!q.personal)).toBe(true)
    expect(data.byId.get(id)?.personal?.source).toBe('错题 1')
    expect(findPool(data,h,mine).rows.map(q=>q.id)).toEqual([id])
    expect(findPool(data,h,{...mine,sources:['personal','basic','method']}).rows.length).toBe(data.original.length+1)
    const q=data.byId.get(id)!
    const exam=makeRun(t,'custom','试卷',[asEntry(q)])
    await db.runs.add(exam)
    expect(activePersonal(studyView(data,reviewLimits([],[exam])))).toHaveLength(0)
    await expect(commitMix(db,data,mine,[id],'practice')).rejects.toThrow(/更新/)
    await expect(archiveQuestion(db,t,id,true)).rejects.toThrow(/交卷/)
    await expect(keepQuestion(db,t,{...example,prompt:'新题'},id)).rejects.toThrow(/交卷/)
    await expect(exportQuestions(db,t)).rejects.toThrow(/交卷/)
    await db.actMany(exam.id,[{type:'answer',index:0,value:'C'},{type:'submit'}],data.byId)
    expect((await db.runs.get(exam.id))?.items[0].earned).toEqual(5)
    await db.setNote(t,'question',id,n=>{n.star=true;n.text='我的私人笔记'})
    const next=await keepQuestion(db,t,{...example,prompt:'另一道同类题。'},id)
    expect(next).not.toBe(id)
    const current=await read()
    expect(current.h.reviews.get(id)?.latest.i.earned).toBe(5)
    expect(current.data.byId.get(id)?.prompt).toBe(example.prompt)
    expect(activePersonal(current.data).map(q=>q.id)).toEqual([next])
    await expect(commitMix(db,data,mine,[id],'append')).rejects.toThrow(/更新/)
    await commitMix(db,current.data,mine,[next],'append')
    const code=parseCode(paperCode(exam,current.data.byId))
    expect(()=>verifyPaper(code,dataFor(t,[],[],[]).byId,[])).toThrow(/自录题/)
    const file=await exportQuestions(db,t)
    expect(JSON.stringify(file)).not.toContain('我的私人笔记')
    await expect(mergeQuestions(peer,t===1?2:1,file)).rejects.toThrow(/切换/)
    expect(await mergeQuestions(peer,t,file)).toEqual({added:2,skipped:0})
    expect(await mergeQuestions(peer,t,file)).toEqual({added:0,skipped:2})
    expect(()=>verifyPaper(code,(current.data).byId,[])).not.toThrow()
    const copy=await read(peer)
    expect(()=>verifyPaper(code,copy.data.byId,[])).not.toThrow()
    const edited=structuredClone(file)
    edited.entries[0].personal.entry.prompt='冲突'
    await expect(mergeQuestions(peer,t,edited)).rejects.toThrow(/冲突/)
    const backup=await exportBackup(db)
    expect(()=>checkBackup({...backup,notes:[]})).toThrow(/缺少|不匹配/)
    await mergeBackup(peer,backup)
    const transferred=await read(peer)
    expect(transferred.h.marks.get(keyOf(t,'question',id))?.text).toBe('我的私人笔记')
    expect(transferred.runs).toHaveLength(1)
    expect(transferred.data.personal).toHaveLength(2)
    await archiveQuestion(peer,t,id,false)
    expect(activePersonal((await read(peer)).data)).toHaveLength(2)
    const forged=structuredClone(backup)
    forged.notes[0].personal!.entry.prompt='篡改同编号内容'
    await expect(mergeBackup(peer,forged,true)).rejects.toThrow(/同一题号/)
    expect((await read(peer)).data.byId.get(id)?.prompt).toBe(example.prompt)
  }finally{await db.delete();await peer.delete()}
})
test('任意精确数值和分步自评记录迁移，题目与评分不一致时拒绝',async()=>{
  const db=new RoomDB('personal-rubric')
  try{
    const fill=await keepQuestion(db,2,{topic:'domain',source:'练习',prompt:'计算 $1/2$。',kind:'fill',answer:'1/2',points:5,steps:['化成小数得 $0.5$。']})
    const written=await keepQuestion(db,2,{topic:'domain',source:'演算',prompt:'解答。',kind:'written',points:11,steps:['读题。','验算。']})
    const data=dataFor(2,[],[],[],questionsOf(await db.notes.toArray()))
    await commitMix(db,data,mine,[fill,written],'practice')
    const run=(await db.runs.toArray())[0]
    const q=data.byId.get(written)!
    expect(stepPoints(q)).toEqual([5,6])
    const state=await db.actMany(run.id,[{type:'answer',index:0,value:'0.5'},{type:'answer',index:1,value:'第一步'},{type:'submit'},{type:'grade',index:1,value:5,rubric:[5,0]}],data.byId)
    expect(state.state).toBe('done')
    expect(state.items[0].earned).toBe(5)
    const valid=await exportBackup(db)
    valid.runs[0].items[1].rubric=[1,2,2]
    expect(()=>checkBackup(valid)).toThrow(/不匹配/)
  }finally{await db.delete()}
})
