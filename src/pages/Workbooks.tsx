import {useEffect,useRef,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,Bookmark,BookOpen,Check,ChevronLeft,ChevronRight,ListOrdered,NotebookPen,Shuffle} from 'lucide-react'
import {Crumbs,cx,Empty,Loading,Missing,PageHead,SearchBox,Segments,Star} from '../ui/Kit'
import {useRoom} from '../ui/Room'
import {names,type Topic} from '../core/model'
import {match} from '../core/library'
import {practice,chapterPractice,topicPractice} from '../core/practice'
import {chapterName} from '../core/chapters'
import {workbook,workbookLocation,itemName,shortTitle,itemUrl,workbookUrl,stageNames,stageOf,setLink,setTitle,partOf,setsFor,type Workbook,type WorkbookItem,type WorkbookLocation,type Stage} from '../core/workbook'

const choices=[['all','全部'],['todo','未练'],['read','已练'],['star','收藏'],['memo','笔记']] as const
type Choice=typeof choices[number][0]
const stages=[['b','基础篇'],['s','强化篇'],['t','综合篇']] as const

function Directory({book}:{book:Workbook}){
  const {note,t}=useRoom()
  const [params,select]=useSearchParams()
  const [query,search]=useState('')
  const [mode,filter]=useState<Choice>('all')
  const requested=book.groups.find(v=>v.id===params.get('set'))
  const stage=requested?stageOf(requested):stages.find(([id])=>id===params.get('stage'))?.[0]??'b'
  const current=requested??book.groups.find(v=>stageOf(v)===stage)!
  const [random,pick]=useState<WorkbookItem>()
  const menu=useRef<HTMLElement>(null)
  const groups=book.groups.filter(g=>stageOf(g)===stage&&match(setTitle(g,t)+' '+g.chapters.map(chapterName).join(' '),query))
  const active=groups.includes(current)?current:groups[0]
  const items=active?book.bySet.get(active.id)??[]:[]
  const info=(v:WorkbookItem)=>note('workbook',v.key)
  const done=(list:WorkbookItem[])=>list.filter(v=>info(v)?.read).length
  const overall=done(book.items)
  const scoped=book.items.filter(v=>stageOf(v.group)===stage)
  const doneHere=done(items)
  const visible=items.filter(v=>{
    const state=info(v)
    return mode==='all'||(mode==='read'?state?.read:mode==='todo'?!state?.read:mode==='star'?state?.star:!!state?.text)
  })
  const next=visible.find(v=>!info(v)?.read)??visible[0]
  const jump=(id:string)=>{
    select({set:id},{replace:true})
    pick(undefined)
  }
  const chooseStage=(value:Stage)=>{
    search('');filter('all')
    jump(book.groups.find(v=>stageOf(v)===value)!.id)
  }
  useEffect(()=>{
    const el=menu.current?.querySelector<HTMLElement>('[aria-current]')
    if(menu.current&&el&&!query){
      const y=el.offsetTop
      if(y<menu.current.scrollTop||y+el.offsetHeight>menu.current.scrollTop+menu.current.clientHeight)
        menu.current.scrollTop=Math.max(0,y-menu.current.clientHeight*.25)
    }
  },[current,query])
  return <>
    <Crumbs items={[[ '教材书架','/books' ],'经典 1000 题']}/>
    <PageHead title={names[t]+' · 经典 1000 题'} eyebrow="张宇　/　2027" sub={'沿用各章原题号，含 4 套测试卷。全册已练 '+overall+' / '+book.items.length+' 题。'}>
      {book.q.tags&&<Link className="btn" to="/books/topics?source=z">按考点练习 <ArrowRight/></Link>}
      <Link className="btn" to={'/book/'+book.q.id+'/1'}><BookOpen/>打开习题册</Link>
    </PageHead>
    <div className="workbook-tools">
      <Segments label="选择篇目" value={stage} options={stages} onChange={chooseStage}/>
      <span className="meta">{stageNames[stage]}已练 {done(scoped)} / {scoped.length}</span>
    </div>
    <div className="workbook-grid">
      <aside className="surface workbook-list">
        <SearchBox placeholder="在本篇查章节" value={query} onChange={s=>{search(s);pick(undefined)}}/>
        {!!groups.length&&<select aria-label="切换习题章节" value={active?.id} onChange={e=>jump(e.target.value)}>
          {groups.map(s=><option key={s.id} value={s.id}>{setTitle(s,t).replace(/^.*? · /,'')}</option>)}
        </select>}
        <nav ref={menu} aria-label="习题册章节">
          {groups.map((s,i)=>{
            const part=partOf(s),list=book.bySet.get(s.id)!
            return <div key={s.id}>
              {(i===0||part!==partOf(groups[i-1]))&&<h3>{part==='c'?t===3?'微积分':'高等数学':part==='l'?'线性代数':part==='p'?'概率论与数理统计':'整卷练习'}</h3>}
              <button onClick={()=>jump(s.id)} aria-current={s===active?'page':undefined}>
                {part&&<small>{s.id.slice(-2)}</small>}<span>{shortTitle(s)}</span><small>{done(list)} / {list.length}</small>
              </button>
            </div>
          })}
        </nav>
      </aside>
      {active?<div className="stack">
        <section className="surface pad workbook-set">
          <div className="between wrap">
            <span className="eyebrow">{setTitle(active,t).split(' · ').slice(0,-1).join('　/　')}</span>
            <span className="meta">本章已练 {doneHere} / {items.length}</span>
          </div>
          <h2>{active.title}</h2>
          <div className="read-bar"><span style={{width:100*doneHere/items.length+'%'}}/></div>
          <Segments label="筛选题号" options={choices} value={mode} onChange={v=>{filter(v);pick(undefined)}}/>
          {visible.length&&next?<><div className="exercise-numbers" aria-label="本章节题号">
            {visible.map(v=>{
              const n=info(v)
              const label='第 '+v.no+' 题'+(n?.read?' · 已练':'')+(n?.star?' · 已收藏':'')+(n?.text?' · 有笔记':'')
              return <Link key={v.key} to={itemUrl(v)} aria-label={label} title={label} className={cx(n?.read&&'done',!!n?.text&&'picked')}>
                {v.no}{n?.star&&<Bookmark className="mark" fill="currentColor"/>}{n?.read&&<Check className="done-tick"/>}
              </Link>
            })}
          </div>
          <div className="actions">
            <Link className="btn primary" to={itemUrl(next)}>{info(next)?.read?'重做':doneHere?'继续':'打开'}第 {next.no} 题 <ArrowRight/></Link>
            <button className="btn" onClick={()=>pick(visible[Math.floor(Math.random()*visible.length)])}><Shuffle/>抽一道</button>
            {random&&visible.includes(random)&&<Link className="text-link accent" to={itemUrl(random)}>抽到第 {random.no} 题 <ArrowUpRight/></Link>}
          </div></>:<Empty title="这一章没有符合条件的题目"><button className="btn" onClick={()=>filter('all')}>全部题号</button></Empty>}
          <div className="workbook-tail">
            <span className="meta">习题册 PDF {active.fromPage} 页起　·　解析册 PDF {active.answerFrom} 页起</span>
            <div className="actions">
              {active.chapters.map(ch=><Link key={ch} to={'/chapter/'+ch} className="text-link accent">{chapterName(ch)} <ArrowUpRight/></Link>)}
              <Link className="text-link" to={workbookUrl(items[0],true)}>阅读本章解析 <ArrowRight/></Link>
            </div>
          </div>
        </section>
        {items.filter(v=>!!info(v)?.text).length>0&&<section className="surface pad workbook-notes">
          <h3>本章笔记</h3>
          {items.map(v=>info(v)?.text&&<Link key={v.key} to={itemUrl(v)}><span>第 {v.no} 题</span><p>{info(v)?.text}</p><ChevronRight/></Link>)}
        </section>}
        <p className="meta">点题号进入单题练习，按需展开对应解析。勾号表示已练，短线表示有笔记。教材练习单独记录，不计入模考分数。</p>
      </div>:<Empty title="本篇没有匹配的章节"><button className="btn" onClick={()=>search('')}>清空搜索</button></Empty>}
    </div>
  </>
}
export default function Workbooks(){
  const {data,t,loading}=useRoom()
  const book=workbook(data.books,t)
  if(loading)return <Loading/>
  return book?<Directory book={book} key={t}/>:<Missing title="本机未加载配套的习题与解析"><Link className="btn" to="/books">返回书架</Link></Missing>
}
export function WorkbookLinks({chapter,topic}:{chapter:string,topic?:Topic}){
  const {data}=useRoom()
  const {book,byTag,byChapter}=practice(data)
  const mapped=(topic?byTag.get(topic.id):byChapter.get(chapter))??[]
  const groups=book?setsFor(book,chapter,topic):[]
  if(!groups.length&&!mapped.length)return null
  const base=topic?topicPractice(topic.id):chapterPractice(chapter)
  return <section className="surface side-links workbook-links">
    <h3><ListOrdered/>教材练习</h3>
    {!!mapped.length&&<Link to={base}><span>{topic?'同考点练习':'本章考点练习'}</span><span>{mapped.length} 题 <ChevronRight/></span></Link>}
    {!!groups.length&&<p>张宇 1000 题 · 原书章节</p>}
    {groups.map(g=><Link key={g.id} to={setLink(g)}><span>{stageNames[stageOf(g)]} · {shortTitle(g)}</span><span>{g.items.length} 题 <ChevronRight/></span></Link>)}

  </section>
}
export function useWorkbookPage(id:string,page:number){
  const {t,data}=useRoom()
  const [params]=useSearchParams()
  const index=id==='z'+t+'q'||id==='z'+t+'a'?workbook(data.books,t):undefined
  return index&&workbookLocation(index,id,page,params.get('set')??'',Number(params.get('q')))
}
export function WorkbookBar({loc,edit}:{loc:WorkbookLocation,edit:()=>void}){
  const {note,save}=useRoom()
  const {here,active,group,answer,previous,next}=loc
  const done=!!active&&!!note('workbook',active.key)?.read
  const row=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const current=row.current?.querySelector<HTMLElement>('[aria-current]')
    if(row.current&&current)row.current.scrollLeft=Math.max(0,current.offsetLeft-row.current.clientWidth*.4)
  },[active])
  return <div className="drill-bar workbook-bar">
    <Link className="text-link" to={group?setLink(group):'/workbooks'}><ListOrdered/>题号表</Link>
    {here.length>0?<div ref={row} className="drill-local row">
      <span>{answer?'本页解答':'本页题目'}</span>
      {here.map(v=><Link key={v.key} replace aria-current={active===v?'location':undefined} to={workbookUrl(v,answer)}>{v.no}</Link>)}
    </div>:<span className="meta">{group?shortTitle(group):'从题号表选择章节和题目'}</span>}
    {active?<div className="row active-exercise">
      <Link className="text-link accent" title={itemName(active)+' · 单题练习'} to={itemUrl(active)}>单题 {active.no}</Link>
      <Link className="text-link accent" replace to={workbookUrl(active,!answer)}>{answer?'回题目':'看解答'}{answer?<ArrowLeft/>:<ArrowRight/>}</Link>
      <button className={cx('text-link',done&&'accent')} aria-pressed={done} onClick={()=>void save('workbook',active.key,{read:!done}).catch(()=>{})}><Check/>{done?'已练':'标为已练'}</button>
      <Star kind="workbook" id={active.key}/>
      <button className="icon" aria-label="本题笔记" title="本题笔记" onClick={edit}><NotebookPen/></button>
      <div className="row drill-step">
        {previous&&<Link className="text-link" aria-label="上一题" title="上一题" replace to={workbookUrl(previous)}><ChevronLeft/></Link>}
        {next&&<Link className="text-link" aria-label="下一题" title="下一题" replace to={workbookUrl(next)}><ChevronRight/></Link>}
      </div>
    </div>:here.length?<span className="meta">点题号切换原题与解答</span>:null}
  </div>
}
