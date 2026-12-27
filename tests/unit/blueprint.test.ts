import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import {existsSync,readFileSync} from 'node:fs'
import {independent,dataFor,uniqueKey} from '../../src/core/library'
import {matches,part,patternSchema,pickPattern,defaultPatterns,totalOf,validFor,type Pattern} from '../../src/core/blueprint'
import {tracks,inTrack,type Question} from '../../src/core/model'
import {RoomDB} from '../../src/core/store'
import {checkBackup,exportBackup,mergeBackup} from '../../src/core/exchange'

const pool=independent.questions
const base=defaultPatterns(2)[0]
const one=(s:string,n=1)=>part('t-'+s,n,0,0)
const eq=pool.find(q=>q.id==='equivalent-c')!
for(const t of tracks){
  test('数'+t+' 内建专项满足卷种、题型、范围，随堂题覆盖所有考点配额',()=>{
    const {topics}=dataFor(t,[],[],[])
    for(const pattern of defaultPatterns(t)){
      const p=patternSchema.parse(pattern)
      expect(validFor(p,t)).toBe(true)
      const {errors,items,rows}=pickPattern(t,p,pool,[],new Set(),true,Math.random)
      expect(errors).toEqual([])
      expect(items).toHaveLength(totalOf(p))
      expect(new Set(items.map(i=>i.qid)).size).toBe(items.length)
      expect(rows.every(row=>row.qs.every(q=>inTrack(q,t)))).toBe(true)
    }
    for(const topic of topics){
      const p={...base,mainOnly:true,rows:[part('t-'+topic.id)]}
      const {errors,items}=pickPattern(t,p,pool,[],new Set())
      expect(errors,topic.id).toEqual([])
      expect(items.map(i=>pool.find(v=>v.id===i.qid)!.kind)).toEqual(['choice','fill','written'])
    }
  })
  test.skipIf(!existsSync('.local/site/papers/'+t+'.json'))('数'+t+' 2026 限时真题，切换保留，混合年份只限制真题',()=>{
    const papers=JSON.parse(readFileSync('.local/site/papers/'+t+'.json','utf8')) as Question[]
    const all=[...pool,...papers]
    const p:Pattern={...base,source:'annual',from:2026,to:2026,rows:[part('s-c',3,2,2)]}
    const exact=pickPattern(t,p,all,[],new Set())
    expect(exact.errors).toEqual([])
    expect(exact.items.every(i=>i.qid.startsWith('p'+t+'-2026-'))).toBe(true)
    expect(pickPattern(t,p,all,[2026],new Set()).errors.length).toBeGreaterThan(0)
    const mixed=pickPattern(t,{...p,source:'mix'},all,[2026],new Set())
    expect(mixed.errors).toEqual([])
    expect(mixed.items.every(i=>pool.some(v=>v.id===i.qid))).toBe(true)
  })
}
test('重复配额、非法跨卷目标、倒置年份和超额不进入备份',()=>{
  expect(validFor({...base,rows:[part('s-p')]},2)).toBe(false)
  expect(validFor({...base,rows:[part('c-c13')]},2)).toBe(false)
  expect(validFor({...base,rows:[part('c-c13')]},3)).toBe(true)
  expect(patternSchema.safeParse({...base,rows:[one('polar'),one('polar')]}).success).toBe(false)
  expect(patternSchema.safeParse({...base,from:2027}).success).toBe(false)
  expect(patternSchema.safeParse({...base,rows:[part('s-c',100)]}).success).toBe(false)
})
test('同一题跨章登记不重复，中途让出紧缺题。合并后范围按并集计',()=>{
  const p:Pattern={...base,rows:[part('s-c',2,0,0),one('equivalent')]}
  const other=pool.filter(q=>q.kind==='choice'&&q.chapter==='c01'&&q.topic!=='equivalent').slice(0,2)
  const all=[eq,...other]
  const result=pickPattern(2,p,all,[],new Set([eq.id]))
  expect(result.fresh).toBe(2)
  expect(result.items.map(i=>i.qid)).toEqual([...other.map(q=>q.id),eq.id])
  const gap=pickPattern(2,p,all.slice(0,2),[],new Set())
  expect(gap.errors[0]).toContain('还差 1 题')
  expect(gap.items.length).toBe(2)
  const total=pickPattern(2,{...p,per:'total',total:{choice:2,fill:0,written:0}},all,[],new Set([eq.id]),true)
  expect(total.errors).toEqual([])
  expect(total.available).toBe(2)
  expect(total.fresh).toBe(2)
})
test('交叉考点随机抽样 200 次，与穷举最优去重及新题数量比对',()=>{
  const ids=['equivalent','volume','polar']
  let state=1103
  const rand=()=>((state=state*16807%2147483647)/2147483647)
  for(let n=0;n<200;n++){
    const choices:Question[]=Array.from({length:6},(_,j)=>{
      const topic=ids[Math.floor(rand()*3)]
      return {...eq,id:'temp-'+j,topic,focus:{method:'demo',hint:'',title:'',stage:0,credits:[],related:ids.filter(x=>x!==topic&&rand()<.3)}}
    })
    const p={...base,rows:ids.map(id=>one(id,1+Number(rand()<.4)))}
    const targets=p.rows.flatMap(v=>Array.from({length:v.choice},()=>v.target))
    const used=new Set(choices.filter(()=>rand()>.45).map(v=>v.id))
    const picks=pickPattern(2,p,choices,[],used,false,rand)
    let best=0
    const solve=(pos:number,left:Question[],score:number)=>{
      if(pos>=targets.length){best=Math.max(best,score);return}
      solve(pos+1,left,score)
      for(const q of left)if(matches(targets[pos],q,false))solve(pos+1,left.filter(v=>v!==q),score+10+Number(!used.has(q.id)))
    }
    solve(0,choices,0)
    expect(picks.items.length*10+picks.fresh).toBe(best)
    expect(new Set(picks.items.map(i=>uniqueKey(choices.find(q=>q.id===i.qid)!))).size).toBe(picks.items.length)
  }
})
test('并发请求只取一份新题，预设、出题配置跨库迁移，拒绝篡改卷种和配额',async()=>{
  const a=new RoomDB(crypto.randomUUID()),b=new RoomDB(crypto.randomUUID())
  try{
    const p={...base,minutes:40,rows:[one('equivalent')]}
    await a.setProfile(2,v=>v.presets=[{id:crypto.randomUUID(),pattern:p}])
    const out=await Promise.allSettled([a.drawPattern(2,pool,p,true,'custom'),a.drawPattern(2,pool,p,true,'custom')])
    expect(out.filter(v=>v.status==='fulfilled')).toHaveLength(1)
    const res=await exportBackup(a)
    expect(res.runs[0].pattern).toEqual(p)
    expect(res.runs[0].deadline).toBe(res.runs[0].created+40*60000)
    await mergeBackup(b,res)
    const loaded=await b.overview(2)
    expect(loaded.profile.presets?.[0].pattern).toEqual(p)
    expect(loaded.runs).toEqual(res.runs)
    res.profiles[0].presets![0].pattern.rows[0].target='s-p'
    expect(()=>checkBackup(res)).toThrow()
    res.profiles=[]
    res.runs[0].pattern!.rows[0].choice=101
    expect(()=>checkBackup(res)).toThrow()
  }finally{await a.delete();await b.delete()}
})
