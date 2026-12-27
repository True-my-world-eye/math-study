import {useRef} from 'react'
import {ShelfPicker} from '../ui/ShelfPicker'
import {Link,useParams} from 'react-router-dom'
import {ArrowRight,BookOpen,ShieldCheck,FileSearch,FolderOpen} from 'lucide-react'
import {OriginalEntry,SourceLibrary} from '../ui/OriginalPages'
import {hasPrimary,primaryRows} from '../core/primary'
import {PageHead} from '../ui/Kit'
import {useRoom} from '../ui/Room'
import '../styles/shelf.css'

function Volumes(){
  return <svg viewBox="0 0 288 196" fill="none" aria-hidden="true" className="shelf-art" strokeWidth="2">
    <g stroke="currentColor" strokeLinejoin="round">
      <path d="M12 173H277M33 179H256" opacity=".65"/>
      <rect x="41" y="40" width="39" height="132" rx="5" fill="var(--green)"/>
      <path d="M41 56H80M41 153H80M41 159H80"/>
      <rect x="84" y="18" width="48" height="154" rx="5" fill="var(--tint)"/>
      <path d="M84 30H132M84 37H132M84 156H132M99 132V98H118V132ZM99 115H118"/>
      <rect x="136" y="53" width="26" height="119" rx="4" fill="var(--green)"/>
      <path d="M136 68H162M136 151H162M149 88V118"/>
    </g>
    <g stroke="var(--gold)" transform="rotate(-19 227 166)">
      <rect x="197" y="21" width="41" height="145" rx="4" fill="var(--soft-gold)"/>
      <path d="M197 37H238M197 44H238M197 149H238"/>
      <path d="M205 115q12-64 25 0" strokeWidth="1.7"/>
      <path d="M204 110H231M217 122V70" strokeWidth="1" opacity=".65"/>
    </g>
    <g fill="currentColor" textAnchor="middle" fontFamily="Georgia,serif" fontSize="28" fontStyle="italic">
      <text x="60" y="103">∫</text><text x="108" y="74">A</text>
    </g>
  </svg>
}
export default function OpenShelf(){
  const {data}=useRoom()
  const shelf=useRef<HTMLElement>(null)
  const {id:book,page}=useParams()
  const n=page&&/^[1-9]\d{0,3}$/.test(page)?Number(page):0
  const matches=hasPrimary&&book?primaryRows.filter(r=>r.book===book&&r.pages.includes(n)&&data.topicsMap.has(r.topic)):[]
  const target=matches.find(r=>r.pages[0]===n)??matches[0]
  return <>
    <PageHead title={hasPrimary?'教材书架':'随身书架'} sub={hasPrimary?'讲义原页按考点选读，也可以接入自己设备上的整本教材。':'从自己的设备打开教材，按考点读原页、查题号、核对原书解析。'}>
      {hasPrimary&&!book&&<button className="btn" onClick={()=>{
        shelf.current?.scrollIntoView({block:'start'})
        shelf.current?.querySelector('button')?.focus({preventScroll:true})
      }}><FolderOpen/>打开 .mathbooks</button>}
      <Link className="btn" to="/resources"><BookOpen/>学习资源</Link>
      <Link className="btn" to="/textbooks"><FileSearch/>纸书对照</Link>
    </PageHead>
    {target?<section className="surface pad linked-page">
      <div className="between wrap"><Link className="text-link" to={'/topic/'+target.topic}>{data.topicsMap.get(target.topic)!.title}<ArrowRight/></Link>
        <OriginalEntry key={book+'-'+n} id={target.topic} initial initialPage={n}/>
      </div>
    </section>:book&&<p className="info-copy" role="status">
      {hasPrimary?'本卷所选原页里没有这张书页。':'这个链接指向整本教材。'}请用下方书架文件打开对应版本，再继续阅读。
    </p>}
    {!book&&<SourceLibrary/>}
    <section className="surface file-shelf" ref={shelf}>
      <Volumes/>
      <div className="file-intro">
        <div className="row mint"><ShieldCheck/>仅读取本机文件</div>
        <h2>打开设备上的教材</h2>
        <p>选择复习室生成的 <bdi>.mathbooks</bdi> 文件。书页按需读取，不上传，不进入备份。</p>
        <div className="actions">
          <ShelfPicker/>
          <Link className="text-link" to="/textbooks">用纸书查页码<ArrowRight/></Link>
        </div>
        <p className="meta">文件只在此标签页打开。刷新、关闭或卸下书架后，请重新选择。笔记和阅读进度会保留。</p>
      </div>
    </section>
    <section className="shelf-info">
      <h2>在哪里找到文件</h2>
      <p>在已准备教材的电脑上，打开项目的「成品」→「仅本机使用」。可单独复制到自己的另一台设备，请勿放入网站目录。</p>
      <p>没有书架文件也能在<Link className="text-link accent" to="/textbooks">纸书对照</Link>查正文页、习题编号与解析页。站内讲义和练习可独立使用。</p>
    </section>
  </>
}
