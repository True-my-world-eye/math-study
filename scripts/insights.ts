import { readFileSync,readdirSync } from 'node:fs'
import type { Topic,Insight } from '../src/core/model'

export function readInsights(topics:Topic[],partial=false){
  const result:Record<string,Insight>={}
  const seen=new Set<string>()
  for(const name of readdirSync('content/insights').filter(n=>n.endsWith('.txt')).sort()){
    const chapter=name.slice(0,-4)
    const blocks=readFileSync('content/insights/'+name,'utf8').trim().split(/\r?\n\s*\r?\n/)
    for(const block of blocks){
      const [header,...body]=block.split(/\r?\n/).map(v=>v.trim())
      const [id,title,extra]=header.split('|')
      const topic=topics.find(t=>t.id===id)
      if(extra||!title||!topic||topic.chapter!==chapter||result[id])throw Error(name+' 推导小节的编号或标题无效 '+id)
      const check=body.pop()
      const [question,answer,unused]=(check??'').slice(1).split('|')
      if(body.length<3||body.some(s=>!s||s==='='||s.includes('|'))||body[0].startsWith('=')||
         !check?.startsWith('?')||!question||!answer||unused!==undefined||seen.has(question)||seen.has(title))
         throw Error(id+' 请检查推导正文和追问')
      seen.add(title);seen.add(question)
      result[id]={title,body,question,answer}
    }
  }
  if(!partial){
    const missing=topics.filter(t=>!result[t.id])
    if(missing.length)throw Error('缺少推导小节 '+missing.map(t=>t.id).join(' '))
  }
  return result
}
