import data from '../../.generated/principles.json'
import type {Principle} from './principle-model'

const rows=data as Record<string,Principle>
export function principle(id:string):Principle{return rows[id]}
export function principleText(id:string){
  const p=rows[id]
  return p?[...p.terms,p.lead,...p.body,p.purpose,p.boundary,p.contrast?.caption,...(p.contrast?.rows.flatMap(r=>[r.term,r.body])??[])].filter(Boolean).join(' '):''
}
