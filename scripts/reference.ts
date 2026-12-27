import {readFileSync,readdirSync} from 'node:fs'
import type {Sheet,Topic,Subject} from '../src/core/model'
import {tracks,inTrack} from '../src/core/model'
export function readTables(topics:Topic[]){
  const sheets:Sheet[]=[]
  const byId=new Map(topics.map(v=>[v.id,v]))
  for(const file of readdirSync('content/tables').filter(s=>s.endsWith('.txt')).sort()){
    const raw=readFileSync('content/tables/'+file,'utf8').trim()
    for(const chunk of raw.split(/\r?\n\s*\r?\n/)){
      const [head,...lines]=chunk.split(/\r?\n/)
      const [key,title,aliases,intro,...more]=head.split('|')
      const id=key.slice(1)
      if(!/^@[a-z][a-z-]+$/.test(key)||!title||!intro||!aliases||more.length||sheets.some(v=>v.id===id))throw Error(head)
      const rows=lines.map((s,i)=>{
        const [topic,label,formula,condition,...extra]=s.split('|').map(v=>v.trim())
        const linked=byId.get(topic)
        if(!linked||!label||!formula||formula.includes('$')||!condition||extra.length)throw Error(id+' '+s)
        return {id:i+1,topic,label,formula,condition}
      })
      const subjects=new Set(rows.map(r=>byId.get(r.topic)!.chapter[0] as Subject))
      const subject=[...subjects][0]
      if(subjects.size!==1||new Set(rows.map(r=>r.label)).size!==rows.length)throw Error('检查科目及重复名称 '+id)
      for(const n of tracks){
        const size=rows.filter(r=>inTrack(byId.get(r.topic)!,n)).length
        if(size>12||size>0&&size<4)throw Error(id+' 数学'+n+' 表格行数 '+size)
      }
      sheets.push({id,title,aliases,intro,rows,subject})
    }
  }
  return sheets
}
