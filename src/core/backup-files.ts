import {parseCode,type Backup} from './exchange'
import type {Track} from './model'

export const importLimit=128*1024*1024
export function forTrack(source:Backup,track:Track):Backup{
  const inTrack=(v:{track:Track})=>v.track===track
  return {
    format:source.format,exported:source.exported,
    runs:source.runs.filter(inTrack),notes:source.notes.filter(inTrack),profiles:source.profiles.filter(inTrack),
    sets:source.sets?.filter(inTrack),pads:source.pads?.filter(inTrack),
  }
}

// Never produce a file too large for the importer. Split across records,
// not bytes. Each part is an independently valid backup, with the matching
// run for each pad and the original question for each personal reference.
export function backupParts(source:Backup,maxBytes=importLimit){
  const encoder=new TextEncoder()
  const size=(value:unknown)=>encoder.encode(JSON.stringify(value)).length+1
  const empty=():Backup=>({format:source.format,exported:source.exported,runs:[],notes:[],profiles:[],sets:[],pads:[]})
  const overhead=size(empty())
  if(maxBytes<=overhead)throw Error('备份容量过小。')
  let chunk=empty(),used=overhead
  const files:Backup[]=[]
  const personal=new Map(source.notes.filter(n=>n.personal).map(n=>[n.id,n]))
  const runs=new Map(source.runs.map(r=>[r.id,r]))
  const notes=new Set<string>(),attempts=new Set<string>()
  type Group={profile?:Backup['profiles'][number],note?:Backup['notes'][number],run?:Backup['runs'][number],
    set?:NonNullable<Backup['sets']>[number],pad?:NonNullable<Backup['pads']>[number]}
  const append=(data:Group)=>{
    const {profile,note,run,set,pad}=data
    const r=run??(pad?.run?runs.get(pad.run):undefined)
    const questionIds=[...profile?.tray??[],...r?.items.map(i=>i.qid)??[],...set?parseCode(set.code).items.map(i=>i.qid):[],...pad?[pad.qid]:[]]
    const related=new Map<string,Backup['notes'][number]>()
    if(note)related.set(note.key,note)
    for(const id of questionIds){
      const n=personal.get(id)
      if(n)related.set(n.key,n)
    }
    for(let pass=0;pass<2;pass++){
      const ns=Array.from(related.values()).filter(n=>!notes.has(n.key))
      const addRun=r&&!attempts.has(r.id)?r:undefined
      const delta=[profile,...ns,addRun,set,pad].reduce<number>((n,v)=>n+(v?size(v):0),0)
      if(used+delta<=maxBytes){
        used+=delta
        if(profile)chunk.profiles.push(profile)
        for(const n of ns){chunk.notes.push(n);notes.add(n.key)}
        if(addRun){chunk.runs.push(addRun);attempts.add(addRun.id)}
        if(set)chunk.sets!.push(set)
        if(pad)chunk.pads!.push(pad)
        return
      }
      if(used===overhead)break
      files.push(chunk);chunk=empty();used=overhead;notes.clear();attempts.clear()
    }
    throw Error('有一条记录及其关联题目超过文件容量，不能拆分。')
  }
  for(const note of source.notes)append({note})
  for(const profile of source.profiles)append({profile})
  for(const set of source.sets??[])append({set})
  for(const run of source.runs)append({run})
  for(const pad of source.pads??[])append({pad})
  files.push(chunk)
  if(files.length===1)return [source]
  return files
}
