import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,ChevronLeft,ChevronRight,FileSearch,LibraryBig,List,Maximize,Minimize,Minus,Moon,NotebookPen,Plus,Scan,Sun,Tags,ArrowLeftRight,X,CornerDownRight} from 'lucide-react'
import {PageSource} from '../ui/PageSource'
import {website} from '../core/edition'
import {useRoom} from '../ui/Room'
import {SourceLibrary} from '../ui/OriginalPages'
import {useFocusMode} from '../ui/Layout'
import {cx,Empty,Img,Loading,Memo,Missing,PageHead,SearchBox,Segments,Star,SubjectArt} from '../ui/Kit'
import {names,type Track,type Book,type TextRow} from '../core/model'
import {workbookLocation,workbookUrl,itemName} from '../core/workbook'
import {WorkbookBar,useWorkbookPage} from './Workbooks'
import {bookAnchors,pdfPage,bookToc,ocrRows,pageUrl,pageKey,pageNumber,pageTitle,readerDescription,shortBook,sectionPair} from '../core/books'
import {match} from '../core/library'
import {getIndex} from '../core/drill'
import {practice} from '../core/practice'
import {useDrillPage,DrillBar,PositionMark} from './Drill'

const shelfTabs=[['all','全部'],['c','高数'],['l','线代'],['p','概率统计'],['mixed','习题与解析']] as const
type Tab=typeof shelfTabs[number][0]

function Cover({b}:{b:Book}){
  const data=b.shelf
  const isSet=data?.subject==='mixed'
  return <>
    <span className="cover-edition">{b.edition}{b.id==='drill'?' · 数学二':isSet?' · '+names[Number(data.scope) as Track]:''}</span>
    <b>{data?.cover[0]??(b.id==='drill'?'基础过关':b.id==='select'?'基础篇':'高等数学')}</b>
    <strong>{data?.cover[1]??(b.id==='drill'?'660 题':b.id==='select'?'严选题':'基础篇')}</strong>
    <SubjectArt s={data?data.subject==='mixed'?b.kind==='习题'?'l':'p':data.subject:b.id==='drill'?'l':b.id==='select'?'p':'c'}/>
    <span>{data?.author??(b.id==='drill'?'高数篇':'武忠祥')}</span>
  </>
}

export function Books(){
  const {data,t,loading,reload,p,openSearch,note,selectShelf}=useRoom()
  const books=data.books.filter(b=>t===2||b.id!=='drill')
  const {book:wb,guide,cards}=practice(data)
  const [tab,filter]=useState<Tab>('all')
  const [author,teacher]=useState('')
  const [query,search]=useState('')
  const teacherOf=(b:Book)=>b.shelf?.author??(b.id==='drill'?'李永乐等':'武忠祥')
  const tabs=shelfTabs.filter(([s])=>s!=='p'||t!==2)
  const authors=[...new Set(books.map(teacherOf).filter(Boolean))]
  const visible=books.filter(b=>(tab==='all'||(tab==='mixed'?b.kind.includes('习题')||b.kind==='解析':(/^j[12]/.test(b.id)?b.id[2]:b.shelf?.subject??'c')===tab||b.id.startsWith('j3')))&&
    (!author||author===teacherOf(b))&&match([b.title,b.edition,b.kind,shortBook(b),teacherOf(b),teacherOf(b)==='李永乐等'?'李永乐 王式安 武忠祥 宋浩 薛威 刘喜波 姜晓千':'',...b.toc.map(v=>v[1])].join(' '),query))
  const sorted=[...visible].sort((a,b)=>Number(!!p.bookPages[b.id])-Number(!!p.bookPages[a.id]))
  const total=data.catalog.reduce((n,b)=>n+b.count,0)
  return <>
    <PageHead title="教材书架" sub={books.length?names[t]+' · '+books.length+' 本适用　/　本机共 '+data.catalog.length+' 本，'+total.toLocaleString('en-US')+' 页':'本机教材使用独立的资料目录。'}>
      <button className="btn" onClick={()=>openSearch()}><FileSearch/>跨书搜索</button>
      {website?<button className="btn" onClick={()=>selectShelf()}><X/>卸下书架</button>:<Link to="/settings" className="btn">离线管理<ArrowRight/></Link>}
    </PageHead>
    {website&&<p className="meta attached-books">从设备读取，仅本标签页可用。刷新或卸下后需重新选择文件。阅读进度和笔记仍保留在浏览器中。</p>}
    {books.length>0&&<details className="surface pad source-switch">
      <summary>按考点看原书</summary><SourceLibrary key={t}/>
    </details>}
    {loading?<Loading/>:books.length?<>{cards.length>0&&<section className="surface pad tag-gateway">
      <div><h2>按考点练教材题</h2><p>本卷可按知识点筛选 {cards.length.toLocaleString('en-US')} 道习题，做完可接着看同考点的真题。</p></div>
      <Link className="btn primary" to="/books/topics"><Tags/>选择考点 <ArrowRight/></Link>
    </section>}
    <div className="shelf-starters">
    {guide&&<section className="surface shelf-work drill-work">
      <div><span className="eyebrow">李永乐等　/　{guide.items[0].q.edition} {names[t]}</span>
        <h2>基础过关 660 题</h2>
        <p>已练 {guide.items.filter(v=>note('drill',v.id)?.read).length} / {guide.items.length} 题。{t===3?'含 6 份分科自测。':'题号在分册间连续。'}</p>
      </div>
      <div className="actions">
        <Link className="btn" to="/drill?view=single">单题练习 <ArrowRight/></Link>
        <Link className="btn" to="/drill?view=page">按题号查 <ArrowUpRight/></Link>
      </div>
    </section>}
    {wb&&<section className="surface shelf-work">
      <div><span className="eyebrow">张宇　/　2027 {names[t]}</span>
        <h2>经典 1000 题</h2>
        <p>先做原题，再对照同号解析。已练 {wb.items.filter(v=>note('workbook',v.key)?.read).length} / {wb.items.length} 题，含 4 套测试卷。</p>
      </div>
      <div className="actions">
        <Link className="btn" to="/workbooks">基础篇 <ArrowRight/></Link>
        <Link className="btn" to="/workbooks?stage=s">强化篇</Link>
        <Link className="btn" to="/workbooks?stage=t">测试卷</Link>
      </div>
    </section>}
    </div>
    <div className="shelf-tools">
      <Segments options={tabs} onChange={filter} value={tab} label="按科目筛选教材"/>
      <div className="row">
        <select value={author} aria-label="筛选主讲老师" onChange={e=>teacher(e.target.value)}><option value="">全部老师</option>{authors.map(v=><option key={v}>{v}</option>)}</select>
        <SearchBox value={query} onChange={search} placeholder="在书名、目录中搜索"/>
      </div>
    </div>
    {sorted.length?<div className="shelf-grid">{sorted.map(b=>{
      const n=p.bookPages[b.id]??(b.shelf?.subject==='mixed'?b.toc[0]?.[2]:1)??1
      const description=readerDescription[b.id]??(b.kind==='解析'?'按篇章和题号对照解法，支持跨页阅读、返回原题。':'基础篇与强化篇分科编排，综合篇含四套测试卷。')
      return <article key={b.id} className="surface shelf-book">
        <Link className={cx('book-cover',b.id,b.id.startsWith('j')?'series-cover':b.shelf?.subject==='mixed'&&(b.kind==='习题'?'work-q':'work-a'))} to={pageUrl(b.id,n)} aria-label={'阅读'+shortBook(b)}>
          <Cover b={b}/>
        </Link>
        <div className="shelf-copy">
          <div className="meta">{b.kind}　·　{b.count} 页</div>
          <h2><Link to={pageUrl(b.id,n)}>{b.title}</Link></h2>
          <p>{description}</p>
          <div className="actions">
            <Link to={pageUrl(b.id,n)} className="btn primary small"><BookOpen/>{p.bookPages[b.id]?'继续第 '+n+' 页':'打开书本'}</Link>
            {(b.guide||b.id.startsWith('j'))&&guide&&<Link className="text-link accent" to={'/drill?view=single&part='+(/^j[12]/.test(b.id)?b.id[2]:'c')}>本册题号 <ArrowUpRight/></Link>}
            {b.id.startsWith('z')&&b.shelf?.subject==='mixed'&&wb&&<Link className="text-link accent" to="/workbooks">题号表 <ArrowUpRight/></Link>}
            <Link to={pageUrl(b.id,b.toc[0]?.[2]??1)} className="text-link">目录 <ArrowUpRight/></Link>
          </div>
        </div>
      </article>
    })}</div>:<Empty title="没有符合条件的教材"><button className="btn" onClick={()=>{filter('all');teacher('');search('')}}>重置筛选</button></Empty>}</>:<div className="surface"><Empty title="尚未加载本机教材" icon={<LibraryBig/>}>
      <p>请检查本机资料服务，或按资料说明生成书页。讲义和原创题仍可独立使用。</p>
      <div className="actions"><button className="btn" onClick={reload}>重新加载</button><Link to="/sources" className="btn">资料说明</Link></div>
    </Empty></div>}
    <aside className="book-explain">
      <h3>查阅书页</h3><p>阅读器以 PDF 页序为准，已核对的正文页另标印刷页码。左右方向键翻页，按 Esc 退出专注。页签和笔记按卷种单独保存。</p>
      <p>切换卷种可查看其他分册。教材保留原书目录和参考答案，可能包含旧题及超纲内容。保留年份只对站内题库生效，整卷自测前请避开相关例题。</p>
    </aside>
  </>
}
const panels=[['toc','目录'],['topics','考点'],['text','查正文'],['stars','书签']] as const
type Panel=typeof panels[number][0]
type Zoom='width'|'page'|'manual'
function BookIndex({b,n,jump,close}:{b:Book,n:number,jump:(n:number)=>void,close:()=>void}){
  const {note,data}=useRoom()
  const [panel,tab]=useState<Panel>('toc')
  const [query,set]=useState('')
  const [rows,fill]=useState<TextRow[]>()
  const [bad,fail]=useState(false)
  const ref=useRef<HTMLDivElement>(null)
  const toc=useMemo(()=>bookToc(b),[b])
  useEffect(()=>{
    let ignore=false
    if(panel==='text')void ocrRows().then(rows=>{if(!ignore)fill(rows.filter(r=>r[0]===b.id))}).catch(()=>{if(!ignore)fail(true)})
    return ()=>{ignore=true}
  },[b.id,panel])
  useEffect(()=>{
    const target=ref.current?.querySelector<HTMLElement>('[aria-current]')
    if((panel==='toc'||panel==='topics')&&target&&ref.current&&!query)ref.current.scrollTop=target.offsetTop-ref.current.clientHeight*.32
  },[n,panel,query,b.id])
  const anchors=useMemo(()=>bookAnchors(b,data.topics),[b,data.topics])
  const numbers=/^(?:(?:正文|第|p\.?|页)\s*)?(\d{1,4})\s*页?$/i.exec(query.trim())
  const jumpTo=numbers?pdfPage(b,Number(numbers[1])):undefined
  const links=anchors.filter(({topic})=>match(topic.title+' '+topic.aliases,query))
  const outline=toc.filter(([,title])=>match(title,query))
  const found=rows?.filter(([,num,s])=>query.trim()&&match(s+' '+pageTitle(b,num),query))??[]
  const saved=Array.from({length:b.count},(_,i)=>i+1).filter(i=>{
    const a=note('page',pageKey(b.id,i))
    return !!a?.star||a?.text
  })
  return <div className="book-index-inner">
    <div className="between"><Segments label="教材侧栏" value={panel} options={anchors.length?panels:panels.filter(([id])=>id!=='topics')} onChange={s=>{tab(s);set('')}}/><button className="icon" onClick={close} aria-label="关闭教材目录"><X/></button></div>
    {panel!=='stars'&&<SearchBox value={query} onChange={set} placeholder={panel==='text'?'输入中文关键词查本书':panel==='topics'?'考点名称或别名':'章节名称或正文页码'}/>}
    {panel==='topics'&&<p className="meta">{names[data.track]} · {links.length} 个考点。选标题看原页，选精讲回课堂。</p>}
    {panel==='text'&&<p className="meta">正文识别仅用于定位，公式请看原图。{query.trim()&&'共 '+found.length+' 页'}</p>}
    <div className="book-list" ref={ref}>
      {panel==='topics'?links.length?links.map(({topic,n:page})=><div className="index-topic" key={topic.id}>
        <button className="book-ref" aria-current={n===page?'page':undefined} onClick={()=>jump(page)}><span>{topic.title}<small>{topic.id==='system-from-solutions'&&'相关例题 · '}{pageNumber(b,page)}</small></span></button>
        <Link className="text-link" aria-label={'精讲 · '+topic.title} to={'/topic/'+topic.id}>精讲<ArrowUpRight/></Link>
      </div>):<Empty title="没有匹配的考点">可切换到查正文，搜索本书全部章节。</Empty>:
      panel==='toc'&&numbers?(jumpTo?<button className="book-ref l1" onClick={()=>jump(jumpTo)}><span>{pageNumber(b,jumpTo)}<small>{pageTitle(b,jumpTo)}</small></span><ArrowRight/></button>:<Empty title="没有对应的正文页">本书可能略过扉页或空白页。也可在顶栏输入 PDF 页码。</Empty>):
      panel==='toc'?(outline.length?outline.map(([level,title,num],i)=><button className={'book-ref l'+level} key={i} aria-current={num<=n&&(outline[i+1]?.[2]??Infinity)>n?'page':undefined} onClick={()=>jump(num)}><span>{title}</span><small>{num}</small></button>):<Empty title="没有匹配的书签"/>):panel==='stars'?saved.length?saved.map(num=><button className="book-ref" key={num} onClick={()=>jump(num)} aria-current={num===n?'page':undefined}><span>{pageTitle(b,num)}<small>{note('page',pageKey(b.id,num))?.text?.slice(0,56)}</small></span><small>{num}</small></button>):<Empty title="还没有书签">收藏原页或记录笔记后，可从这里返回。</Empty>:
      bad?<Empty title="未能取得正文索引">请检查本机服务或已下载的离线资料。</Empty>:!rows?<Loading/>:!query.trim()?<Empty title="搜索教材原文">试试“中值定理”或“交换积分次序”</Empty>:!found.length?<Empty title="没有结果">请换一个更短的中文关键词。</Empty>:
        found.map(([,num])=><button className="book-ref" key={num} aria-current={num===n?'page':undefined} onClick={()=>jump(num)}><span>{pageTitle(b,num)}</span><small>{num}</small></button>)}
    </div>
  </div>
}
const isSmall=()=>window.innerWidth<=1050
function Reader({b,n}:{b:Book,n:number}){
  const nav=useNavigate()
  const {profile,theme,data,message,loaded}=useRoom()
  const key=pageKey(b.id,n)
  const loc=useDrillPage(b.id,n)
  const work=useWorkbookPage(b.id,n)
  const marker=work?.mark??loc?.mark
  const [onItem,itemMode]=useState(false)
  const item=onItem&&(loc?.active||work?.active)
  const ref=b.id==='wu27'&&data.track===2?getIndex(data.books)?.selected.find(v=>v.ref===n):undefined
  const [open,toggle]=useState(!isSmall()),[writing,write]=useState(false)
  const [zoom,scale]=useState(100),[mode,setMode]=useState<Zoom>('width')
  const [night,invert]=useState(theme==='dark')
  const [focus,setFocus]=useFocusMode()
  const canvas=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const pair=sectionPair(b,n)
  const title=bookToc(b).findLast(r=>r[2]<=n)?.[1]??'卷首'
  const related=data.topics.filter(t=>b.id==='wu27'?t.page===n:b.shelf?.topics?.[t.id]===n)
  const jump=(v:number)=>{
    if(!Number.isInteger(v)||v<1||v>b.count){message('页码范围是 1 至 '+b.count,true);if(input.current)input.current.value=String(n);return}
    if(isSmall())toggle(false)
    if(work?.active){
      const next=workbookLocation(work.index,b.id,v,work.active.group.id,work.active.no)
      if(next?.active){nav(workbookUrl(next.active,next.answer,v),{replace:true});return}
    }
    const current=loc?.active
    const carry=loc?.answer&&current&&v>=current.answer.page&&v<=current.answerEnd
    nav(pageUrl(b.id,v)+(carry?'?q='+current.no+(loc.picked?'&list=picked':''):''),{replace:true})
  }
  const submit=(e:FormEvent)=>{e.preventDefault();jump(Number(input.current?.value));input.current?.blur()}
  const change=(d:number)=>{
    scale(Math.max(50,Math.min(300,(mode==='manual'?zoom:100)+d)));setMode('manual')
  }
  useEffect(()=>{
    if(!marker)canvas.current?.scrollTo(0,0)
    if(input.current)input.current.value=String(n)
    if(loaded)void profile(p=>{p.bookPages[b.id]=n})
  },[n,b.id,profile,loaded])
  useEffect(()=>{
    const keyDown=(e:KeyboardEvent)=>{
      if(document.querySelector('dialog[open]')||(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
      if(e.key==='ArrowLeft'&&n>1){e.preventDefault();jump(n-1)}
      if(e.key==='ArrowRight'&&n<b.count){e.preventDefault();jump(n+1)}
      if(e.key==='Escape'&&isSmall()){toggle(false);write(false)}
    }
    document.addEventListener('keydown',keyDown)
    return ()=>document.removeEventListener('keydown',keyDown)
  })
  return <div className={cx('book-reader',focus&&'focused')}>
    <div className="book-controls">
      <div className="row book-tools">
        <Link to="/books" className="text-link" aria-label="返回书架"><ArrowLeft/><span>书架</span></Link>
        <span className="book-divider"/>
        <button className="icon" aria-pressed={open} onClick={()=>{toggle(!open);if(isSmall())write(false)}} title="目录与检索" aria-label="目录与检索"><List/></button>
        <strong>{shortBook(b)}</strong>
      </div>
      <form className="row page-jump" onSubmit={submit}>
        <button className="icon" type="button" disabled={n===1} aria-label="上一页" onClick={()=>jump(n-1)}><ChevronLeft/></button>
        <label>PDF <input ref={input} defaultValue={n} type="number" min={1} max={b.count} aria-label="PDF 页码" onFocus={e=>e.target.select()} onBlur={e=>{e.currentTarget.value=String(n)}}/></label>
        <span>/ {b.count}</span>
        <button className="icon" type="button" disabled={n===b.count} aria-label="下一页" onClick={()=>jump(n+1)}><ChevronRight/></button>
      </form>
      <div className="row book-tools book-zoom">
        <button className="icon" onClick={()=>change(-15)} disabled={mode==='manual'&&zoom<=50} aria-label="缩小" title="缩小"><Minus/></button>
        <button className="text-link" onClick={()=>setMode(mode==='width'?'page':'width')} title="切换适宽与整页">{mode==='width'?'适宽':mode==='page'?'整页':zoom+'%'}</button>
        <button className="icon" onClick={()=>change(15)} disabled={mode==='manual'&&zoom>=300} aria-label="放大" title="放大"><Plus/></button>
        <button className="icon" onClick={()=>setMode('width')} aria-pressed={mode==='width'} title="适合宽度" aria-label="适合宽度"><ArrowLeftRight/></button>
        <button className="icon" onClick={()=>setMode('page')} aria-pressed={mode==='page'} title="整页显示" aria-label="整页显示"><Scan/></button>
      </div>
      <div className="row book-tools book-marks">
        <button className="icon" onClick={()=>invert(!night)} aria-label={night?'显示原页':'夜间阅读'} title={night?'显示原页':'夜间阅读'}>{night?<Sun/>:<Moon/>}</button>
        <Star kind="page" id={key}/>
        <button className="icon" onClick={()=>{itemMode(false);write(!writing||!!item);if(isSmall())toggle(false)}} aria-label="页边笔记" title="页边笔记" aria-pressed={writing&&!item}><NotebookPen/></button>
        <button className="icon" onClick={()=>{if(!focus){toggle(false);write(false)}setFocus()}} aria-label={focus?'退出专注':'专注阅读'} title={focus?'退出专注':'专注阅读'}>{focus?<Minimize/>:<Maximize/>}</button>
      </div>
    </div>
    {loc&&<DrillBar loc={loc} edit={()=>{itemMode(true);write(!writing||!item);if(isSmall())toggle(false)}}/>}
    {work&&<WorkbookBar loc={work} edit={()=>{itemMode(true);write(!writing||!item);if(isSmall())toggle(false)}}/>}
    <div className="book-body">
      {(open||writing)&&<button className="book-mask" onClick={()=>{toggle(false);write(false)}} aria-label="关闭书侧栏"/>}
      <nav aria-label="教材目录" className={cx('book-index',!open&&'closed')}><BookIndex key={b.id+data.track} b={b} n={n} jump={jump} close={()=>toggle(false)}/></nav>
      <div className={cx('page-canvas',night&&'night',mode)} ref={canvas} tabIndex={0} aria-label="教材扫描页">
        <div className="page-inner" style={mode==='manual'?{width:zoom+'%'}:undefined}>
          <PageSource key={key} book={b.id} n={n}>{src=><Img src={src} alt={b.title+' PDF 第 '+n+' 页'} eager/>}</PageSource>
          {marker&&<PositionMark key={'marker-'+key} point={marker} canvas={canvas}/>}
        </div>
      </div>
      {writing&&<aside className="page-notes">
        <div className="between"><span className="meta">{item?'key' in item?itemName(item):names[item.track]+' 660 · 第 '+item.no+' 题':pageNumber(b,n)}</span><button className="icon" aria-label="关闭笔记" onClick={()=>write(false)}><X/></button></div>
        {item?'key' in item?<Memo id={item.key} kind="workbook"/>:<Memo id={item.id} kind="drill"/>:<Memo key={key} id={key} kind="page"/>}
        {related.map(v=><Link className="text-link" to={'/topic/'+v.id} key={v.id}><CornerDownRight/>{v.title}</Link>)}
      </aside>}
    </div>
    <div className="book-bottom">
      <span className="book-section" title={title}>{title}</span><span className="book-number">{pageNumber(b,n)}</span>
      <span className="push"/>
      {related[0]&&<Link className="text-link accent" to={'/topic/'+related[0].id}>{related[0].title}<ArrowUpRight/></Link>}
      {ref&&<Link className="text-link accent" to={'/drill?show=picked&chapter='+ref.chapter}>打开推荐题 <ArrowRight/></Link>}
      {loc&&!loc.active&&!pair&&(b.id!=='drill'||data.track===2)&&<Link className="text-link accent" to="/drill">按题号查 <ArrowRight/></Link>}
      {pair&&!loc?.active&&<button className="text-link accent" onClick={()=>jump(pair.n)}>{pair.label} <ArrowRight/></button>}
      <button className="text-link" disabled={n<=1} onClick={()=>jump(n-1)}><ChevronLeft/>上一页</button>
      <button className="text-link" disabled={n>=b.count} onClick={()=>jump(n+1)}>下一页<ChevronRight/></button>
    </div>
  </div>
}
export function BookReader(){
  const {id='',page}=useParams()
  const {data,loading}=useRoom()
  const b=data.books.find(v=>v.id===id)
  if(loading)return <Loading/>
  if(!b)return <Missing title="未加载这本教材"><Link className="text-link" to="/books">查看书架</Link></Missing>
  const n=Number(page)
  if(!Number.isInteger(n)||n<1||n>b.count)return <Missing title="这个页码不在书内"><Link className="text-link" to={pageUrl(id,1)}>打开第 1 页</Link></Missing>
  return <Reader key={/^z[123]|^j3/.test(id)?id.slice(0,2):id} b={b} n={n}/>
}
