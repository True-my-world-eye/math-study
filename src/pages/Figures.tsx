import {useEffect,useMemo,useRef} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,BookOpen,Bookmark,Box,ChartSpline,ChevronLeft,ChevronRight,FlaskConical,ListChecks,Rows3} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {ChapterSelect,Subjects,useSubjectFilter} from '../ui/Filters'
import {Crumbs,cx,Empty,More,PageHead,QLink,ReadingSize,SearchBox,Section,Segments,Star} from '../ui/Kit'
import {Illustration} from '../ui/explain/Illustration'
import {CheckConcept} from '../ui/Classroom'
import {Rich} from '../ui/Math'
import {figureMatches,figureOf,figureUrl,kindsOfFigures} from '../core/figures'
import {checkLabel,checkRows,type CheckRow} from '../core/checks'
import {chapterName} from '../core/chapters'
import {hasTopic} from '../core/library'
import {names} from '../core/model'
import {relatedLabs} from '../labs/catalog'

const icons={space:Box,board:Rows3,plot:ChartSpline}
function Focus({row}:{row:CheckRow}){
  const {topic:tp,progress,errors}=row
  const {id,chapter,title}=tp
  const {data,t}=useRoom()
  const papers=data.bank.filter(q=>q.paper&&hasTopic(q,id)).sort((a,b)=>b.paper!.year-a.paper!.year||a.paper!.no-b.paper!.no)
  const labs=relatedLabs(t,id)
  return <article className="stack figure-focus" data-figure={id}>
    <div className="surface figure-paper">
      <div className="between wrap figure-top">
        <Link className="text-link" to={'/chapter/'+chapter}>{chapterName(chapter)}<ArrowUpRight/></Link>
        <div className="row"><ReadingSize/><Star kind="topic" id={id}/></div>
      </div>
      <h2>{title}</h2>
      <div className="example-figure"><Illustration chapter={chapter} id={id}/></div>
      <div className="between wrap figure-follow">
        <div className="actions">
          <Link className="text-link accent" to={figureUrl(id)}><BookOpen/>读讲义</Link>
          {tp.walk&&<Link className="text-link" to={'/topic/'+id+'?section=example'}>看例题 <ArrowUpRight/></Link>}
          {labs.slice(0,2).map(l=><Link className="text-link" key={l.id} to={'/lab/'+l.id}><FlaskConical/>{l.title}</Link>)}
        </div>
        <Link className={cx('text-link',progress.due&&'amber')} to={'/study/checks?topic='+id}>{checkLabel(row)}<ChevronRight/></Link>
      </div>
      <details className="figure-text"><summary>回顾原理与易错点<ChevronRight/></summary>
        {row.reading.body.map((s,i)=><p key={i}><Rich s={s}/></p>)}
        <p><strong>小心　</strong><Rich s={tp.trap}/></p>
      </details>
      <CheckConcept id={id} section={null} full={false}/>
    </div>
    {!!errors.length&&<div className="surface pad">
      <Section title="再看一次错题" meta={errors.length+' 题'}><More to={'/review?topic='+id}>错题本</More></Section>
      {errors.slice(0,3).map(k=>{
        const q=data.byId.get(k)
        return q?<QLink key={k} q={q} compact/>:null
      })}
    </div>}
    {!!papers.length&&<div className="surface pad">
      <Section title="真题里怎么考" meta={papers.length+' 题'}><More to={'/papers/solutions?topic='+id}>真题研读</More></Section>
      {papers.slice(0,3).map(q=><QLink key={q.id} q={q} compact/>)}
    </div>}
  </article>
}
export default function Figures(){
  const f=useSubjectFilter()
  const {data,t,h}=useRoom()
  const all=useMemo(()=>checkRows(data,h),[data,h])
  const kind=kindsOfFigures.find(v=>v[0]===f.params.get('kind'))?.[0]??''
  const status=f.params.get('from')??'',q=f.params.get('q')??''
  const at=f.params.get('at')??f.topic
  const allowed=new Set(f.topics.map(x=>x.id))
  const rows=all.filter(r=>allowed.has(r.topic.id)&&figureMatches(r.topic,kind,q)&&
    (status==='marked'?r.star:status==='errors'?r.errors.length>0:true))
  const n=Math.max(0,rows.findIndex(r=>r.topic.id===at)),item=rows[n]
  const list=useRef<HTMLElement>(null)
  const select=(v:string)=>f.set({at:v,topic:''})
  useEffect(()=>{
    const panel=list.current
    const el=panel?.querySelector<HTMLElement>('[aria-current]')
    if(panel&&el&&panel.clientHeight){
      const y=el.offsetTop
      if(y<panel.scrollTop||y+el.offsetHeight>panel.scrollTop+panel.clientHeight)
        panel.scrollTop=Math.max(0,y-panel.clientHeight/3)
    }
  },[item?.topic.id,n])
  return <div className="figures">
    <Crumbs items={[[names[t]+' · 知识库','/study'],'互动图解']}/>
    <PageHead title="互动图解" sub={names[t]+' · '+all.length+' 个考点。先想想改变一个条件会怎样，再动手试。'}>
      <Link className="btn" to="/labs"><FlaskConical/>实验室</Link>
      <Link className="btn" to={'/study/checks'+(f.chapter?'?chapter='+f.chapter:f.subject?'?subject='+f.subject:'')}><ListChecks/>概念辨析</Link>
    </PageHead>
    <div className="figure-filters">
      <Subjects f={f}/>
      <div className="actions">
        <ChapterSelect f={f}/>
        <SearchBox value={q} onChange={v=>f.set({q:v,at:''})} placeholder="搜索图解、考点或参数"/>
      </div>
      <Segments label="图解形式" value={kind} options={kindsOfFigures} onChange={v=>f.set({kind:v})}/>
      <div className="actions">
        <button className={cx('text-link',status==='marked'&&'mint')} aria-pressed={status==='marked'} onClick={()=>f.set({from:status==='marked'?'':'marked'})}><Bookmark/>收藏考点</button>
        <button className={cx('text-link',status==='errors'&&'mint')} aria-pressed={status==='errors'} onClick={()=>f.set({from:status==='errors'?'':'errors'})}><ListChecks/>关联错题</button>
      </div>
    </div>
    {!item?<div className="surface"><Empty title={status==='marked'?'这里还没有收藏的考点':status==='errors'?'这里没有待复习的关联错题':'没有匹配的图解'}>
      <button className="btn" onClick={()=>f.set({kind:'',at:'',q:'',subject:'',chapter:'',topic:'',from:''})}>查看全部图解</button>
    </Empty></div>:<div className="figure-columns">
      <aside className="surface figure-list">
        <div className="between figure-count">
          <strong>图解目录</strong>
          <div className="row">
            <button className="icon" aria-label="上一幅图解" disabled={n===0} onClick={()=>select(rows[n-1].topic.id)}><ChevronLeft/></button>
            <span className="meta" aria-live="polite">{n+1} / {rows.length}</span>
            <button className="icon" aria-label="下一幅图解" disabled={n+1===rows.length} onClick={()=>select(rows[n+1].topic.id)}><ChevronRight/></button>
          </div>
        </div>
        <select className="figure-choose" aria-label="选择图解" value={item.topic.id} onChange={e=>select(e.target.value)}>
          {rows.map(({topic},i)=><option key={topic.id} value={topic.id}>{i+1}　{topic.title} · {figureOf(topic.id)?.title}</option>)}
        </select>
        <nav ref={list} aria-label="图解目录">
          {rows.map(({topic:tp,star},i)=>{
            const info=figureOf(tp.id)!,Icon=icons[info.kind]
            return <button type="button" key={tp.id} onClick={()=>select(tp.id)} aria-current={i===n?'true':undefined}>
              <Icon/><span><small>{tp.title}{star&&<Bookmark/>}</small>{info.title}</span>{i===n&&<ArrowRight/>}
            </button>
          })}
        </nav>
      </aside>
      <Focus key={item.topic.id} row={item}/>
    </div>}
  </div>
}
