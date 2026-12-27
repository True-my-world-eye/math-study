import {readFileSync,readdirSync} from 'node:fs'
import {kinds,type Principle} from '../src/core/principle-model'
import type {Topic} from '../src/core/model'

export function readPrinciples(topics:Topic[],validate:(s:string,id:string)=>void){
  const dir='content/principles'
  const entries=new Map<string,Principle>()
  const definitions=new Set<string>()
  const examples=readFileSync('content/reading/counterexamples.txt','utf8').trim().split(/\r?\n/)
  const unique=new Set<string>()
  if(examples.length!==topics.length)throw Error('逐节辨误数量与讲义不符')
  const chapters=[...new Set(topics.map(t=>t.chapter))]
  const files=readdirSync(dir).sort()
  if(files.join()!==chapters.map(k=>k+'.txt').sort().join())throw Error('基础讲义与章节不一致')
  for(const chapter of chapters){
    const ids=topics.filter(t=>t.chapter===chapter).map(t=>t.id)
    const groups=readFileSync(dir+'/'+chapter+'.txt','utf8').trim().split(/\r?\n\s*\r?\n/)
    if(ids.length!==groups.length)throw Error(chapter+' 基础讲义数量不匹配')
    for(const [i,group] of groups.entries()){
      const [head,...lines]=group.split(/\r?\n/).map(s=>s.trim())
      const [id,kind,...extra]=head.split(/\s+/)
      const fail=(msg:string):never=>{throw Error(chapter+' '+id+' '+msg)}
      if(id!==ids[i]||entries.has(id)||extra.length||!kinds.some(k=>k===kind))fail('考点标识、顺序或类别错误')
      const lead=lines[0]?.startsWith('~')?lines.shift()!.slice(1):undefined
      const use=lines.pop()
      if(!use?.startsWith('>')||use.length<12||lines.length<2||lines.some(s=>!s||/^[~>]/.test(s)))fail('缺少正式表述、解释或用途')
      if(/例如|比如|假如|想象|试问|举例|[？?]/.test(lines[0])||lines[0].length<20||definitions.has(lines[0]))fail('开头须给出本节的独立表述')
      definitions.add(lines[0])
      const purpose=use!.slice(1)
      for(const s of [...(lead===undefined?[]:[lead]),...lines,purpose])validate(s,id+' 原理')
      const line=examples[entries.size]
      const [key,labels,...text]=line.split('|')
      const boundary=text.join('|'),terms=labels?.trim().split(/\s+/)
      if(key!==id||!terms?.[0]||new Set(terms).size!==terms.length||boundary.length<20||unique.has(boundary))fail('检索词或辨误示例缺失、重复或顺序错误')
      validate(boundary,id+' 辨误')
      unique.add(boundary)
      entries.set(id,{kind:kind as Principle['kind'],lead,body:lines,purpose,terms,boundary})
    }
  }
  const comparisons=readFileSync('content/reading/contrasts.txt','utf8').trim().split(/\r?\n\s*\r?\n/)
  for(const block of comparisons){
    const [line,...cells]=block.split(/\r?\n/)
    const [id,...words]=line.split(' ')
    const p=entries.get(id),caption=words.join(' ')
    if(!p||p.contrast||!caption||cells.length<2)throw Error(id+' 条件对照表不完整或重复')
    const keys=new Set<string>()
    const rows=cells.map(s=>{
      const [key,body,...rest]=s.split('|')
      if(!body?.trim()||!key.trim()||keys.has(key)||rest.length)throw Error(id+' 对照表行格式无效')
      keys.add(key)
      for(const v of [key,body])validate(v,id+' 对照')
      return {term:key,body}
    })
    validate(caption,id+' 对照表题')
    p.contrast={caption,rows}
  }
  console.log('讲义对照表',comparisons.length,'份')
  return Object.fromEntries(entries)
}
