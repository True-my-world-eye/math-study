import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {drillBlocks,sectionSizes,drillId} from '../src/core/volumes'
import {tracks,inTrack,type Topic} from '../src/core/model'
import {foundationTitles} from '../src/core/foundations'

// These are digests of the specific editions used to build the reading windows.
// Keep the generated table out of the portable distribution.
const editions:Record<string,string>={
  drill:'eac3e77625fbb10d6b2e9f2435acd9a13b0b1c7480d9d779f65c34fb2115968c',
  z1q:'472ead44bca7fd7d82bfae7bf0bd34d76f3aa2711555692a96ab06c9cb406d30',
  z2q:'7c9917f54f053325317e89ce6132e4680e56fe12ad977ef8b8faf5ca9f5e44ab',
  z3q:'b5a374cf0a78b4000b12a01161a8cd2a05e89b1e64e3ff7a3d367941c02dc61d',
  j1c:'3121248105c4c0f663f5705f6e9c14828902f0d5c3bdc57ed56c7909d0c1f35a',
  j1l:'0d282d4d34d2fa85b121025e45bbbaee15c7a1b321239cb935944bc332ca477a',
  j1p:'4ad3c69ab3b531acffec8f7eb2ef4d1a41b00d014419215d5755b1e8a43f3ad8',
  j2l:'843edec958d2f1211506ffc69a506cfe746c1b4a7b84f4ced1b372b31a3e31f0',
  j3q:'b2c6f4f8f019829bd864562c7a03fc5f63aa184a0a5f1f42c1eca1916130112a'
}
export function readBookTopics(topics:Topic[]){
  const result:Record<string,{hash:string,tags:string[][]}>={}
  const locator=JSON.parse(readFileSync('content/reading/printed.json','utf8')) as {
    texts:{title:string,edition:string,pages:Record<string,number>}[],groups:string[],orders:[string,number,number,number,number][][]
  }
  assert.equal(locator.texts.length,6)
  const ids=new Set(topics.map(tp=>tp.id)),covered=new Set<string>()
  for(const text of locator.texts){
    assert(text.title&&String(text.edition)==='2027')
    for(const [id,n] of Object.entries(text.pages)){
      assert(ids.has(id)&&Number.isInteger(n)&&n>0&&n<600,'纸书讲义页码有误 '+id)
      covered.add(id)
    }
  }
  const related=JSON.parse(readFileSync('content/reading/related-pages.json','utf8')) as Record<string,{topic:string,why:string}>
  // A syllabus mention alone is not a reading section. Keep the three
  // unmatched applications separate and identify the exact supporting skill.
  assert.equal(covered.size,253,'讲义及相关例题的定位范围有变，请重新核对')
  for(const id of ids)if(!covered.has(id)){
    const item=related[id]
    assert(item&&covered.has(item.topic)&&item.why.length>20,id+' 需提供明确的先修阅读')
    const scope=topics.find(tp=>tp.id===id)!.scope
    const other=topics.find(tp=>tp.id===item.topic)!.scope
    assert([...scope].every(n=>other.includes(n)),id+' 先修阅读跨卷')
  }
  assert.equal(covered.size+Object.keys(related).length,ids.size,'请区分讲义直接定位与关联阅读')
  const linkTags:Record<string,string[]>={}
  let linked=0,total=0
  for(const t of tracks){
    const active=new Set([...topics.filter(v=>inTrack(v,t)).map(v=>v.id),...foundationTitles.keys()])
    const read=(key:string,nos:string[])=>{
      const raw=readFileSync('content/book-topics/'+key+'.txt','utf8').trim().split(/\r?\n/)
      if(raw.length!==nos.length||!editions[key])throw Error(key+' 题号数量或版本有误')
      const tags=raw.map((line,i)=>{
        const [id,...values]=line.trim().split(/\s+/)
        if(nos[i]!==id||values.length<1||values.length>4||new Set(values).size!==values.length||values.some(v=>!active.has(v)))
          throw Error(key+' 知识点关联有误，检查 '+nos[i]+' '+line)
        const marker=key.startsWith('z')?key+'-'+id:drillId(key,Number(id))
        assert(!linkTags[marker],marker+' 重复')
        linkTags[marker]=values
        linked+=values.length
        total++
        return values
      })
      result[key]={hash:editions[key],tags}
    }
    read('z'+t+'q',Object.entries(sectionSizes[t]).flatMap(([group,size])=>Array.from({length:size},(_,i)=>group+'-'+(i+1))))
    for(const [key,start,end] of drillBlocks[t])read(key,Array.from({length:end-start+1},(_,i)=>String(start+i)))
    const rows=locator.orders[t-1]
    assert.equal(rows.length,[0,1959,1607,1821][t])
    for(const [id,group,n,q,a] of rows){
      assert(Object.hasOwn(linkTags,id)&&locator.groups[group]&&[n,q,a].every(i=>Number.isInteger(i)&&i>0&&i<=660),id+' 纸书题号或页码有误')
      const drill=drillBlocks[t].find(([,from,to])=>n>=from&&n<=to)
      assert(id.startsWith('z'+t+'q-')?id.endsWith('-'+n):drill&&id===drillId(drill[0],n),id+' 纸书卷种有误')
    }
  }
  if(total!==5387)throw Error('教材习题计数不符')
  assert.equal(new Set(locator.orders.flat().map(row=>row[0])).size,total)
  writeFileSync('.generated/printed-tags.json',JSON.stringify(linkTags))
  writeFileSync('.generated/book-topics.json',JSON.stringify(result))
  console.log('教材习题',total,'道，考点关联',linked,'条')
}
