import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {Link} from 'react-router-dom'
import {BookOpen,ChevronLeft,ChevronRight,FileText,LibraryBig,Minus,Plus,RefreshCw} from 'lucide-react'
import {mainBooks,primaryOf,primaryPrint,primaryFile,hasPrimary,pageQuery,resolvePage,primaryKeywords,type PrimaryReading} from '../core/primary'
import {website} from '../core/edition'
import {localReader} from '../core/reader'
import {pageImage,pageUrl} from '../core/books'
import {match} from '../core/library'
import {names} from '../core/model'
import {Dialog,SearchBox} from './Kit'
import {Pager} from './Filters'
import {useRoom} from './Room'
import {ShelfPicker} from './ShelfPicker'
import '../styles/original-pages.css'

async function obtain(row:PrimaryReading,n:number,local:boolean,signal:AbortSignal){
  if(local&&!website)return pageImage(row.book,n)
  const reader=localReader()
  if(local&&reader)return reader.page(row.book,n)
  const file=primaryFile(row.book,n)
  if(!file)throw Error('这张原页需要连接随身书架。')
  // The site authorizes every open. Never save books in the app shell, URL
  // parameters, backups or browser storage. An HTML login response is not a page.
  const response=await fetch(new URL(file.path,document.baseURI),{
    cache:'no-store',credentials:'same-origin',redirect:'error',integrity:file.integrity,signal
  })
  const type=response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  // Some static hosts serve WebP as generic binary. Keep the manifest's
  // SHA-256 check on fetch and validate the container before labelling it.
  if(response.status!==200||(type!=='image/webp'&&type!=='application/octet-stream'))throw Error('没有读到原页，请检查网络和登录状态。')
  const blob=await response.blob()
  if(blob.size!==file.size||blob.size<12)throw Error('书页不完整，请重试。')
  const header=new DataView(await blob.slice(0,12).arrayBuffer())
  if(header.getUint32(0)!==0x52494646||header.getUint32(4,true)!==blob.size-8||header.getUint32(8)!==0x57454250)
    throw Error('不是已核对的 WebP 书页。')
  return type==='image/webp'?blob:blob.slice(0,blob.size,'image/webp')
}
function OriginalSheet({row,n,local,close,zoomed,onZoom}:{
  row:PrimaryReading,n:number,local:boolean,close:()=>void,zoomed:boolean,onZoom:(e:MouseEvent<HTMLButtonElement>)=>void
}){
  const [retry,bump]=useState(0),[src,setSrc]=useState(''),[error,warn]=useState('')
  const [forceSite,setForceSite]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    let objectUrl:string|undefined
    warn('');setSrc('')
    obtain(row,n,local&&!forceSite,controller.signal).then(result=>{
      if(controller.signal.aborted)return
      if(typeof result==='string')setSrc(result)
      else{objectUrl=URL.createObjectURL(result);setSrc(objectUrl)}
    }).catch(e=>{
      if(!controller.signal.aborted)warn(e instanceof TypeError?'读不到原页，请检查网络、站点登录状态或重新连接书架。':'请确认教材版本正确，网络或书架可用。')
    })
    return ()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)}
  },[row,n,local,retry,forceSite])
  if(error)return <div className="sheet-problem" role="alert">
    <strong>PDF 第 {n} 页暂时无法打开</strong>
    <p>{error} 关闭这里仍能继续读讲义。</p>
    <div className="actions">
      <button className="btn" onClick={()=>bump(v=>v+1)}><RefreshCw/>重试原页</button>
      {local&&hasPrimary&&!forceSite&&<button className="btn" onClick={()=>setForceSite(true)}>从站点读取</button>}
      {website?<ShelfPicker inline after={()=>{setForceSite(false);bump(v=>v+1)}}/>:<Link className="text-link" to="/books" onClick={close}>教材书架</Link>}
    </div>
  </div>
  const caption=mainBooks[row.book].author+' · '+row.section+' · PDF 第 '+n+' 页'
  const action=zoomed?'点按图片恢复页宽':'点按图片放大此处'
  return src?<button type="button" className="sheet-scan" aria-label={caption+'，'+action}
    aria-pressed={zoomed} title={action} onClick={onZoom}>
    <img src={src} decoding="async" alt={caption} draggable={false} onError={()=>warn('图片未能完整显示。')}/>
  </button>:
    <span className="sheet-loading meta" role="status">正在读取 PDF 第 {n} 页…</span>
}

function OriginalDialog({row,local,close,initialPage}:{row:PrimaryReading,local:boolean,close:()=>void,initialPage?:number}){
  const {pages,book,section,note}=row,b=mainBooks[book]
  const [at,select]=useState(()=>Math.max(0,pages.indexOf(initialPage??0))),[zoom,change]=useState(100)
  const scroll=useRef<HTMLDivElement>(null)
  const n=pages[at]
  // Preserve the point under a tap. Buttons and keyboard zoom around the
  // visible centre. Measure the rendered page again after scrollbars change.
  const anchor=useRef<{x:number,y:number,u:number,v:number}|null>(null)
  function resize(next:number,event?:MouseEvent<HTMLButtonElement>){
    if(next===zoom)return
    const view=scroll.current,image=view?.querySelector('img')
    if(view&&image){
      const r=view.getBoundingClientRect(),img=image.getBoundingClientRect()
      const x=event?.detail?event.clientX:r.left+view.clientWidth/2
      const y=event?.detail?event.clientY:r.top+Math.min(view.clientHeight,img.bottom-r.top)/2
      if(img.width&&img.height)anchor.current={x,y,u:(x-img.left)/img.width,v:(y-img.top)/img.height}
    }
    change(next)
  }
  useLayoutEffect(()=>{
    const pos=anchor.current,view=scroll.current,img=view?.querySelector('img')?.getBoundingClientRect()
    anchor.current=null
    if(pos&&view&&img)view.scrollBy({left:img.left+pos.u*img.width-pos.x,top:img.top+pos.v*img.height-pos.y,behavior:'instant'})
  },[zoom])
  const go=(i:number)=>{
    if(i>=0&&i<pages.length&&i!==at){select(i);scroll.current?.scrollTo(0,0)}
  }
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||zoom>100)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(at+(e.key==='ArrowRight'?1:-1))}
    }
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  })
  return <Dialog title={b.author+' · '+b.title} close={close} cls="sheet-dialog" wide>
    <div className="sheet-caption"><strong>{section}</strong> <span>{note}</span></div>
    <div className="sheet-controls">
      <div className="row">
        {pages.length>1&&<button className="icon" disabled={!at} aria-label="上一张原页" onClick={()=>go(at-1)}><ChevronLeft/></button>}
        <span aria-live="polite">正文 {primaryPrint(book,n)} 页 · PDF {n}{pages.length>1&&<small>{at+1} / {pages.length}</small>}</span>
        {pages.length>1&&<button className="icon" disabled={at===pages.length-1} aria-label="下一张原页" onClick={()=>go(at+1)}><ChevronRight/></button>}
      </div>
      <div className="row">
        <button className="icon" aria-label="缩小原页" disabled={zoom<=100} onClick={()=>resize(zoom-25)}><Minus/></button>
        <button className="sheet-zoom" title="恢复页宽" aria-label="恢复页宽" onClick={()=>resize(100)}>{zoom}%</button>
        <button className="icon" aria-label="放大原页" disabled={zoom>=300} onClick={()=>resize(zoom+25)}><Plus/></button>
      </div>
    </div>
    <div className="sheet-scroll" tabIndex={0} ref={scroll} aria-label="原书页，可滚动查看" role="region">
      <div style={{width:zoom+'%'}}>
        <OriginalSheet key={book+':'+n} row={row} n={n} local={local} close={close} zoomed={zoom>100}
          onZoom={e=>resize(zoom>100?100:200,e)}/>
      </div>
    </div>
    <div className="sheet-foot">
      {pages.length>1?<div className="sheet-pages" aria-label="本节所选 PDF 页">
        {pages.map((page,i)=><button key={page} aria-current={i===at?'page':undefined} onClick={()=>go(i)}>PDF {page}</button>)}
      </div>:<span>2027 年版 · {row.kind}</span>}
      {local&&<Link to={pageUrl(book,n)} className="text-link"><LibraryBig/>进入整本书</Link>}
      <button className="btn small primary" onClick={close}>返回阅读</button>
    </div>
  </Dialog>
}

export function OriginalEntry({id,initial=false,onClose,compact=false,initialPage}:{
  id:string,initial?:boolean,onClose?:()=>void,compact?:boolean,initialPage?:number
}){
  const {data}=useRoom()
  const row=primaryOf(id)
  const [open,toggle]=useState(initial)
  if(!row)return null
  const b=mainBooks[row.book]
  const local=data.books.some(v=>v.id===row.book)
  const available=local||!!primaryFile(row.book,row.pages[0])
  const first=initialPage&&row.pages.includes(initialPage)?initialPage:row.pages[0]
  const source=b.author+' · 正文 '+primaryPrint(row.book,first)+' 页'
  const label=row.kind==='主讲原页'?'看原书':row.kind==='先修原页'?'看先修原页':'看相关原页'
  if(!available)return <Link className="original-entry paper-only" to={'/textbooks?topic='+id} title="本版提供纸书页码，可从随身书架打开原书">
    <FileText/>{source}<span>{row.kind==='主讲原页'?'纸书对照':row.kind==='相关原页'?'相关页码':'先修页码'}</span>
  </Link>
  return <>
    <span className="original-options">
      {!compact&&<Link className="original-cite" to={'/textbooks?topic='+id} title="查看纸书页码与题号">{source}</Link>}
      <button type="button" className="original-entry" title={b.author+' · '+b.title+'（2027 年版） · '+row.section}
      onClick={()=>toggle(true)} aria-haspopup="dialog">
        <BookOpen/><span>{label}</span>
      </button>
    </span>
    {open&&<OriginalDialog row={row} local={local} initialPage={first} close={()=>{toggle(false);onClose?.()}}/>}
  </>
}

export function SourceLibrary(){
  const {data,t}=useRoom()
  const [filter,set]=useState(''),[query,search]=useState(''),[page,move]=useState(1)
  if(!hasPrimary&&!data.books.length)return null
  const all=data.topics.map(topic=>({topic,ref:primaryOf(topic.id)!}))
  const books=[...new Set(all.map(x=>x.ref.book))]
  const chosen=books.some(b=>b===filter)?filter:''
  const q=pageQuery(query)
  const rows=all.flatMap(({topic,ref})=>{
    if(chosen&&chosen!==ref.book)return []
    const n=resolvePage(ref,q)
    return n&&match([topic.title,topic.aliases,primaryKeywords(ref)].join(' '),q.text)?[{topic,ref,n}]:[]
  })
  const size=8,at=Math.max(1,Math.min(Math.ceil(rows.length/size),page))
  return <section className="surface pad source-library">
    <div className="between wrap"><h2>按考点读原书</h2><span className="meta">{names[t]} · {all.length} 节</span></div>
    <p className="sub">{hasPrimary?'这里的选页可以直接打开，按需联网读取。整本书、全文检索与配套习题可用下方书架。':'可在讲义和整本教材之间对照阅读。'} 标为先修或相关的页只提供部分思路。</p>
    <div className="source-filters">
      <SearchBox value={query} onChange={v=>{search(v);move(1)}} placeholder="考点、作者、正文页或 PDF 页"/>
      <select aria-label="筛选主教材" value={chosen} onChange={e=>{set(e.target.value);move(1)}}>
        <option value="">全部教材</option>
        {books.map(k=><option value={k} key={k}>{mainBooks[k].author} · {mainBooks[k].title}</option>)}
      </select>
    </div>
    {rows.slice((at-1)*size,at*size).map(({topic,ref,n})=><div className="source-row" key={topic.id}>
      <div><Link to={'/topic/'+topic.id}>{topic.title}</Link><small>{mainBooks[ref.book].author} · {ref.section} · 正文 {primaryPrint(ref.book,n)} 页 · PDF {n}</small></div>
      <OriginalEntry id={topic.id} initialPage={n} compact/>
    </div>)}
    {!rows.length&&<p className="sub" role="status">当前筛选没有匹配的书页。<button className="text-link accent" onClick={()=>{search('');set('');move(1)}}>清空筛选</button></p>}
    <Pager page={at} total={rows.length} size={size} noun="节" onPage={move}/>
  </section>
}
