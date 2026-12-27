import {Link} from 'react-router-dom'
import {ArrowRight,BookMarked,ChevronDown,ExternalLink,PenLine} from 'lucide-react'
import {courseRefs,openingOf,providers,readingFor,resourcesLink,type Reading} from '../core/readings'
import {titleOf} from '../core/library'
import {TopicMath,Rich} from './Math'

export function ChapterReading({chapter,expanded=false}:{chapter:string,expanded?:boolean}){
  const o=openingOf(chapter)
  return <details key={chapter} className="surface reading-start" open={expanded}>
    <summary>
      <span className="opening-kicker">本章一问</span>
      <h2>{o.title}</h2><ChevronDown/>
      <span className="opening-question"><Rich s={o.question}/></span>
    </summary>
    <div className="reading-proof">
      <p className="opening-idea"><Rich s={o.idea}/></p>
      <h3>一步步推</h3>
      {o.steps.map((line,i)=>line[0]==='='?<div key={i} className="opening-math"><TopicMath s={line.slice(1)}/></div>:<p key={i}><Rich s={line}/></p>)}
      <div className="opening-caution"><b>留意条件</b><p><Rich s={o.boundary}/></p></div>
      <section className="reading-try">
        <h3>换个条件试试</h3>
        <p><Rich s={o.tryIt}/></p>
        <details><summary>核对思路<ChevronDown/></summary><p><Rich s={o.answer}/></p></details>
      </section>
      <div className="actions">
        <Link className="text-link accent" to={'/topic/'+o.topic}>精读 · {titleOf(o.topic)}<ArrowRight/></Link>
        <Link className="text-link" to={'/custom?topic='+o.topic}><PenLine/>自选相关题</Link>
      </div>
    </div>
  </details>
}

export function ReferenceLink({title,url,provider,prompt}:{title:string,url:string,provider:string,prompt:string}){
  return <a className="reading-reference" href={url} rel="noreferrer" target="_blank">
    <span>{provider}</span>
    <b>{title}<ExternalLink aria-hidden="true"/></b>
    <p>{prompt}</p>
  </a>
}
export function TopicReference({row}:{row:Reading}){
  return <ReferenceLink {...row} provider={providers[row.provider]+' · 英文'}/>
}
export function RelatedReading({chapter,topic,paper=true}:{chapter:string,topic?:string,paper?:boolean}){
  const cn=courseRefs(chapter)
  return <aside className="surface reading-aside">
    <h3><BookMarked/>延伸阅读</h3>
    {topic&&<TopicReference row={readingFor(topic)}/>}
    {cn.map(r=><ReferenceLink key={r.url} provider="中国大学 MOOC · 中文" title={r.title} url={r.url} prompt={'建议查阅「'+r.hint+'」相关内容。'}/>)}
    {paper&&<Link className="text-link" to={topic?'/textbooks?topic='+topic:'/textbooks?chapter='+chapter}><BookMarked/>纸书页码与题号<ArrowRight/></Link>}
    <Link className="text-link accent" to={resourcesLink(chapter,topic)}>本章导读与全部资料<ArrowRight/></Link>
  </aside>
}
