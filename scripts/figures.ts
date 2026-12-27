import {readdirSync,writeFileSync} from 'node:fs'
import type {Topic} from '../src/core/model'
import type {Collection} from '../src/ui/explain/model'
import {conceptTitles,hasConceptDemo} from '../src/ui/ConceptDemo'

type Item={title:string,kind:'space'|'board'|'plot',controls:string[]}
// Collect only the catalogue. The classroom and the figure browser share one
// implementation per diagram, loaded on demand a chapter at a time.
export async function indexFigures(topics:Topic[],partial=false){
  const manifest:Record<string,Item>=Object.create(null)
  const chapter=new Map(topics.map(t=>[t.id,t.chapter]))
  for(const [id,title] of Object.entries(conceptTitles)){
    if(!hasConceptDemo(id)||!chapter.has(id)&&!partial)throw Error('考点图解缺失 '+id)
    manifest[id]={title,kind:'plot',controls:[]}
  }
  const folder=new URL('../src/ui/explain/chapters/',import.meta.url)
  for(const name of readdirSync(folder).filter(f=>/^[clp]\d\d\.tsx$/.test(f)).sort()){
    const {examples}:{examples:Collection}=await import(new URL(name,folder).href)
    for(const [id,item] of Object.entries(examples)){
      if(partial&&!chapter.has(id))continue
      if(chapter.get(id)!==name.slice(0,3)||manifest[id])throw Error('考点图解归属异常 '+name+' '+id)
      const drawing=item.draw(...item.controls.map(c=>c.init))
      manifest[id]={title:item.title,kind:'space' in drawing?'space':'board' in drawing?'board':'plot',controls:item.controls.map(c=>c.label)}
    }
  }
  const missing=topics.filter(t=>!manifest[t.id])
  if(missing.length&&!partial)throw Error('缺少考点图解 '+missing.map(t=>t.id).join('、'))
  writeFileSync('.generated/figures.json',JSON.stringify(manifest))
  const all=Object.values(manifest)
  console.log('图解索引',all.length,'项，其中空间图',all.filter(t=>t.kind==='space').length,'项')
}
