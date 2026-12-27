import type {ComponentType} from 'react'
import {OptionalDiagram} from '../demos/SolvedDiagram'
import {ConceptDemo,hasConceptDemo} from '../ConceptDemo'
import {Viewer,type Collection} from './model'
import {Stage} from '../../labs/space/Stage'

const files=import.meta.glob<{examples:Collection}>('./chapters/*.tsx')
type View=ComponentType<{id:string}>
const loaders=new Map<string,()=>Promise<{default:View}>>()
for(const [path,load] of Object.entries(files)){
  const ch=path.split('/').pop()!.split('.')[0]
  loaders.set(ch,async()=>{
    const {examples}=await load()
    return {default:({id})=>Object.hasOwn(examples,id)?<Viewer example={examples[id]} Stage={Stage}/>:null}
  })
}
export function Illustration({chapter,id}:{chapter:string,id:string}){
  if(hasConceptDemo(id))return <ConceptDemo id={id}/>
  const load=loaders.get(chapter)
  return load?<OptionalDiagram key={id} id={id} load={load}/>:null
}
