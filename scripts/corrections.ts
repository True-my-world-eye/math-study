import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import type {Topic} from '../src/core/model'
import type {Correction} from '../src/core/correction-model'

export function parseCorrection(block:string):Correction{
  const rows=block.trim().split(/\r?\n/).map(v=>v.trim())
  const [,id,type]=/^@([a-z0-9-]+) ([\u4e00-\u9fff]{2,9})$/.exec(rows[0])??[]
  const marks=rows.map(v=>v[0]).join('')
  if(!id||!/^@\?(!--|-!-|--!)>#=$/.test(marks)||rows.slice(1).some(v=>!/^.\s\S/.test(v)))throw Error('请检查找错题结构 '+rows[0]+' '+marks)
  const [,prompt,a,b,c,hint,why,fix]=rows.map(v=>v.slice(2))
  const lines=[a,b,c],at=marks.indexOf('!')-2
  if(new Set([prompt,...lines,hint,why,fix]).size<7||why.length<16||fix.length<12)throw Error('请补充找错题 '+id)
  const stamp=createHash('sha256').update(JSON.stringify({id,prompt,lines,at})).digest('hex').slice(0,16)
  return {id,type,prompt,lines,at,hint,why,fix,stamp}
}
export function readCorrections(topics:Topic[],validate:(text:string,id:string)=>void,draft:boolean,seen:Map<string,string>){
  const out=new Map<string,Correction>()
  const positions=[0,0,0]
  for(const file of readdirSync('content/corrections').filter(f=>f.endsWith('.txt')).sort()){
    const blocks=readFileSync('content/corrections/'+file,'utf8').trim().split(/\r?\n\s*(?=@)/)
    for(const block of blocks){
      const c=parseCorrection(block)
      const topic=topics.find(t=>t.id===c.id)
      if(!topic||topic.chapter+'.txt'!==file||out.has(c.id))throw Error('找错题重复或章节不符 '+c.id)
      if(seen.has(c.prompt))throw Error('找错题与已有题重复 '+c.id+' '+seen.get(c.prompt))
      seen.set(c.prompt,c.id)
      for(const text of [c.prompt,...c.lines,c.hint,c.why,c.fix])validate(text,c.id+' 找错')
      out.set(c.id,c)
      positions[c.at]++
    }
  }
  const missing=topics.filter(t=>!out.has(t.id))
  if(missing.length&&!draft)throw Error('缺找错题 '+missing.map(t=>t.id).join(' '))
  writeFileSync('.generated/corrections.json',JSON.stringify(topics.flatMap(t=>out.get(t.id)??[])))
  console.log('找错训练',out.size,'题，各行首错分布',positions.join(' / '))
}
