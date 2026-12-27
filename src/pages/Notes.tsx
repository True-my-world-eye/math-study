import {useEffect,useRef,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {ArrowLeft,Printer} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Loading,Missing,cx} from '../ui/Kit'
import {MathTex,Rich} from '../ui/Math'
import {principle} from '../core/principles'
import {primaryOf,mainBooks,primaryPrint} from '../core/primary'
import {insightOf} from '../core/insights'
import {names,subjectName,type Chapter,type Topic,type Track} from '../core/model'
import {titleOf} from '../core/library'

const digits=(n:number)=>String(n).padStart(2,'0')
const w=210*96/25.4,h=297*96/25.4

function NotePage({tp,c,t,chapterNo,num,zoom,hide}:{tp:Topic,c:Chapter,t:Track,chapterNo:number,num:number,zoom:number,hide:boolean}){
  const extra=insightOf(tp.id)!,walk=tp.walk!
  const text=principle(tp.id),ref=primaryOf(tp.id)!
  return <div className="pr-wrap" style={{width:w*zoom,height:h*zoom}}>
    <article className="print-page print-ink folio" data-note={tp.id} style={{transform:'scale('+zoom+')'}}>
      <header className="folio-head">
        <b>{names[t]}　/　考点精讲</b>
        <span className="folio-source">{mainBooks[ref.book].author} 2027 · {ref.kind==='主讲原页'?'正文':ref.kind==='先修原页'?'先修':'相关例题'} {primaryPrint(ref.book,ref.pages[0])} 页</span>
        <span>{subjectName(c.subject,t)}　·　第 {chapterNo} 章　{c.title}</span>
      </header>
      <div className="folio-area">
        <div className="folio-body">
          <h1><span>{digits(chapterNo)}.{digits(num)}</span>{tp.title}</h1>
          {text.body.map((s,i)=><p className="folio-definition" key={i}>{i===0&&<b>{text.kind}</b>}<Rich s={s}/></p>)}
          <p className="folio-purpose"><b>用途</b><Rich s={text.purpose}/></p>
          <div className="folio-key"><MathTex block s={tp.formula}/></div>
          <p><b>思路</b><Rich s={tp.guide}/></p>
          <p className="folio-risk"><b>易错</b><Rich s={tp.trap}/></p>
          <h2>{extra.title}</h2>
          {extra.body.map((s,i)=>s.startsWith('=')?<div key={i} className="folio-eq"><MathTex block s={s.slice(1)}/></div>:<p key={i}><Rich s={s}/></p>)}
          <div className="folio-ask">
            <p><b>再想一步</b><Rich s={extra.question}/></p>
            {hide?<div className="folio-lines"/>:<p><b>参考思路</b><Rich s={extra.answer}/></p>}
          </div>
          <div className="folio-example">
            <p><b>例题</b><Rich s={walk.prompt}/></p>
            <p className="folio-hint"><b>提示</b><Rich s={walk.hint}/></p>
            {walk.steps.map((s,i)=><div className="folio-solution" key={i}><span>{i+1}</span><p><Rich s={s}/></p></div>)}
            <p className="folio-take"><b>小结</b><Rich s={walk.takeaway}/></p>
          </div>
        </div>
      </div>
      <footer className="folio-foot">
        <div>关联考点　{walk.links.map(titleOf).join('　/　')}</div>
        <span>考研数学复习室</span>
      </footer>
    </article>
  </div>
}

// The available height is fixed by the paper, not by the on-screen preview transform.
// Fit whole paragraphs together. Reflow only the sheets that still need space.
function fitNotes(root:HTMLElement){
  const all=Array.from(root.querySelectorAll<HTMLElement>('.folio-body'))
  let pending=all
  for(const size of [12,11.75,11.5,11.25,11,10.75,10.5,10.25,10,9.75,9.5]){
    if(!pending.length)break
    for(const el of pending)el.style.fontSize=size+'pt'
    pending=pending.filter(el=>el.offsetHeight>el.parentElement!.clientHeight-2||el.scrollWidth>el.parentElement!.clientWidth+1)
  }
  return pending.map(el=>el.closest('article')?.dataset.note??'')
}

function Booklet({c,id,hide}:{c:Chapter,id?:string,hide:boolean}){
  const {t,data}=useRoom()
  const topics=data.topics.filter(tp=>tp.chapter===c.id)
  const selection=id?topics.filter(v=>v.id===id):topics
  const chapterNo=data.chapters.filter(v=>v.subject===c.subject).indexOf(c)+1
  const root=useRef<HTMLDivElement>(null)
  const [zoom,resize]=useState(1)
  const [ready,enable]=useState(false)
  const [errors,fail]=useState<string[]>([])
  useEffect(()=>{
    const fit=()=>resize(Math.max(.2,Math.min(1,(document.documentElement.clientWidth-20)/w)))
    fit()
    window.addEventListener('resize',fit)
    return ()=>window.removeEventListener('resize',fit)
  },[])
  useEffect(()=>{
    let gone=false
    const run=async()=>{
      if(!root.current)return
      // Force layout before waiting. KaTeX fonts may only be requested by the first layout.
      void root.current.offsetHeight
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      if(!gone&&root.current){
        const problems=fitNotes(root.current)
        if(problems.length)fail(problems)
        else enable(true)
      }
    }
    void run()
    return ()=>{gone=true}
  },[])
  if(!selection.length)return <Missing title="这一页不在本章或当前卷种内"/>
  const base='/print/notes/'+c.id
  const back=id?'/topic/'+id:'/chapter/'+c.id
  return <main className="print-preview" data-booklet={c.id}>
    <div className="print-controls">
      <Link to={back} className="text-link"><ArrowLeft/>{id?'返回考点':'返回章节'}</Link>
      <nav className="actions">
        {id&&<Link to={base} className="pill">全章讲义</Link>}
        {!id&&<Link to="/handouts" className="pill">选章节</Link>}
        <Link to={'/print/chapter-'+c.id+'/paper'} className="pill">本章习题</Link>
        <Link to={'/print/chapter-'+c.id+'/answers'} className="pill">习题解析</Link>
      </nav>
      <Link className={cx('pill',hide&&'on')} to={base+'?'+(id?'topic='+id+'&':'')+(hide?'':'hide=1')}>{hide?'显示追问答案':'追问留白'}</Link>
      <span className="meta">A4　{selection.length} 页</span>
      <button className="btn primary" disabled={!ready} onClick={()=>window.print()}><Printer/>打印 / 存为 PDF</button>
    </div>
    <p className="print-help">每个考点一页。打印选 A4、缩放 100%，关闭浏览器页眉和页脚。</p>
    {errors.length?<div className="empty"><strong>有页面超出了纸张范围</strong><p>{errors.map(titleOf).join('、')}。请检查系统字体或浏览器设置。</p></div>:!ready&&<Loading label="正在排版讲义"/>}
    <div ref={root} className={cx('print-pages',!ready&&'not-ready')}>
      {selection.map(tp=><NotePage key={tp.id} tp={tp} num={topics.indexOf(tp)+1} c={c} chapterNo={chapterNo} t={t} hide={hide} zoom={zoom}/>)}
    </div>
  </main>
}
export default function Notes(){
  const {data,t}=useRoom()
  const {id}=useParams()
  const [params]=useSearchParams()
  const c=data.chapters.find(v=>v.id===id)
  if(!c)return <Missing title="该章不在当前卷种内"/>
  return <Booklet key={[t,id,params.get('topic'),params.get('hide')].join('/')} c={c} id={params.get('topic')??undefined} hide={params.get('hide')==='1'}/>
}
