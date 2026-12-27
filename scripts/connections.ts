import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import type {Topic} from '../src/core/model'
import type {Reading,Connection} from '../src/core/teaching'
import {foundationTitles} from '../src/core/foundations'

export function readConnections(topics:Topic[],lessons:Record<string,Reading>,validate:(s:string,k:string)=>void,partial=false){
  const index=new Map(topics.map(v=>[v.id,v]))
  const links:Record<string,Connection[]>={}
  const questions=new Set<string>()
  let count=0,roots=0
  for(const file of readdirSync('content/connections').filter(f=>f.endsWith('.txt')).sort()){
    for(const line of readFileSync('content/connections/'+file,'utf8').trim().split(/\r?\n/)){
      if(!line.trim())continue
      const [header,why,ask,answer,...extra]=line.trim().split('#').map(v=>v.trim())
      const [to,from,...tail]=header.split(/\s+/)
      const tp=index.get(to),lesson=lessons[to]
      assert(tp&&tp.chapter+'.txt'===file&&lesson&&from&&!tail.length,file+' 标识错误 '+header)
      assert(!extra.length&&why?.length>14&&ask?.length>=8&&ask.endsWith('？')&&answer?.length>16,header+' 需要说明、问题和解答')
      assert(!questions.has(ask)&&ask!==lesson.ask&&ask!==lesson.alternate?.ask,header+' 问题重复')
      questions.add(ask)
      if(lesson.needs.length)assert(lesson.needs.includes(from),header+' 先修不匹配')
      else {
        assert(foundationTitles.has(from),header+' 请选择预备课')
        roots++
      }
      const rows=links[to]??=[]
      assert(!rows.some(v=>v.from===from),header+' 关系重复')
      for(const text of [why,ask,answer])validate(text,'先修 '+header)
      rows.push({from,why,ask,answer})
      count++
    }
  }
  for(const {id} of topics){
    const deps=lessons[id]?.needs??[]
    assert(partial||links[id]?.length===(deps.length||1),id+' 缺先修例题 '+deps.filter(k=>!links[id]?.some(x=>x.from===k)).join(' '))
    links[id]?.sort((a,b)=>deps.indexOf(a.from)-deps.indexOf(b.from))
  }
  writeFileSync('.generated/connections.json',JSON.stringify(links))
  console.log('先修例题',count,'道，其中预备课',roots,'道')
}
