import {newId} from './edition'
import {attachPad,headOf,type InkHead,type Pad} from './pads'
import type {QuestionSet} from './sets'
import Dexie,{type EntityTable} from 'dexie'
import {type Note,type SingleAnswer,type Resource,type Profile,keyOf,freshProfile} from './history'
import {patternSchema,pickPattern,validFor,type Pattern} from './blueprint'
import {snapshot,limitsOf,accessible,checkHolds} from './protection'
import {visible} from './library'
import {names} from './model'
import {asEntry,due,makeRun,mockExam,usedInRuns,type Source,type MockOptions,reduceRun,type Run,type Item,type Operation} from './run'
import type {Track,Question} from './model'

export class RoomDB extends Dexie{
  runs!:EntityTable<Run,'id'>
  notes!:EntityTable<Note,'key'>
  profiles!:EntityTable<Profile,'track'>
  sets!:EntityTable<QuestionSet,'id'>
  pads!:EntityTable<Pad,'key'>
  padHeads!:EntityTable<InkHead,'key'>
  constructor(name='math-study-room-v1'){
    super(name)
    this.version(1).stores({runs:'id,track,updated,state',notes:'key,track,kind,updated',profiles:'track'})
    // Add two independent tables. A pen stroke must not invalidate the
    // full live history/search index or overwrite an unrelated preference.
    this.version(2).stores({sets:'id,track,updated',pads:'key,track,run,updated'})
    // Read a small index of unsubmitted sheets on the home page. No canvas
    // data is materialized by overview(), and strokes do not reload history.
    this.version(3).stores({padHeads:'key,track'}).upgrade(async tx=>{
      const rows:Pad[]=await tx.table('pads').toArray()
      const heads=rows.flatMap(row=>headOf(row)??[])
      if(heads.length)await tx.table('padHeads').bulkPut(heads)
    })
  }
  async restrictionKey(){
    const [profiles,active]=await Promise.all([this.profiles.toArray(),this.runs.where('state').equals('active').toArray()])
    return snapshot(profiles,active)
  }
  overviewTables(){
    return [this.profiles,this.runs,this.notes,this.padHeads]
  }
  async overview(track:Track){
    const [runs,notes,profile]=await Promise.all([this.runs.where('track').equals(track).toArray(),this.notes.where('track').equals(track).toArray(),this.profiles.get(track)])
    const drafts=await this.padHeads.where('track').equals(track).toArray()
    if(drafts.length){
      const byKey=new Map(notes.map(n=>[n.key,n]))
      for(const {qid:id,started} of drafts){
        const key=keyOf(track,'question',id),n=byKey.get(key)
        if(n)n.inkAt=started
        else notes.push({key,id,track,updated:started,kind:'question',inkAt:started})
      }
    }
    return {track,runs,notes,profile:profile??freshProfile(track)}
  }
  async discardRun(ref:Run){
    return this.transaction('rw',this.runs,this.pads,async()=>{
      const saved=await this.runs.get(ref.id)
      if(!saved||ref.updated!==saved.updated||ref.track!==saved.track)throw Error('作答已更新，请核对后再删除。')
      await this.pads.where('run').equals(ref.id).delete()
      await this.runs.delete(ref.id)
    })
  }
  async drawMock(track:Track,all:Question[],source:Source,minutes:number,options:MockOptions={}){
    // Read history, reservations and write the new run atomically, so two
    // tabs cannot both draw the same last unused exam.
    return this.transaction('rw',this.runs,this.profiles,async()=>{
      const runs=await this.runs.where('track').equals(track).toArray()
      const profile=await this.profiles.get(track)
      const limits=limitsOf(await this.restrictionKey())
      const pool=visible(all,profile?.reserved??[]).filter(q=>accessible(q,limits))
      const items=mockExam(track,pool,source,usedInRuns(runs,track),Math.random,options)
      const no=runs.filter(r=>r.mode==='mock').length+1
      const r=makeRun(track,'mock',names[track]+' · 仿真模拟卷 '+String(no).padStart(2,'0'),items,minutes)
      await this.runs.add(r)
      return r
    })
  }
  async drawPattern(track:Track,all:Question[],raw:Pattern,fresh:boolean,action:'practice'|'custom'|'print'){
    const pattern=patternSchema.parse(raw)
    if(!validFor(pattern,track))throw Error('请检查专项里的章节范围')
    return this.transaction('rw',this.runs,this.profiles,async()=>{
      const profile=await this.profiles.get(track)
      const runs=await this.runs.where('track').equals(track).toArray()
      const limits=limitsOf(await this.restrictionKey())
      const out=pickPattern(track,pattern,all.filter(q=>accessible(q,limits)),profile?.reserved??[],usedInRuns(runs,track),fresh,Math.random)
      if(out.errors.length)throw Error(out.errors[0]+'。请调整本次题量或范围。')
      const r=makeRun(track,action==='practice'?'practice':'custom',pattern.title,out.items,action==='custom'?pattern.minutes:0)
      r.pattern=pattern
      await this.runs.add(r)
      return r
    })
  }
  async setProfile(track:Track,change:(p:Profile)=>void){
    return this.transaction('rw',this.profiles,async()=>{
      const p=await this.profiles.get(track)??freshProfile(track)
      change(p)
      p.updated=Date.now()
      await this.profiles.put(p)
      return p
    })
  }
  async setNote(track:Track,kind:Resource,id:string,change:(n:Note)=>void){
    return this.transaction('rw',this.notes,async()=>{
      const key=keyOf(track,kind,id)
      const n=await this.notes.get(key)??{key,kind,id,track,updated:0}
      change(n)
      n.updated=Date.now()
      await this.notes.put(n)
      return n
    })
  }
  async single(track:Track,q:Question,expected:string|undefined,answer:SingleAnswer,submitTitle?:string){
    const submit=submitTitle!==undefined
    return this.transaction('rw',[this.notes,this.profiles,...(submit?[this.runs,this.pads,this.padHeads]:[])],async()=>{
      const key=keyOf(track,'question',q.id)
      const n:Note=await this.notes.get(key)??{key,track,kind:'question',id:q.id,updated:0}
      if(n.revision!==expected)throw Error('其他页面已更改这道单题。请先复制本页想保留的作答，再读取本机草稿。')
      if(!q.scope.includes(String(track))||q.paper&&(q.paper.track!==track||(await this.profiles.get(track))?.reserved.includes(q.paper.year)))
        throw Error('此题不在当前卷种的可用范围内。请检查保留年份。')
      if((q.kind==='choice'||q.kind==='judge')&&answer.response&&(!/^[ABCD]$/.test(answer.response)||q.kind==='judge'&&answer.response>'B'))throw Error('请选择有效选项')
      const now=Date.now()
      const token=newId()
      n.updated=now
      n.revision=token
      let run:Run|undefined
      if(submit){
        checkHolds([asEntry(q)],limitsOf(await this.restrictionKey()))
        const raw=makeRun(track,'practice',submitTitle,[asEntry(q)],0,undefined,now)
        Object.assign(raw.items[0],{response:answer.response,flag:answer.flag,paperWork:answer.paperWork})
        run=reduceRun(raw,{type:'submit'},new Map([[q.id,q]]),now)
        await this.runs.add(run)
        await attachPad(this,track,q.id,run.id)
      }
      if(!submit&&(answer.response||answer.flag||answer.paperWork))n.pending={response:answer.response,flag:answer.flag,paperWork:answer.paperWork,time:now}
      else delete n.pending
      await this.notes.put(n)
      return {token,run}
    })
  }
  async act(id:string,operation:Operation,byId:Map<string,Question>,now?:number){
    return this.actMany(id,[operation],byId,now)
  }
  async actMany(id:string,operations:Operation[],byId:Map<string,Question>,now?:number,expected?:Item[]){
    return this.transaction('rw',this.runs,async()=>{
      const current=await this.runs.get(id)
      if(!current)throw Error('找不到本次记录')
      const stamp=now??Date.now()
      // Recheck inside the same write transaction. A tab can change an answer
      // after the modal validated its live view and before this transaction runs.
      if(expected&&!due(current,stamp)){
        for(const op of operations){
          if(op.type!=='answer'&&op.type!=='paperWork')continue
          const live=current.items[op.index],base=expected[op.index]
          if(!base||!live||base.qid!==live.qid||live.openedAt!==undefined||
            live.response!==base.response||!!live.paperWork!==!!base.paperWork)
            throw Error('其他页面已更新第 '+(op.index+1)+' 题，请退出后重新核对。')
        }
      }
      let r=current
      for(const operation of operations){
        r=reduceRun(r,operation,byId,stamp)
        if(r.expired&&!current.expired)break
      }
      if(r!==current)await this.runs.put(r)
      return r
    })
  }
}
export const db=new RoomDB()
