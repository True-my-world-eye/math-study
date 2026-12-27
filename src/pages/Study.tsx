import {useState,type ReactNode} from 'react'
import {Link,useParams} from 'react-router-dom'
import {ArrowRight,ArrowUpRight,BookOpen,Check,Circle,ChevronRight,FilePenLine,FlaskConical,SquareFunction,ExternalLink} from 'lucide-react'
import {Crumbs,cx,Empty,Missing,PageHead,SearchBox,Section,Star,SubjectArt} from '../ui/Kit'
import {useSubjectFilter,Subjects} from '../ui/Filters'
import {useRoom} from '../ui/Room'
import {bookLinks,pageUrl} from '../core/books'
import {Layers3,Route,GitBranch,Printer,ListChecks,ChartSpline} from 'lucide-react'
import {MethodLinks} from '../ui/MethodLinks'
import {WorkbookLinks} from './Workbooks'
import {PickedExercises} from './Drill'
import {ChapterReading,RelatedReading} from '../ui/ChapterReading'
import {readingPath} from '../core/insights'
import {directTerms,subjectFor,outsideCourse} from '../core/term-search'
import {CourseHint,MatchingFormulas} from '../ui/CourseHint'
import {belongsToChapter,hasTopic} from '../core/library'
import {names,longNames,tracks,scopeName,subjectName,type Topic,type Track} from '../core/model'
import {relatedLabs,inLabs} from '../labs/catalog'
import {sample} from '../core/run'

export function Study(){
  const {data,t,note}=useRoom()
  const f=useSubjectFilter()
  const [search,set]=useState('')
  const exact=directTerms(search),subject=subjectFor(search),other=outsideCourse(search,t,'考点')
  const topics=f.topics.filter(tp=>subject?tp.chapter.startsWith(subject):exact.length?exact.some(v=>v.topic.id===tp.id):readingPath(tp,search))
  const done=data.topics.filter(v=>note('topic',v.id)?.read).length
  return <>
    <PageHead title="知识库" sub={names[t]+' · '+data.chapters.length+' 章，'+data.topics.length+' 个考点，已读 '+done+' 个'}>
      <Link className="btn primary" to="/course"><BookOpen/>全程复习</Link>
      <Link className="btn" to="/resources"><BookOpen/>学习资源</Link>
      <Link className="btn" to="/textbooks">纸书对照</Link>
      <Link className="btn" to="/handouts"><Printer/>讲义与打印</Link>
    </PageHead>
    <nav className="study-links" aria-label="辅助学习">
      <Link className="text-link" to="/path"><Route/>复习路线</Link>
      <Link className="text-link" to="/study/map"><GitBranch/>先修地图</Link>
      <Link className="text-link" to="/study/basics"><BookOpen/>预备课</Link>
      <Link className="text-link" to="/scope"><BookOpen/>考试范围</Link>
      <Link className="text-link" to="/methods"><Layers3/>大题专题</Link>
      <Link className="text-link" to={'/study/figures'+(f.subject?'?subject='+f.subject:'')}><ChartSpline/>互动图解</Link>
      <Link className="text-link" to={'/study/corrections'+(f.subject?'?subject='+f.subject:'')}>找错训练</Link>
      <Link className="text-link" to={'/study/checks'+(f.subject?'?subject='+f.subject:'')}><ListChecks/>概念辨析</Link>
    </nav>
    <div className="between section-filter"><Subjects f={f}/><SearchBox value={search} onChange={set} placeholder="搜索考点、关键词或公式"/></div>
    {other&&<CourseHint item={other} related={topics.length>0}/>}
    <MatchingFormulas text={search} topics={topics}/>
    {topics.length?data.subjects.map(s=>{
      if(!topics.some(tp=>tp.chapter.startsWith(s)))return null
      return <section className="study-group" key={s}>
        <Section title={subjectName(s,t)} meta={topics.filter(tp=>tp.chapter.startsWith(s)).length+' 个考点'}>
          <Link className="text-link" to={'/practice?subject='+s}>专项练习 <ArrowRight/></Link>
        </Section>
        <div className="surface chapter-index">{data.chapters.filter(c=>c.subject===s).map((c,i)=>{
          const items=topics.filter(tp=>tp.chapter===c.id)
          if(!items.length)return null
          return <div key={c.id} className="index-row">
            <Link className="index-chapter" to={'/chapter/'+c.id}><span>{String(i+1).padStart(2,'0')}</span>{c.title}<ChevronRight/></Link>
            <div className="topic-cloud">{items.map(v=><Link key={v.id} className={cx(note('topic',v.id)?.read&&'read')} to={subject?'/topic/'+v.id:readingPath(v,search)!}>{note('topic',v.id)?.read&&<Check/>}{v.title}</Link>)}</div>
          </div>
        })}</div>
      </section>
    }):!other&&<Empty title="没有匹配的考点"><button className="btn" onClick={()=>{f.setSubject('');set('')}}>清除筛选</button></Empty>}
  </>
}
export function SeeAlso({chapter,topic}:{chapter:string,topic?:Topic}){
  const {data,t}=useRoom()
  const links=bookLinks(data.books,chapter,topic,t)
  const labs=topic?relatedLabs(t,topic.id):inLabs(t).filter(l=>l.topics.some(id=>data.topicsMap.get(id)?.chapter===chapter))
  return <>
    {labs.length>0&&<aside className="surface side-links">
      <h3><FlaskConical/>相关实验与计算</h3>
      {labs.map(l=><Link key={l.id} to={'/lab/'+l.id}>{l.title}<ArrowUpRight/></Link>)}
    </aside>}
    {links.length>0&&<aside className="surface side-links">
      <h3><BookOpen/>对照教材</h3>
      {links.map(({b,n,title,precise,related})=><Link key={b.id+'-'+n} to={pageUrl(b.id,n)}>{b.id==='wu27'&&topic?'武忠祥 · 高数':title}<span>{related?'相关例题 ':topic&&!precise?'章首 ':''}PDF {n} <ChevronRight/></span></Link>)}
      {topic&&<p>标注章首的链接从相关章节开始，其他链接定位到对应小节或例题。</p>}
    </aside>}
    <WorkbookLinks chapter={chapter} topic={topic}/>
    <RelatedReading chapter={chapter} topic={topic?.id}/>
  </>
}
export function Chapter(){
  const {data,t,train,h,note}=useRoom(),{id}=useParams()
  const c=data.chapters.find(x=>x.id===id)
  if(!c)return <Missing title="当前卷种不包含该章节"/>
  const s=c.subject
  const name=subjectName(s,t)
  const topics=data.topics.filter(tp=>tp.chapter===c.id)
  const read=topics.filter(v=>note('topic',v.id)?.read).length
  const bank=data.bank.filter(q=>belongsToChapter(q,c.id))
  const next=topics.find(v=>!note('topic',v.id)?.read)??topics[0]
  const i=data.chapters.filter(ch=>ch.subject===s).indexOf(c)
  return <>
    <Crumbs items={[[name,'/study?subject='+s],c.title]}/>
    <div className="chapter-banner">
      <PageHead title={c.title} eyebrow={names[t]+' · '+name+' / 第 '+(i+1)+' 章'} sub={c.goal}>
        <SubjectArt s={s}/>
      </PageHead>
    </div>
    <div className="study-columns">
      <div className="stack">
        <ChapterReading chapter={c.id}/>
        <div className="surface pad chapter-topline">
          <div className="between wrap"><div><h3>本章考点</h3><p className="meta">已读 {read} / {topics.length}　·　可练 {bank.length} 题</p></div>
            <div className="actions"><Link className="btn" to={'/print/notes/'+c.id}><Printer/>打印讲义</Link>
            <Link className="btn primary" to={'/topic/'+next.id}>{read===0?'开始阅读':read===topics.length?'重新阅读':'继续阅读'}<ArrowRight/></Link></div>
          </div>
          <div className="read-bar"><span style={{width:(read/topics.length*100)+'%'}}/></div>
          <div className="chapter-list">{topics.map((v,j)=>{
            const done=note('topic',v.id)?.read,qs=bank.filter(q=>hasTopic(q,v.id)),count=qs.filter(q=>h.used.has(q.id)).length
            return <div className="chapter-line" key={v.id}>
              <Link to={'/topic/'+v.id}>
                {done?<Check className="mint"/>:<Circle/>}
                <span className="ch-num">{String(j+1).padStart(2,'0')}</span>
                <span>{v.title}</span>
                {v.scope!=='123'&&<span className="tiny-tag">{scopeName(v.scope)}</span>}
              </Link>
              <Link title="查看该考点练习" className="text-link" to={'/practice?topic='+v.id}>{count?count+' / ':''}{qs.length} 题<ChevronRight/></Link>
              <Star kind="topic" id={v.id}/>
            </div>
          })}</div>
        </div>
        <MethodLinks chapter={c.id}/>
        <PickedExercises chapter={c.id}/>
      </div>
      <aside className="stack">
        <div className="surface pad-sm stack">
          <h3>本章练习</h3>
          <Link className="btn block" to={'/custom?chapter='+c.id}><FilePenLine/>自选考点与题型</Link>
          {data.hasPapers&&<Link className="text-link" to={'/papers/distribution?chapter='+c.id}>历年考点分布 <ArrowRight/></Link>}
          <button className="btn primary block" disabled={!bank.length} onClick={()=>train(sample(bank,Math.min(10,bank.length),h.used),c.title+' · 章节练习')}><FilePenLine/>随机练 {Math.min(10,bank.length)} 题</button>
          <Link className="btn block" to={'/study/map?chapter='+c.id}><GitBranch/>本章先修地图</Link>
          <Link className="btn block" to={'/study/figures?chapter='+c.id}><ChartSpline/>本章互动图解</Link>
          <Link className="btn block" to={'/study/corrections?chapter='+c.id}>本章找错训练</Link>
          <Link className="btn block" to={'/study/checks?chapter='+c.id}><ListChecks/>本章概念辨析</Link>
          <Link className="btn block" to={'/practice?chapter='+c.id}>按题型选题 <ArrowRight/></Link>
          <Link className="btn block" to={'/blueprints?target=c-'+c.id}>从本章开始组卷 <ArrowRight/></Link>
          <Link className="text-link" to={'/formulas?chapter='+c.id}><SquareFunction/>本章公式</Link>
        </div>
        <SeeAlso chapter={c.id}/>
      </aside>
    </div>
  </>
}
const scopeText:Record<Track,[string,string,string]>={
  1:['高等数学、线性代数、概率论与数理统计','空间解析几何、三重积分、曲线与曲面积分、傅里叶级数，以及区间估计、假设检验。','约 60% / 20% / 20%'],
  2:['高等数学、线性代数','一元微积分、常微分方程、多元函数微分学、二重积分和线性代数。无穷级数、概率统计不列入本卷。','约 80% / 20%'],
  3:['微积分、线性代数、概率论与数理统计','经济中的边际量和弹性、一阶差分方程、常数项和幂级数。留意数理统计的要求与数一有别。','约 60% / 20% / 20%']
}
export function Scope(){
  const {t,switchTrack,data}=useRoom()
  const link=(url:string,label:ReactNode)=><a className="text-link accent" href={url} target="_blank" rel="noreferrer">{label}<ExternalLink/></a>
  return <>
    <Crumbs items={[['知识库','/study'],'考试范围']}/>
    <PageHead title="三种试卷怎么选" sub="按招生单位专业目录中的科目代码选择。卷种切换时，复习范围、组卷策略和个人记录一起切换。"/>
    <div className="grid cols3">{tracks.map(n=><section key={n} className={cx('surface pad stack scope-card',t===n&&'active')}>
      <div className="between"><h2>{longNames[n]} <span className="muted">30{n}</span></h2>{t===n&&<span className="pill on">当前卷种</span>}</div>
      <div><strong>{scopeText[n][0]}</strong><p className="meta">{scopeText[n][2]}</p></div>
      <p className="sub push">{scopeText[n][1]}</p>
      {t===n?<Link className="btn primary" to="/study">查看 {data.topics.length} 个考点 <ArrowRight/></Link>:<button className="btn" onClick={()=>switchTrack(n,'/study')}>切换到{names[n]}</button>}
    </section>)}</div>
    <section className="surface pad scope-notes">
      <h2>现行题型</h2>
      <p>按近年试卷练习，满分 150 分，时长 180 分钟。第 1 至 10 题为单项选择题，每题 5 分。第 11 至 16 题为填空题，每题 5 分。最后 6 道解答题共 70 分。科目比例是约数，模拟卷参考近年各题所在科目与分值编排。历史卷保留当年结构。</p>
      <h2>范围依据</h2>
      <p>本站按 2027 年版大纲和公开整理资料划分复习单元。不同教材的分章和选题口径有差异，教材原页与早期真题可能包含当前卷种不要求的内容。报考时请核对当年的正式大纲和招生简章。</p>
      <div className="actions">{link('https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=6aa1910be119ac97297a608f','高教社大纲书目')}{link('https://chnragdoll.github.io/anki-pipeline/math/','公开大纲整理本')}<Link className="text-link" to="/sources">查看资料说明 <ArrowRight/></Link></div>
    </section>
  </>
}
