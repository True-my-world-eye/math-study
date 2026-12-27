import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import type {Track} from '../src/core/model'
import type {ByTrack,Comparison} from '../src/core/teaching'

// Keep comparisons in the local guide, alongside the exact attached editions.
// Fold scope aliases in a part, not across contrasting questions. An exercise
// can participate in several comparisons for different mathematical reasons.
export function linkComparisons(map:Record<Track,ByTrack>,validate:(s:string,id:string)=>void){
  const dir='content/comparisons'
  const flags=JSON.parse(readFileSync('content/annual-exceptions.json','utf8')) as Record<'outside'|'debated',string[]>
  const extended=new Set([...flags.outside,...flags.debated])
  const byId=new Map(Object.values(map).flatMap(entries=>Object.entries(entries)))
  for(const id of extended)assert(byId.has(id),'旧纲或存疑题未匹配 '+id)
  const same=new Map<string,string[]>()
  for(const [id,{guide}] of byId){
    if(!same.has(guide.cue))same.set(guide.cue,[])
    same.get(guide.cue)!.push(id)
  }
  const sets=[...same.values()].filter(ids=>ids.length>1)
  // Only public paper labels, without local text or answer material. This
  // protects an older scan-only offline copy as well as a current guide.
  writeFileSync('.generated/edition-groups.json',JSON.stringify(sets))
  for(const ids of sets)for(const id of ids){
    byId.get(id)!.guide.twins=ids.filter(k=>k!==id)
  }
  const all=new Set<string>(),included=new Set<string>(),names=new Set<string>()
  for(const f of readdirSync(dir).filter(s=>s.endsWith('.txt')).sort()){
    const lines=readFileSync(dir+'/'+f,'utf8').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('//'))
    assert(lines[0]?.startsWith('@'),f)
    for(const block of lines.join('\n').split(/^@/m).slice(1)){
      const [head,...content]=block.trim().split('\n')
      const [id,title,ask,...extra]=head.split('#')
      assert(/^[a-z0-9-]+$/.test(id)&&!all.has(id)&&!extra.length&&title&&ask&&!names.has(title),f+' 对照专题 '+head)
      all.add(id)
      names.add(title)
      const quiz=content.pop()!,rule=content.pop()!
      assert(quiz.startsWith('?')&&rule.startsWith('!')&&content.length>=2&&content.length<=5,id+' 需要两到五组题、对照结论和追问')
      const [question,answer,...rest]=quiz.slice(1).split('#')
      assert(question&&answer&&!rest.length,id+' 追问的答案')
      const versions:Record<string,string>={}
      const parts=content.map(line=>{
        const [refs,tag,why,...more]=line.split('#')
        assert(refs&&tag&&why&&!more.length,id+' 比较条目 '+line)
        let year=''
        const keys=refs.split(/\s+/).map(ref=>{
          const m=/^(?:(\d{4})\/)?([123])\.(\d\d)$/.exec(ref)
          assert(m,id+' 题号 '+ref)
          if(m[1])year=m[1]
          const key='p'+m[2]+'-'+year+'-'+m[3]
          const row=byId.get(key)
          assert(row&&!versions[key],id+' 未匹配或重复指向 '+key)
          versions[key]=row.version
          return key
        })
        return {keys,tag,why}
      })
      const group:Comparison={id,title,ask,parts,rule:rule.slice(1),question,answer,versions}
      for(const s of [title,ask,group.rule,question,answer,...parts.flatMap(p=>[p.tag,p.why])])validate(s,id+' 对照')
      if(Object.keys(versions).some(id=>extended.has(id)))group.extended=true
      const siblings=new Set(Object.keys(versions).flatMap(k=>byId.get(k)!.guide.twins??[]))
      group.also=[...siblings].filter(k=>!versions[k])
      for(const key of Object.keys(versions)){
        const g=byId.get(key)!.guide
        ;(g.comparisons??=[]).push(group)
        included.add(key)
      }
    }
  }
  console.log('对照研读',all.size,'组，涉及',included.size,'道真题')
}
