import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import {dataFor,topicIds,uniqueKey} from '../../src/core/library'
import {defaultMix,findPool,commitMix,sourceOf,nextMix,mergeSelection,topicSelection,fitsTrack,mixSchema,examCounts} from '../../src/core/custom'
import {freshProfile,historyOf,keyOf} from '../../src/core/history'
import {RoomDB} from '../../src/core/store'
import {type Question,tracks} from '../../src/core/model'
import {asEntry,makeRun} from '../../src/core/run'
import {exportBackup,checkBackup,mergeBackup} from '../../src/core/exchange'

const h=historyOf([],[]),all=defaultMix(freshProfile(2),true)
function example(year:number,no:number,changes:Partial<NonNullable<Question['paper']>>={}):Question{
  const q=dataFor(2,[],[],[]).original.find(q=>q.topic==='domain'&&q.kind==='choice')!
  return {...q,id:'p2-'+year+'-'+String(no).padStart(2,'0'),
    paper:{year,no,label:String(no),track:2,variant:'',tag:'',q:[],a:[],text:'练习示例',...changes}}
}
for(const t of tracks)test('数'+t+' 跨科、跨章组合筛选与顺序换题',()=>{
  const data=dataFor(t,[],[],[]),base=defaultMix(freshProfile(t),false)
  const selected=(params:string)=>topicSelection(data,new URLSearchParams(params))
  expect(selected('topic=domain')).toEqual(['domain'])
  expect(selected('chapter=c01')).toEqual(data.topics.filter(v=>v.chapter==='c01').map(v=>v.id))
  expect(selected('subject=p')===undefined).toBe(t===2)
  expect(selected('topic=invalid')).toBeUndefined()
  expect(selected('unit=c01')).not.toContain('hospital')
  expect(selected('unit=c03')).toContain('hospital')
  expect(selected('unit=unknown')).toBeUndefined()
  const f=mixSchema.parse({...base,order:'course',topics:['domain','det-sign'],kinds:['choice','written'],count:100,main:true})
  const pool=findPool(data,h,f)
  expect(pool.rows.length).toBeGreaterThan(1)
  expect(pool.rows.every(q=>f.topics.includes(q.topic)&&f.kinds.includes(q.kind))).toBe(true)
  expect(pool.rows[0].chapter).toBe('c01')
  expect(pool.rows.at(-1)?.chapter).toBe('l01')
  const pack=nextMix(pool,f)
  expect(pack).toEqual(pool.rows)
  expect(new Set(pack.map(uniqueKey)).size).toBe(pack.length)
  const main=data.original.find(q=>topicIds(q).length>1)!
  const side={...base,topics:[topicIds(main)[1]]}
  expect(findPool(data,h,side).rows).toContain(main)
  expect(findPool(data,h,{...side,main:true}).rows).not.toContain(main)
  const totals=findPool(data,h,base)
  expect(totals.rows).toHaveLength(data.original.length)
  const methods=findPool(data,h,{...base,sources:['method']})
  expect(methods.rows.every(q=>sourceOf(q)==='method')).toBe(true)
  const previous=nextMix(totals,base).map(q=>q.id)
  expect(nextMix(totals,base,previous).some(q=>previous.includes(q.id))).toBe(false)
  expect(findPool(data,h,{...base,status:'wrong'}).rows).toHaveLength(0)
  expect(fitsTrack({...base,topics:['stokes']},t)).toBe(t===1)
})
test('年份、题源、主考点和旧题合并，关键词正确定位题号',()=>{
  const newer=example(2026,19,{related:['equivalent']})
  const copies=[example(1988,1,{group:'copy'}),example(1988,2,{group:'copy'})]
  const data=dataFor(2,[...copies,example(2024,1),example(2024,11),example(2024,21,{outside:true}),example(2025,2),example(2025,3,{debated:true}),newer],[],[2025])
  const f=mixSchema.parse({...all,sources:['annual'],from:1987,order:'latest'})
  const out=findPool(data,h,f)
  expect(out.duplicates).toBe(1)
  expect(out.annual).toBe(4)
  expect(out.rows[0]).toBe(newer)
  expect(examCounts(data,1987,2027)).toEqual({hold:2,year:0,usable:4,outside:1,repeated:1})
  expect(examCounts(data,2026,2027).usable).toBe(1)
  expect(findPool(data,h,{...f,query:'2024-1'}).rows.map(q=>q.id)).toEqual(['p2-2024-01'])
  expect(findPool(data,h,{...f,from:2026,topics:['equivalent']}).rows).toEqual([newer])
  expect(findPool(data,h,{...f,topics:['equivalent'],main:true}).rows).toHaveLength(0)
  expect(findPool(data,h,{...all,from:2026}).rows).toHaveLength(data.original.length+1)
  const run=makeRun(2,'practice','试题',[asEntry(copies[1])])
  const hist=historyOf([run],[])
  expect(findPool(data,hist,{...f,status:'new'}).rows).toHaveLength(3)
  expect(nextMix(out,{...f,count:3},out.rows.slice(0,3).map(q=>q.id))[0]).toBe(out.rows[3])
  for(const changes of [{topics:['domain','domain']},{count:0},{count:101},{sources:[]},{from:2026,through:2024}]){
    expect(mixSchema.safeParse({...f,...changes}).success).toBe(false)
  }
})
test('未做题避开草稿和已出题，收藏与待复习错题随记录筛选',()=>{
  const data=dataFor(2,[],[],[]),[a,b,c]=data.original
  const r=makeRun(2,'practice','选练',[asEntry(a),asEntry(b)])
  r.items[0].earned=0
  const pending={response:'a',flag:false,paperWork:false,time:Date.now()}
  const hist=historyOf([r],[{track:2,key:keyOf(2,'question',c.id),kind:'question',id:c.id,updated:Date.now(),pending,star:true}])
  const pool=findPool(data,hist,all)
  expect(pool.fresh).toBe(pool.rows.length-3)
  expect(findPool(data,hist,{...all,status:'new'}).rows).toEqual(data.original.slice(3))
  expect(findPool(data,hist,{...all,status:'star'}).rows).toEqual([c])
  expect(findPool(data,hist,{...all,status:'seen'}).rows).toEqual([a])
  expect(findPool(data,hist,{...all,status:'wrong'}).rows).toEqual([a])
  expect(nextMix(pool,all,[],()=>0.2).every(q=>!pool.seen.has(q.id))).toBe(true)
})
test('跨标签页开启同题考试或保留年份会使预览失效，追加选题不覆盖手动分值，备份保留条件',async()=>{
  const db=new RoomDB('custom-preview'),to=new RoomDB('custom-preview-copy')
  const one=example(2026,19)
  const data=dataFor(2,[one],[],[])
  const [q,a,b]=data.original
  const other=makeRun(1,'paper','开考',[{qid:'p1-2026-17',points:10}],180,2026)
  const ids=[one.id,b.id,a.id]
  try{
    await db.runs.add(other)
    await expect(commitMix(db,data,all,ids,'practice')).rejects.toThrow(/更新/)
    expect((await db.overview(2)).runs).toHaveLength(0)
    await db.runs.delete(other.id)
    await db.setProfile(3,p=>{p.reserved=[2026]})
    await expect(commitMix(db,data,all,ids,'append')).rejects.toThrow(/更新/)
    expect((await db.overview(2)).profile.tray).toEqual([])
    await db.setProfile(3,p=>{p.reserved=[]})
    const draft={title:'不应覆盖',minutes:50,weights:{[q.id]:11}}
    const mix={id:crypto.randomUUID(),name:'高数专项',filter:all}
    await db.setProfile(2,p=>{p.tray=[q.id,a.id];p.draft=draft;p.mixes=[mix]})
    expect((await commitMix(db,data,all,ids,'append')).added).toBe(2)
    expect((await commitMix(db,data,all,ids,'append')).added).toBe(0)
    const p=(await db.overview(2)).profile
    expect(p.draft).toEqual(draft)
    expect(p.tray).toEqual([q.id,a.id,one.id,b.id])
    expect(()=>mergeSelection(p,data,data.original)).toThrow(/无法全部加入/)
    expect(p.tray).toHaveLength(4)
    await expect(commitMix(db,data,all,[b.id,b.id],'practice')).rejects.toThrow()
    const fresh={...all,status:'new' as const}
    const results=await Promise.allSettled([commitMix(db,data,fresh,ids,'practice'),commitMix(db,data,fresh,ids,'practice')])
    expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1)
    const backup=await exportBackup(db)
    await mergeBackup(to,backup)
    const {profile,runs}=await to.overview(2)
    expect(profile.mixes).toEqual([mix])
    expect(runs).toHaveLength(1)
    expect(runs[0].items.map(i=>i.qid)).toEqual(ids)
    expect(runs[0].mix).toEqual(fresh)
    expect(()=>checkBackup({...backup,profiles:[{...p,mixes:[{...mix,filter:{...all,topics:['stokes']}}]}]})).toThrow()
  }finally{await db.delete();await to.delete()}
})
