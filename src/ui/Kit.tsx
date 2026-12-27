import {useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,Bookmark,Check,ChevronRight,LoaderCircle,Search,X,Inbox,NotebookPen,Plus,Minus,Maximize2,ImageOff,BookOpen} from 'lucide-react'
import {useRoom} from './Room'
import {type Question, type Subject, type Track, names, tracks, picture, origin, kinds} from '../core/model'
import {titleOf} from '../core/library'
import {Rich} from './Math'
import {Prompt} from './PrintPrompt'
import type {Resource} from '../core/history'

export const cx=(...parts:(string|boolean|false|null|undefined)[])=>parts.filter(Boolean).join(' ')
export function Loading({label='正在读取学习资料'}:{label?:string}){
  return <div className="loading" role="status"><LoaderCircle className="spin"/>{label}</div>
}
export function Empty({title,children,icon}:{title:string,children?:ReactNode,icon?:ReactNode}){
  return <div className="empty">{icon??<Inbox/>}<strong>{title}</strong>{children&&<div>{children}</div>}</div>
}
export function Missing({title='未找到对应内容',children}:{title?:string,children?:ReactNode}){
  const {loading,t}=useRoom()
  if(loading)return <Loading/>
  return <Empty title={title}>{children??<p>请核对当前卷种（{names[t]}）和题库范围。</p>}<Link to="/" className="btn">回到首页</Link></Empty>
}
export function Dialog({title,children,close,wide=false,cls=''}:{title:string,children:ReactNode,close:()=>void,wide?:boolean,cls?:string}){
  const ref=useRef<HTMLDialogElement>(null),id=useId()
  useEffect(()=>{
    const d=ref.current!,trigger=document.activeElement,openedAt=location.href
    d.showModal()
    const initial=d.querySelector<HTMLElement>('[data-focus]')
    initial?.focus()
    return ()=>{
      d.close()
      // React can detach the dialog before the browser restores the opener.
      if(trigger instanceof HTMLElement&&trigger!==document.body&&trigger.isConnected&&
        document.activeElement===document.body&&location.href===openedAt)trigger.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={ref} aria-labelledby={id} className={cx('modal',wide&&'wide',cls)} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="modal-wrap">
      <div className="modal-head"><h2 id={id}>{title}</h2><button className="icon" onClick={close} aria-label="关闭"><X/></button></div>
      {children}
    </div>
  </dialog>
}
export function Ask({title,children,confirm='确认',close,yes,danger=false}:{title:string,children:ReactNode,confirm?:string,close:()=>void,yes:()=>void,danger?:boolean}){
  return <Dialog title={title} close={close}><div className="modal-copy">{children}</div>
    <div className="modal-foot"><button className="btn" onClick={close}>取消</button><button className={cx('btn',danger?'danger':'primary')} onClick={yes}>{confirm}</button></div></Dialog>
}
export function TrackPick({value,onChange}:{value:Track,onChange:(t:Track)=>void}){
  return <div className="segments tracks" aria-label="选择数学卷种" role="group">{tracks.map(n=><button key={n} aria-pressed={value===n} onClick={()=>onChange(n)}>{names[n]}</button>)}</div>
}
export function Segments<T extends string>({options,value,onChange,label}:{options:readonly (readonly [T,ReactNode])[],value:T,onChange:(s:T)=>void,label:string}){
  return <div className="segments" role="group" aria-label={label}>{options.map(([key,child])=><button key={key} onClick={()=>onChange(key)} aria-pressed={key===value}>{child}</button>)}</div>
}
export function Crumbs({items}:{items:([string,string]|string)[]}){
  return <nav className="crumbs" aria-label="当前位置"><Link to="/">首页</Link>{items.map((x,i)=><span key={i}><ChevronRight/>{typeof x==='string'?x:<Link to={x[1]}>{x[0]}</Link>}</span>)}</nav>
}
export function PageHead({title,sub,children,eyebrow}:{title:string,sub?:ReactNode,children?:ReactNode,eyebrow?:ReactNode}){
  return <div className="page-head"><div className="heading">{eyebrow&&<div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{sub&&<div className="sub">{sub}</div>}</div>{children&&<div className="actions">{children}</div>}</div>
}
export function Section({title,meta,children}:{title:ReactNode,meta?:ReactNode,children?:ReactNode}){
  return <div className="section-h"><h2>{title}</h2>{meta&&<span className="meta">{meta}</span>}<span className="push"/>{children}</div>
}
export function More({to,children}:{to:string,children:ReactNode}){
  return <Link className="text-link" to={to}>{children}<ArrowRight/></Link>
}
export function SearchBox({value,onChange,placeholder}:{value:string,onChange:(v:string)=>void,placeholder:string}){
  return <label className="searchbox"><Search/><input type="search" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></label>
}
export function Star({kind,id,show=false}:{kind:Resource,id:string,show?:boolean}){
  const {star,note}=useRoom(),on=!!note(kind,id)?.star
  const name=on?'取消收藏':'收藏'
  return <button type="button" onClick={()=>star(kind,id)} className={cx(show?'btn':'icon',on&&'marked')} title={name} aria-label={name} aria-pressed={on}><Bookmark fill={on?'currentColor':'none'}/>{show&&(on?'已收藏':'收藏')}</button>
}
export function Add({id,label=false}:{id:string,label?:boolean}){
  const {p,tray}=useRoom()
  const on=p.tray.includes(id)
  return <button className={cx(label?'btn':'icon',on&&'marked')} title={on?'移出选题':'加入组卷'} aria-label={on?'移出选题':'加入组卷'} aria-pressed={on} onClick={()=>tray(id)}>{on?<Check/>:<Plus/>}{label&&(on?'已选题':'加入组卷')}</button>
}
type MemoProps={kind:Resource,id:string,hint?:string}
export function Memo(props:MemoProps){
  const {t,loaded}=useRoom()
  return loaded?<MemoField key={[t,props.kind,props.id].join('/')} {...props}/>:<Loading label="读取笔记"/>
}
function MemoField({kind,id,hint='记下自己的推导、疑问或容易忽略的条件…'}:MemoProps){
  const {note,save,message}=useRoom()
  const existing=note(kind,id)?.text??''
  const [text,setText]=useState(existing)
  const [status,statusOf]=useState<'dirty'|'writing'|'error'|'saved'>('saved')
  const draft=useRef(existing),dirty=useRef(false),writes=useRef(0),last=useRef(0)
  const timer=useRef<number>(undefined)
  useEffect(()=>{
    if(!dirty.current&&!writes.current){
      draft.current=existing
      setText(existing)
    }
  },[existing])
  const commit=(manual=false)=>{
    clearTimeout(timer.current)
    if(!dirty.current)return
    const value=draft.current,seq=++last.current
    writes.current++
    dirty.current=false
    statusOf('writing')
    void save(kind,id,{text:value}).then(()=>{
      if(last.current===seq&&!dirty.current){
        statusOf('saved')
        if(manual)message('笔记已保存')
      }
    }).catch(()=>{
      if(last.current===seq){dirty.current=true;statusOf('error')}
    }).finally(()=>{writes.current--})
  }
  useEffect(()=>{
    const flush=()=>commit()
    const hide=()=>{if(document.hidden)flush()}
    window.addEventListener('pagehide',flush)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('pagehide',flush)
      document.removeEventListener('visibilitychange',hide)
      flush()
    }
  },[kind,id,save])
  return <div className="memo">
    <div className="between"><h3><NotebookPen/>我的笔记</h3><button onClick={()=>commit(true)} className="text-link" disabled={status==='saved'||status==='writing'}>{{dirty:'保存',writing:'保存中',error:'未保存，重试',saved:'已保存到本机'}[status]}</button></div>
    <textarea aria-label="我的笔记" maxLength={15000} placeholder={hint} value={text} onBlur={()=>commit()} onChange={e=>{
      draft.current=e.target.value
      setText(draft.current);dirty.current=true;statusOf('dirty')
      clearTimeout(timer.current);timer.current=window.setTimeout(()=>commit(),450)
    }} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();commit(true)}}}/>
  </div>
}
export function SubjectArt({s}:{s:Subject}){
  const coords=(u:number,v:number)=>{
    const z=s==='c'?Math.sin(u*2.5+0.5)*Math.cos(v*1.48):Math.exp(-3*(u*u+v*v))*1.75
    return (48+25*u-20*v).toFixed(1)+','+(s==='c'?35+10*u+11*v-16*z:40+9*u+10*v-18*z).toFixed(1)
  }
  const steps=Array.from({length:11},(_,i)=>i/5-1)
  const rows=Array.from({length:27},(_,i)=>i/13-1)
  if(s==='l')return <svg className="subject-art" viewBox="0 0 96 70" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M13 47 31 17 81 7 65 40Z M13 47 38 64 88 53 65 40 M81 7 88 53 M31 17 38 64"/>
      <path d="M13 47 20 60 70 68 88 53 M31 17 54 32 88 53 M38 64 54 32 65 40" strokeDasharray="3 2" opacity=".48"/>
      {[.25,.5,.75].map(v=><g key={v} opacity=".66"><line x1={13+18*v} y1={47-30*v} x2={65+16*v} y2={40-33*v}/><line x1={13+52*v} y1={47-7*v} x2={31+50*v} y2={17-10*v}/></g>)}
      <path d="M13 47 56 25m-7 -1 7 1 -3 6" strokeWidth="2"/>
    </g>
    {[[13,47],[31,17],[81,7],[65,40],[38,64],[88,53]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.2" fill="currentColor"/>)}
  </svg>
  return <svg className="subject-art" viewBox="0 0 96 70" fill="none" aria-hidden="true">
    {steps.flatMap((u,i)=>[0,1].map(b=><polyline key={i+'-'+b} points={rows.map(v=>b?coords(u,v):coords(v,u)).join(' ')} stroke="currentColor" strokeWidth={b?1.05:.85} opacity={b?.88:.62}/>))}
  </svg>
}
export function Img({src,alt,wide=false,eager=false}:{src:string,alt:string,wide?:boolean,eager?:boolean}){
  const [failed,setFailed]=useState(false)
  const [tries,retry]=useState(0)
  if(failed)return <div className="img-error"><ImageOff/>图片未加载，请确认本机服务或离线资料可用。<button className="btn small" onClick={()=>{retry(v=>v+1);setFailed(false)}}>重试</button></div>
  return <img key={src+tries} src={src} alt={alt} className={cx('scan',wide&&'full')} loading={eager?'eager':'lazy'} onError={()=>setFailed(true)}/>
}
export function ImageDialog({label,close,children,extra,full=false}:{label:string,close:()=>void,children:ReactNode,extra?:ReactNode,full?:boolean}){
  const [paper,white]=useState(false)
  const viewport=useRef<HTMLDivElement>(null)
  const fit=()=>Math.min(325,Math.max(100,Math.ceil(900/Math.max(240,window.innerWidth*.94-26)*4)*25))
  const [width,scale]=useState(full?fit:100)
  const resize=(next:number)=>{
    const el=viewport.current
    if(!el)return
    const ratio=next/width
    const [left,top]=[el.scrollLeft,el.scrollTop]
    // When already panned, keep the same line near the centre as the scale changes.
    scale(next)
    requestAnimationFrame(()=>{
      if(el!==viewport.current)return
      el.scrollLeft=left?(left+el.clientWidth/2)*ratio-el.clientWidth/2:0
      el.scrollTop=top?(top+el.clientHeight/2)*ratio-el.clientHeight/2:0
    })
  }
  return <Dialog title={label} close={close} wide cls="zoom-modal">
      <div className="zoom-actions">
        <button className="icon" aria-label="缩小" disabled={width<=75} onClick={()=>resize(Math.max(75,width-25))}><Minus/></button>
        <output>{width}%</output>
        <button className="icon" aria-label="放大" disabled={width>=400} onClick={()=>resize(Math.min(400,width+25))}><Plus/></button>
        <button className="text-link" onClick={()=>resize(width===100?(full?Math.max(fit(),150):175):100)}>{width===100?'放大阅读':'适宽'}</button>
        <button className="text-link" aria-pressed={paper} onClick={()=>white(!paper)}>{paper?'随主题':'白纸'}</button>
      </div>
      <div className={cx('zoom-body',paper&&'paper-tone')} ref={viewport} tabIndex={0} aria-label="原图阅读区">
        <div className="zoom-page" style={{width:width+'%'}}>{children}</div>
      </div>
      {width>100&&<div className="zoom-status">横向滑动或使用方向键查看完整原图</div>}
      {extra}
    </Dialog>
}
export function SheetImage({q,part='q',zoom=true,eager=false}:{q:Question,part?:'q'|'a',zoom?:boolean,eager?:boolean}){
  const [big,show]=useState(false)
  const open=()=>show(true)
  if(!q.paper)return null
  if(q.paper.typeset)return part==='q'&&q.teaching?.stem?<div className="typeset-snippet"><Prompt q={q}/></div>:null
  const label=origin(q)+(part==='q'?'题面':'解答')
  const segs=q.paper[part]
  const extra=part==='q'&&q.teaching?.supplement
  const supplement=extra&&<div className="stem-extra"><small>题面补充　{extra.source}</small>{extra.lines.map((s,i)=><div key={i}><Rich s={s}/></div>)}</div>
  const pictures=(large=false)=>segs.map(([,h,w],i)=><div key={i} className="scan-seg" style={{aspectRatio:w+'/'+h}}><Img src={picture(q,part,i)} alt={label+(segs.length>1?' · 第 '+(i+1)+' 部分':'')} wide eager={large||eager}/></div>)
  return <div className={cx('sheet-picture',part==='a'&&'solution-image')}>
    {zoom?<div className="scan-open" onClick={e=>{if((e.target as Element).closest('img'))open()}}>
      {pictures()}
      <button className="icon image-zoom" onClick={open} title="放大原图" aria-label="放大原图"><Maximize2/></button>
    </div>:pictures()}
    {supplement}
    {big&&<ImageDialog label={label} close={()=>show(false)} full extra={supplement}>{pictures(true)}</ImageDialog>}
  </div>
}
export function QLink({q,compact=false,preview=false}:{q:Question,compact?:boolean,preview?:boolean}){
  const {h,note}=useRoom()
  const review=h.reviews.get(q.id),entry=note('question',q.id),draft=!!(entry?.pending||entry?.inkAt)
  return <div className={cx('q-link',compact&&'compact')}>
    <div className="q-link-top">
      <Link className="ql-heading" to={'/question/'+q.id}>
        <span className="tiny-tag">{kinds[q.kind]}</span>
        <span className="ql-title">{q.paper||q.focus||q.personal?origin(q):titleOf(q.topic)}</span>
        {(q.paper||q.personal)&&!compact&&<span className="muted">{titleOf(q.topic)}</span>}
        {q.paper?.debated&&<span className="amber">存疑</span>}
        {q.paper?.outside&&<span className="amber">旧纲</span>}
      </Link>
      {draft&&<span className="tiny mint">草稿</span>}
        {!draft&&review&&<span className={cx('tiny',review.active?'amber':'mint')}>{review.latest.i.earned}/{review.latest.i.points}</span>}
      <Star kind="question" id={q.id}/><Add id={q.id}/>
    </div>
    {!compact&&(q.paper?preview&&<Link className="q-snippet" to={'/question/'+q.id}><SheetImage q={q} zoom={false}/></Link>:<Link to={'/question/'+q.id} className="q-snippet"><Rich s={q.prompt}/></Link>)}
  </div>
}
export function ReadingSize(){
  const {textSize,setTextSize}=useRoom()
  return <div className="segments reading-size"><button aria-label="减小正文字号" onClick={()=>setTextSize(textSize-1)}>A−</button><span>{textSize}</span><button aria-label="增大正文字号" onClick={()=>setTextSize(textSize+1)}>A+</button></div>
}
export const topicLink=(id:string)=>'/topic/'+id
export function TopicLink({id}:{id:string}){
  const {data}=useRoom()
  return data.topicsMap.has(id)?<Link className="text-link accent" to={topicLink(id)}><BookOpen/>{titleOf(id)}<ArrowRight/></Link>:<span className="muted">旧纲考点 · {titleOf(id)}</span>
}
