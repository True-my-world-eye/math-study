import { readdirSync, readFileSync } from 'node:fs'
import { chapterById } from '../src/core/chapters'
import type { Topic,Question,Scope,Walk } from '../src/core/model'
import { answerLetters } from '../src/core/model'

function hash(text:string){
  let v=982453
  for (const s of text) v=Math.imul(v^s.charCodeAt(0),16777619)>>>0
  return v
}
const mathValue=(s:string)=>s.includes('$')||/[\u3400-\u9fff]/.test(s)?s:'$'+s+'$'
export function readLessons(){
  const topics:Topic[]=[]
  const questions:Question[]=[]
  const root='content/lessons'
  const walkDir='content/worked'
  const worked=new Map<string,Walk&{chapter:string}>()
  for(const file of readdirSync(walkDir).filter(f=>f.endsWith('.txt')).sort()){
    const chapter=file.split('.')[0]
    for(const line of readFileSync(walkDir+'/'+file,'utf8').trim().split(/\r?\n/).filter(s=>s.trim())){
      const [id,related,prompt,hint,...steps]=line.split('|').map(s=>s.trim())
      const links=related.split(/\s+/)
      const takeaway=steps.pop()
      if(worked.has(id)||!prompt||!hint||!takeaway||steps.length<2||steps.some(v=>!v)||links.includes(id)||new Set(links).size!==links.length)
        throw Error('例题分栏或编号有误 '+id)
      worked.set(id,{links,prompt,hint,steps,takeaway,chapter})
    }
  }
  for(const file of readdirSync(root).filter(f=>f.endsWith('.txt')).sort()){
    const chapter=file.split('.')[0],meta=chapterById.get(chapter)
    if(!meta)throw Error(file)
    const pieces=readFileSync(root+'/'+file,'utf8').trim().split(/\r?\n\s*\r?\n/)
    for(const block of pieces){
      const l=block.split(/\r?\n/).map(s=>s.trim())
      const [id,title,scopeText,pg,aliases='']=l[0].split('|')
      const fail=(m:string):never=>{throw Error(file+' / '+id+' '+m)}
      if(l.length!==7)fail('应有 7 行，实际 '+l.length)
      const fields=(i:number,n:number,multi=false)=>{
        const a=l[i].split('|').map(s=>s.trim())
        if((multi?a.length<n:a.length!==n)||a.some(x=>!x))fail('第 '+(i+1)+' 行应有'+(multi?'至少':' ')+n+' 栏，实际 '+a.length+' '+l[i])
        return a
      }
      const scope=scopeText as Scope
      if(!/^[a-z][a-z0-9-]+$/.test(id)||topics.some(t=>t.id===id||t.title===title))fail('ID 或标题重复、格式有误')
      if(!['123','12','13','23','1','2','3'].includes(scope)||[...scope].some(n=>!meta.scope.includes(n)))fail('范围 '+scope)
      const page=Number(pg)
      if(!Number.isInteger(page)||page>235||page<0||(!chapter.startsWith('c')&&page!==0))fail('原页')
      const [guide,trap]=fields(3,2)
      const topic={id,title,chapter,scope,page,aliases,intuition:l[1],formula:l[2],guide,trap}
      topics.push(topic)
      const [mc,right,b,c,d,...reason]=fields(4,6,true)
      const [fill,answer,...why]=fields(5,3,true)
      const [written,...steps]=l[6].split('|').map(s=>s.trim())
      if(steps.length<2||steps.some(s=>!s))fail('解答步骤不全')
      const options=[right,b,c,d].map(mathValue)
      if(new Set(options).size!==4)fail('选项重复')
      for(let i=3;i>0;i--){
        const k=hash(id+'-'+i)%(i+1)
        ;[options[i],options[k]]=[options[k],options[i]]
      }
      const base={scope,chapter,topic:id}
      questions.push(
        {...base,id:id+'-c',kind:'choice',points:5,prompt:mc,options,answer:answerLetters[options.indexOf(mathValue(right))],steps:reason},
        {...base,id:id+'-f',kind:'fill',points:5,prompt:fill,answer:mathValue(answer),steps:why},
        {...base,id:id+'-w',kind:'written',points:12,prompt:written,steps},
      )
    }
  }
  for(const [id,{chapter,...walk}] of worked){
    const t=topics.find(v=>v.id===id)
    if(!t||t.chapter!==chapter)throw Error('例题章节不匹配 '+id)
    t.walk=walk
  }
  return {topics,questions}
}
