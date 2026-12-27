import {Link,useNavigate} from 'react-router-dom'
import {useFilterParams} from '../ui/useFilterParams'
import {ArrowLeft,ArrowRight,ArrowUpRight,Bookmark,BookOpen,Check,ChevronsRight,ListFilter,NotebookPen,Shuffle} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Crumbs,cx,Empty,Loading,Missing,PageHead,SearchBox,Segments} from '../ui/Kit'
import {MethodLinks} from '../ui/MethodLinks'
import {chapterName} from '../core/chapters'
import {names,subjectName} from '../core/model'
import {hasTopic} from '../core/library'
import {reviewable} from '../core/atlas'
import {useReviewLimits} from '../ui/CompareLink'
import {foundationTitles} from '../core/foundations'
import {backToTopics,filterCards,filteredUrl,practice,practiceSize,practiceState,sources,tagTitle,tagUrl,topicPractice,type BookCard} from '../core/practice'

function Line({card,params,topic}:{card:BookCard,params:URLSearchParams,topic:string}){
  const {note}=useRoom()
  const status=note(card.resource,card.id)
  return <li className={cx('practice-item',status?.read&&'done')}>
    <Link className="exercise-intro" to={filteredUrl(card,params)} aria-label={card.heading+' · '+card.section+' · 第 '+card.v.no+' 题'}>
      <span className={cx('item-n',card.resource)}>{card.v.no}</span>
      <span><b>{card.section}</b><small>{card.heading}</small></span>
    </Link>
    <div className="practice-tags">
      {card.tags.map((id,i)=><Link to={topicPractice(id)} key={id} className={cx(topic===id&&'selected')} replace title={'筛选'+tagTitle(id)}>
        {i===0&&<small>主考</small>}{tagTitle(id)}</Link>)}
    </div>
    <Link to={filteredUrl(card,params)} className="row practice-open" aria-label={'打开 '+card.heading+' '+card.section+' 第 '+card.v.no+' 题'}>
      {status?.star&&<Bookmark aria-label="已收藏" fill="currentColor"/>}{status?.text&&<NotebookPen aria-label="有笔记"/>}
      {status?.read?<><Check/><span>已练</span></>:<span>去做题</span>}<ChevronsRight/>
    </Link>
  </li>
}
export default function TopicPractice(){
  const {t,data,note,loading}=useRoom()
  const [params,set]=useFilterParams()
  const nav=useNavigate()
  const limits=useReviewLimits()
  const index=practice(data)
  if(loading)return <Loading/>
  if(!index.cards.length)return <Missing title="本机未加载教材考点索引">
    <p>可在书架查原书目录，或连接本机服务后更新教材离线副本。</p>
    <Link to="/books" className="btn">返回书架</Link>
  </Missing>
  const {topic,chapter,src,main,mode,raw,list,base}=filterCards(data,params,note)
  const selected=data.topicsMap.get(topic),prep=foundationTitles.has(topic)
  const active=topic?(prep?'pre':selected?.chapter):chapter
  const live=data.topics.filter(tp=>!active||active===tp.chapter)
  const unlinked=!!selected&&!index.byTag.has(topic)
  const hasPrep=!active||active==='pre'
  const hold=topic&&!selected&&!prep||!topic&&active&&active!=='pre'&&!data.chapters.some(v=>v.id===active)
  const available=topic&&selected&&limits&&data.bank.some(q=>reviewable(q,data,limits)&&hasTopic(q,topic))
  const pageCount=Math.max(1,Math.ceil(list.length/practiceSize))
  const page=Math.max(1,Math.min(pageCount,Math.trunc(Number(params.get('page')))||1))
  const slice=list.slice((page-1)*practiceSize,page*practiceSize)
  const done=base.filter(v=>note(v.resource,v.id)?.read).length
  const first=list.find(v=>!note(v.resource,v.id)?.read)??list[0]
  const change=(items:Record<string,string>,scroll=false)=>{
    const p=new URLSearchParams(params)
    p.delete('page')
    for(const [k,v] of Object.entries(items)){
      if(v)p.set(k,v)
      else p.delete(k)
    }
    set(p,{replace:true})
    if(scroll)window.scrollTo(0,0)
  }
  const parts=sources.filter(([id])=>id===''||index.cards.some(v=>id==='j'?v.resource==='drill':id==='z'?v.resource==='workbook':v.source===id))
  const single=topic?tagTitle(topic):active==='pre'?'预备知识':active?chapterName(active):''
  const pick=()=>{if(list.length)nav(filteredUrl(list[Math.floor(Math.random()*list.length)],params))}
  return <>
    <Crumbs items={[[ '教材书架','/books' ],'按考点练习']}/>
    <PageHead title="按考点练教材题" sub={names[t]+' · 已关联 '+index.cards.length.toLocaleString('en-US')+' 道书内习题。选一个考点，可以连续练不同书里的同类题。'}>
      {index.guide&&<Link to="/drill?view=single" className="btn">660 题号表<ArrowUpRight/></Link>}
      {index.book&&<Link to="/workbooks" className="btn">1000 题号表<ArrowUpRight/></Link>}
    </PageHead>
    <section className="surface pad practice-tools">
      <div className="practice-filters">
        <select aria-label="科目与章节" value={active??''} onChange={e=>change({chapter:e.target.value,topic:'',main:e.target.value?params.get('main')??'':''})}>
          <option value="">全部章节</option>
          <option value="pre">预备知识</option>
          {data.subjects.map(s=><optgroup label={subjectName(s,t)} key={s}>
            {data.chapters.filter(c=>c.subject===s).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
          </optgroup>)}
        </select>
        <select aria-label="指定知识点" value={topic} onChange={e=>change({topic:e.target.value,chapter:e.target.value?'':active??''})}>
          <option value="">{active?'本章全部考点':'全部考点'}</option>
          {hasPrep&&<optgroup label="预备知识">{[...foundationTitles].filter(([id])=>index.byTag.has(id)).map(([id,name])=><option key={id} value={id}>{name}（{index.byTag.get(id)!.length}）</option>)}</optgroup>}
          {data.chapters.filter(c=>live.some(v=>v.chapter===c.id)).map(c=><optgroup label={c.title} key={c.id}>
            {live.filter(tp=>tp.chapter===c.id).map(v=><option key={v.id} value={v.id}>{v.title}（{index.byTag.get(v.id)?.length??'暂无教材题'}）</option>)}
          </optgroup>)}
        </select>
        <select value={src} aria-label="教材和篇目" onChange={e=>change({source:e.target.value})}>
          {parts.map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
        <SearchBox placeholder="搜考点或题号" value={raw} onChange={s=>change({find:s.slice(0,80)})}/>
      </div>
      <div className="between wrap">
        <Segments label="练习状态" value={mode} options={practiceState} onChange={s=>change({show:s==='all'?'':s})}/>
        <div className="actions">
          {active&&<label className="main-only"><input type="checkbox" checked={main} onChange={e=>change({main:e.target.checked?'1':''})}/>仅看主考</label>}
          <button className="text-link" onClick={()=>set({},{replace:true})}><ListFilter/>清空筛选</button>
        </div>
      </div>
    </section>
    {list.length?<section className="surface practice-output">
      <div className="between wrap practice-head">
        <div>
          <h2>{single||'教材练习'}</h2>
          <div className="actions">
            <span className="meta">符合条件 {list.length} 题　·　已练 {done} / {base.length}</span>
            {topic&&<Link className="text-link accent" to={tagUrl(topic)}><BookOpen/>{prep?'基础补习':'回看精讲'}</Link>}
            {selected&&<Link className="text-link accent" to={'/practice?topic='+topic+'&source=method'}>原创大题<ArrowUpRight/></Link>}
            {available&&<Link className="text-link accent" to={'/papers/solutions?topic='+topic}>真题研读<ArrowUpRight/></Link>}
          </div>
        </div>
        <div className="actions">
          <Link className="btn primary" to={filteredUrl(first,params)}>{note(first.resource,first.id)?.read?'重练':done?'继续练习':'开始练习'} <ArrowRight/></Link>
          <button className="btn" onClick={pick}><Shuffle/>抽一道</button>
        </div>
      </div>
      <ul className="practice-lines">
        {slice.map(card=><Line key={card.path} card={card} params={params} topic={topic}/>)}
      </ul>
      <div className="practice-pager between">
        {page>1?<Link to={backToTopics(params,(page-2)*practiceSize)} replace className="btn small" onClick={()=>window.scrollTo(0,0)}><ArrowLeft/>上一页</Link>:<span/>}
        <label className="row"><select aria-label="选择列表页码" value={page} onChange={e=>change({page:e.target.value},true)}>
          {Array.from({length:pageCount},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
        </select> / {pageCount}</label>
        {page<pageCount?<Link to={backToTopics(params,page*practiceSize)} replace className="btn small" onClick={()=>window.scrollTo(0,0)}>下一页<ArrowRight/></Link>:<span/>}
      </div>
    </section>:<>
      <Empty title={hold?'当前卷种没有这个知识点':unlinked?single+' · 暂无教材题':'没有符合条件的习题'}>
        {unlinked&&<p>当前已加载的题册还没有关联这个考点。可从随堂练习起步，再用下方大题练完整推导。</p>}
        <div className="actions">
          {selected&&<Link className="btn primary" to={'/practice?topic='+topic+'&source=basic'}>练本考点基础题<ArrowRight/></Link>}
          {(selected||prep)&&<Link className="btn" to={tagUrl(topic)}><BookOpen/>{prep?'基础补习':'回看精讲'}</Link>}
          {available&&<Link className="btn" to={'/papers/solutions?topic='+topic}>真题研读</Link>}
          {topic&&index.byTag.has(topic)&&<Link className="btn" to={topicPractice(topic)} replace>看同考点全部教材题</Link>}
          <button className="btn" onClick={()=>set({},{replace:true})}>查看本卷全部</button>
        </div>
      </Empty>
      {selected&&<MethodLinks chapter={selected.chapter} topic={topic}/>}
    </>}
    <aside className="book-explain"><p>题号沿用原书。主考指解题时优先训练的知识点，其他标签表示还会用到的方法。关联由本站整理，可回到原页核对。已练和笔记与题号表同步。</p></aside>
  </>
}
