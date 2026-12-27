import {Link} from 'react-router-dom'
import {ChevronRight,Layers3} from 'lucide-react'
import {useRoom} from './Room'
import {More,Section} from './Kit'
import {relatedMethods,progressOf} from '../core/methods'

export function MethodLinks({chapter,topic}:{chapter:string,topic?:string}){
  const {t,h}=useRoom()
  const methods=relatedMethods(t,chapter,topic)
  if(!methods.length)return null
  return <section className="surface pad method-links">
    <Section title="大题专题"><More to={'/methods?'+(topic?'topic='+topic:'chapter='+chapter)}>查看专题</More></Section>
    {methods.slice(0,4).map(m=><Link key={m.id} to={'/methods/'+m.id}>
      <Layers3/><strong>{m.title}</strong><span>{progressOf(m,h).reviewed} / 3</span><ChevronRight/>
    </Link>)}
  </section>
}
