import {useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {ArrowRight,BookOpen,ChevronRight,LibraryBig,PanelLeftOpen,PenLine} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Empty,PageHead,SearchBox,Section} from '../ui/Kit'
import {ChapterReading,ReferenceLink,TopicReference} from '../ui/ChapterReading'
import {courseRefs,openingOf,providers,readingsFor,resourcesLink} from '../core/readings'
import {match,titleOf} from '../core/library'
import {subjectName,names} from '../core/model'
import {bookLinks,pageUrl} from '../core/books'
import {hasPrimary} from '../core/primary'
import {OriginalEntry} from '../ui/OriginalPages'
import {website} from '../core/edition'
import {catalogLink} from '../core/course'

const nn=(v:number)=>String(v).padStart(2,'0')
export default function Resources(){
  const {data,t}=useRoom()
  const [params,choose]=useSearchParams()
  const [filter,search]=useState('')
  const focused=data.topicsMap.get(params.get('topic')??'')
  const c=data.chapters.find(r=>r.id===(focused?.chapter??params.get('chapter')))??data.chapters[0]
  const change=(id:string)=>{search('');choose({chapter:id})}
  const chapters=data.chapters.map(unit=>({
    unit,opening:openingOf(unit.id),cn:courseRefs(unit.id),sections:readingsFor(unit.id,data)
  }))
  const {sections,cn}=chapters.find(v=>v.unit===c)!
  if(focused)sections.sort((a,b)=>Number(b.topics.includes(focused.id))-Number(a.topics.includes(focused.id)))
  const books=bookLinks(data.books,c.id,focused,t)
  const results=filter.trim()?chapters.flatMap(({unit,opening,cn,sections})=>{
    const common=[unit.title,unit.goal,opening.title,opening.question,subjectName(unit.subject,t),...cn.flatMap(v=>[v.title,v.hint])].join(' ')
    const hit=match(common,filter)
    const relevant=hit?[]:sections.filter(r=>match([common,r.title,r.prompt,providers[r.provider],...r.topics.flatMap(id=>[titleOf(id),data.topicsMap.get(id)!.aliases])].join(' '),filter))
    return hit||relevant.length?[{unit,opening,relevant}]:[]
  }):null
  return <>
    <PageHead title="学习资源" sub={names[t]+' · '+chapters.length+' 章导读，按考点推荐中文课程和英文小节。站内内容可独立学习，外部课程需联网，部分视频需登录或等候开课。'}>
      <Link className="btn" to="/study"><BookOpen/>知识库</Link>
      {(website||data.books.length>0)&&<Link className="btn" to="/books"><LibraryBig/>{website&&!data.books.length?hasPrimary?'教材原页':'随身书架':'教材书架'}</Link>}
      <Link className="btn" to={focused?'/textbooks?topic='+focused.id:'/textbooks'}><LibraryBig/>纸书对照</Link>
      <Link className="btn" to="/sources">资料来源</Link>
    </PageHead>
    <div className="readings-layout">
      <nav className="surface reading-nav" aria-label="选择阅读章节">
        <SearchBox value={filter} onChange={search} placeholder="搜考点、课程或学校"/>
        <label className="reading-select">切换章节
          <select value={c.id} onChange={e=>change(e.target.value)}>
            {data.subjects.map(s=><optgroup label={subjectName(s,t)} key={s}>
              {data.chapters.filter(r=>r.subject===s).map((r,i)=><option key={r.id} value={r.id}>{nn(i+1)}　{r.title}</option>)}
            </optgroup>)}
          </select>
        </label>
        <div className="reading-scroll">
          {data.subjects.map(s=><section key={s}>
            <h3>{subjectName(s,t)}</h3>
            {data.chapters.filter(r=>r.subject===s).map((r,i)=>
              <button key={r.id} aria-pressed={r===c&&!results} onClick={()=>change(r.id)}><span>{nn(i+1)}</span>{r.title}<ChevronRight/></button>)}
          </section>)}
        </div>
      </nav>
      {results?<section className="reading-search">
        <Section title={'找到 '+results.length+' 章'}><button className="text-link accent" onClick={()=>search('')}>清空搜索</button></Section>
        {!results.length&&<Empty title="没有匹配的资料">试试「积分」「同济」「MIT」或其他考点名。</Empty>}
        {results.map(({unit,opening,relevant})=><article className="surface" key={unit.id}>
          <button onClick={()=>change(unit.id)}>{unit.title}<ChevronRight/></button>
          <p>{opening.title}</p>
          {relevant.map(r=><Link className="text-link" key={r.url} onClick={()=>search('')} to={resourcesLink(unit.id,r.topics[0])}>{r.title}<ChevronRight/></Link>)}
        </article>)}
      </section>:<article className="reading-page" key={c.id}>
        <div className="reading-title">
          <div className="eyebrow">{subjectName(c.subject,t)}　/　{names[t]}</div>
          <h2>{c.title}</h2>
          <div className="actions">
            <Link className="text-link accent" to={'/chapter/'+c.id}><PanelLeftOpen/>本章考点</Link>
            <Link className="text-link" to={catalogLink(c.id)}><BookOpen/>顺序复习</Link>
            <Link className="text-link" to={'/custom?chapter='+c.id}><PenLine/>自选练习</Link>
            {data.hasPapers&&<Link className="text-link" to={'/papers/solutions?chapter='+c.id}>本章真题<ArrowRight/></Link>}
          </div>
        </div>
        {focused&&<div className="reading-related surface">
          <div className="between wrap"><b>正在查阅 · {focused.title}</b>
            <Link className="text-link accent" to={'/topic/'+focused.id}>回到讲义<ArrowRight/></Link></div>
          <OriginalEntry key={focused.id} id={focused.id}/>
          <TopicReference row={sections[0]}/>
        </div>}
        <ChapterReading chapter={c.id} expanded={!focused}/>
        {books.length>0&&<section className="surface reading-shelf">
          <h3>对照教材{focused&&' · '+focused.title}</h3>
          {books.map(({b,n,title,precise,related})=><Link key={b.id+'-'+n} to={pageUrl(b.id,n)}>{title}
            <span>{related?'相关例题':precise?'对应页':'章首'} · PDF {n}<ChevronRight/></span></Link>)}
        </section>}
        <section className="surface reading-sources">
          <h3>中文课程</h3>
          {cn.map(r=><ReferenceLink key={r.url} title={r.title} provider="中国大学 MOOC" url={r.url} prompt={'建议查阅'+r.hint+'相关内容。'}/>)}
        </section>
        {sections.length>Number(!!focused)&&<section className="surface reading-sources">
          <h3>{focused?'本章其他英文小节':'按考点读英文小节'}</h3>
          {sections.slice(focused?1:0).map(r=><div key={r.title} className="reading-entry">
            <TopicReference row={r}/>
            <div>{r.topics.map(id=><Link key={id} to={'/topic/'+id}>{titleOf(id)}<ChevronRight/></Link>)}</div>
          </div>)}
        </section>}
        <div className="reading-bottom"><Link className="btn" to={'/chapter/'+c.id}><BookOpen/>阅读本章讲义</Link>
          <Link className="btn primary" to={'/custom?chapter='+c.id}>练本章<ArrowRight/></Link></div>
      </article>}
    </div>
  </>
}
