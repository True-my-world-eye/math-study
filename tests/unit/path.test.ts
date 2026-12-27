import {describe,it,expect} from 'vitest'
import {type Track,type Question,tracks,inTrack} from '../../src/core/model'
import {dataFor,topicIndex,independent,indexById} from '../../src/core/library'
import {chooseDiagnostic,diagnosticChapters,pathMap,pathRows,recommend,validDiagnostic} from '../../src/core/path'
import {historyOf,keyOf,DAY} from '../../src/core/history'
import {makeRun,asEntry,reduceRun} from '../../src/core/run'
import {checkBackup,paperCode,parseCode} from '../../src/core/exchange'
import {chapterById} from '../../src/core/chapters'
const now=Date.UTC(2026,11,22,12)
const qs=indexById(independent.questions)
const empty=historyOf([],[])
function round(t:Track,ids:string[],time=now){
  const r=makeRun(t,'diagnosis','基础摸底',ids.map(k=>asEntry(qs.get(k)!)),0,undefined,time)
  return reduceRun(r,{type:'submit'},qs,time+10)
}
describe('复习路线与基础摸底',()=>{
  it('所有章节先修关系无环，每个起点、重点考点和自检都可用',()=>{
    expect(Object.keys(pathMap).length).toBe(27)
    function verify(id:string,seen:string[]){
      const s=pathMap[id]
      expect(seen).not.toContain(id)
      expect(s.keys.length).toBeGreaterThan(1)
      for(const k of s.keys){
        const tp=topicIndex.get(k)!
        expect(tp.chapter).toEqual(id)
        expect(tp.scope).toEqual(chapterById.get(id)?.scope)
      }
      for(const v of s.needs){
        for(const k of tracks)if(inTrack(chapterById.get(id)!,k))expect(inTrack(chapterById.get(v)!,k)).toBe(true)
        verify(v,[...seen,id])
      }
    }
    for(const id of chapterById.keys())verify(id,[])
  })
  for(const t of tracks)it('卷种 '+t+' 按范围抽基础题，未练题优先，避免撞到进行中的试卷',()=>{
    const data=dataFor(t,[],[],[])
    const paths=pathRows(data,empty)
    expect(paths.length).toEqual(data.chapters.length)
    expect(paths.every(p=>p.state==='new')).toBe(true)
    expect(paths.map(v=>v.start.id).every(id=>data.topicsMap.has(id))).toBe(true)
    expect(diagnosticChapters(t,'short')).toHaveLength(t===2?9:14)
    for(const scope of ['short','all',...data.subjects] as const){
      const q=chooseDiagnostic(t,scope,empty)
      expect(q.map(a=>a.chapter)).toEqual(diagnosticChapters(t,scope).map(c=>c.id))
      expect(validDiagnostic(q.map(asEntry),data.byId)).toBe(true)
      const run=makeRun(t,'diagnosis','a',q.map(asEntry))
      const second=chooseDiagnostic(t,scope,historyOf([run],[]))
      expect(second.some(v=>q.includes(v))).toBe(false)
      const ids=second.map(v=>v.id)
      const done=round(t,ids)
      const third=chooseDiagnostic(t,scope,historyOf([run,done],[]))
      expect(third.some(v=>q.includes(v)||second.includes(v))).toBe(false)
      expect(parseCode(paperCode(run)).mode).toEqual('diagnosis')
      const backup={format:'kaoyan-math-1',runs:[run,done],profiles:[],notes:[],exported:now}
      expect(checkBackup(backup).runs[0].items).toEqual(run.items)
    }
  })
  it('同卷码和备份拒绝同章两题、超额分值、解答题或真题冒充摸底',()=>{
    const entries=round(2,['equivalent-c','continuity-f'])
    expect(()=>parseCode(paperCode(entries))).toThrow()
    expect(()=>checkBackup({format:'kaoyan-math-1',runs:[entries],profiles:[],notes:[],exported:now})).toThrow()
    for(const id of ['equivalent-w','p2-2025-01'])expect(validDiagnostic([{qid:id,points:12}],qs)).toBe(false)
    expect(validDiagnostic([{qid:'equivalent-c',points:20}],qs)).toBe(false)
    expect(()=>parseCode('m1.2.diagnosis.0.equivalent-c~5')).toThrow()
  })
  it('重练后仍在错题本的题、满分标记、已移出和原卷回看相互独立',()=>{
    const data=dataFor(2,[],[],[])
    const r=round(2,['equivalent-c','chain-f'])
    r.items[0].earned=5;r.items[0].mark='self';r.items[0].flag=true
    const rec=round(2,['chain-f'],now+DAY)
    rec.items[0].earned=5;rec.items[0].mark='self'
    let h=historyOf([r,rec],[])
    const v=recommend(pathRows(data,h))
    expect(v.chapter.id).toEqual('c02')
    expect(v.problems[0].runId).toBe(r.id)
    h=historyOf([r,rec],[{track:2,key:keyOf(2,'question','chain-f'),kind:'question',id:'chain-f',updated:now+DAY+100,cleared:now+DAY+100}])
    expect(recommend(pathRows(data,h)).chapter.id).toBe('c01')
    expect(recommend(pathRows(data,h)).marked).toBe(true)
    expect(recommend(pathRows(data,h,r)).chapter.id).toBe('c02')
    expect(pathRows(data,h,r)).toHaveLength(2)
    expect(pathRows(data,h,r)[1].start.id).toBe('chain')
  })
  it('尚未交卷、卷种不一致、本机缺题、保留年份和混合卷都不能暴露试题',()=>{
    const q={...qs.get('chain-f')!,id:'p2-2026-01',paper:{year:2026,track:2}} as Question
    const r=round(2,['equivalent-c','chain-f'])
    r.mode='custom'
    r.items[1].qid=q.id
    const h=historyOf([r],[])
    const visible=dataFor(2,[q],[],[])
    expect(pathRows(visible,h,r)).toHaveLength(2)
    expect(pathRows(visible,h,{...r,state:'grading'})).toEqual([])
    expect(pathRows(visible,h,{...r,state:'active'})).toEqual([])
    for(const data of [dataFor(2,[q],[],[2026]),dataFor(2,[],[],[]),dataFor(3,[],[],[])]){
      expect(pathRows(data,h,r)).toEqual([])
      expect(pathRows(data,h).every(v=>v.problems.length===0&&v.tried.size===0)).toBe(true)
    }
  })
  it('一题多次只算一道，未标记的解答题满分与至少三道题同时满足才提示自检',()=>{
    const r=makeRun(2,'practice','三题',['rank-c','rank-f','rank-w'].map(qid=>asEntry(qs.get(qid)!)))
    const complete=reduceRun(r,{type:'submit'},qs)
    for(const i of complete.items){i.mark='self';i.earned=i.points}
    const data=dataFor(2,[],[],[])
    const row=()=>pathRows(data,historyOf([complete,complete],[])).find(v=>v.chapter.id==='l02')!
    expect(row().state).toBe('check')
    complete.items.pop()
    expect(row().tried.size).toBe(2)
    expect(row().state).toBe('practice')
  })
})
