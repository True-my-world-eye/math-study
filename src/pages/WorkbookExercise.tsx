import {useEffect,useState,type MouseEvent} from 'react'
import {flushSync} from 'react-dom'
import {Link,useLocation,useSearchParams} from 'react-router-dom'
import {ArrowUpRight,ArrowRight,Check,ChevronDown,ChevronLeft,ChevronRight,ChevronUp,FileText,Lightbulb,ListOrdered,Minus,Plus} from 'lucide-react'
import {setLink,itemUrl,shortTitle} from '../core/workbook'
import {drillUrl,drillPart} from '../core/drill'
import {backToTopics,filterCards,filteredUrl,originalPage,practice,tagTitle,tagUrl,topicPractice,type BookCard,type BookItem} from '../core/practice'
import {clipCss,fitImage,pageClips,type Clip} from '../core/windows'
import {PageSource} from '../ui/PageSource'
import {chapterName} from '../core/chapters'
import {names,origin,type Book} from '../core/model'
import {hasTopic} from '../core/library'
import {bridgeById} from '../core/bridge'
import {figureUrl} from '../core/figures'
import {quizLink} from '../core/classroom'
import {atlasLink,reviewable,solutionLink} from '../core/atlas'
import {useReviewLimits} from '../ui/CompareLink'
import {Crumbs,cx,Loading,Memo,Missing,Star} from '../ui/Kit'
import {useRoom} from '../ui/Room'
import {Rich,MathTex} from '../ui/Math'

type Zoom={zoom:number,scale:(n:number)=>void}
function Slice({bounds,b,alt,fail,trim}:{bounds:Clip,b:Book,alt:string,fail:()=>void,trim:boolean}){
  const [narrow,crop]=useState(bounds)
  const c=trim?narrow:bounds
  return <span className="clip-box" style={{aspectRatio:(c[3]-c[1])+'/'+(c[4]-c[2])}}>
    <PageSource book={b.id} n={c[0]} fail={fail}>{src=><img className="scan" alt={alt} src={src} style={clipCss(c)} onError={fail}
      onLoad={e=>crop(fitImage(bounds,e.currentTarget))}/>}</PageSource>
  </span>
}
function Snippet({b,item,answer=false,zoom,scale}:{b:Book,item:BookItem,answer?:boolean}&Zoom){
  const [clips,assign]=useState<Clip[]>()
  const [trim,fit]=useState(()=>window.matchMedia('(max-width: 660px)').matches)
  const [failed,fail]=useState(false)
  const [tries,retry]=useState(0)
  useEffect(()=>{
    let active=true
    pageClips(b,item,answer).then(value=>{if(active)assign(value)}).catch(()=>{if(active)fail(true)})
    return ()=>{active=false}
  },[b,item,answer,tries])
  function magnify(e:MouseEvent<HTMLButtonElement>){
    const paper=e.currentTarget,stage=paper.parentElement!
    const box=paper.getBoundingClientRect()
    const x=e.detail?(e.clientX-box.left)/box.width:.5
    const y=e.detail?(e.clientY-box.top)/box.height:0
    const dy=box.top+y*box.height
    flushSync(()=>scale(zoom>100?100:200))
    const fresh=paper.getBoundingClientRect()
    stage.scrollLeft=x*fresh.width-stage.clientWidth/2
    window.scrollBy({top:fresh.top+y*fresh.height-dy,behavior:'instant'})
  }
  const label=answer?'解析':'题目'
  const page=answer?item.answer.page:item.question.page
  if(failed)return <div className="snippet-missing">
    <p>单题视图暂不可用。请查看{label}原页，或确认已保存本卷的{answer?'解析':'习题'}分册。</p>
    <div className="actions">
      <Link className="btn" to={originalPage(item,answer)}>查看原页 <ArrowUpRight/></Link>
      <button className="btn ghost" onClick={()=>{assign(undefined);fail(false);retry(x=>x+1)}}>重试</button>
    </div>
  </div>
  if(!clips)return <Loading label={'定位'+label}/>
  return <section className="snippet">
    <div className="between">
      <h2>{answer?'原书解析':'习题'}</h2>
      <div className="actions">
        <button className="text-link trim-scan" aria-pressed={trim} title="收窄短题两侧的空白" onClick={()=>fit(v=>!v)}>{trim?'还原留白':'收窄留白'}</button>
        {clips.map(([p])=><Link key={p} className="text-link" to={originalPage(item,answer,p)}
          title={'查看'+label+'原页 · PDF '+p+' 页'}>{p===page&&<FileText/>}第 {p} 页<ArrowUpRight/></Link>)}
      </div>
    </div>
    <div className="clip-stage" tabIndex={zoom>100?0:undefined} aria-label={label+'视图'}>
      <button type="button" className="clip-paper" aria-label={(zoom>100?'还原':'放大')+label} onClick={magnify} style={{width:zoom+'%'}}>
        {clips.map((c,i)=><Slice key={c[0]+'-'+tries} bounds={c} b={b} trim={trim} fail={()=>fail(true)}
          alt={b.title+' · 第 '+item.no+' 题'+label+(clips.length>1?'（'+(i+1)+'/'+clips.length+'）':'')}/>)}
      </button>
    </div>
  </section>
}

function Hints({tags}:{tags:string[]}){
  const {data}=useRoom()
  const limits=useReviewLimits()
  const [active,select]=useState(tags[0])
  const topic=data.topicsMap.get(active),basic=bridgeById.get(active)
  const annual=topic&&limits&&data.bank.filter(q=>reviewable(q,data,limits)&&hasTopic(q,active))
    .sort((a,b)=>Number(b.topic===active)-Number(a.topic===active)||b.paper!.year-a.paper!.year)
  return <section className="book-hints" id="book-hints">
    <div className="hint-tabs" aria-label="选择关联考点" role="group">{tags.map((id,i)=>
      <button key={id} aria-pressed={id===active} onClick={()=>select(id)}>
        {i===0&&<small>主考</small>}{tagTitle(id)}
      </button>)}
    </div>
    {topic?<div className="hint-body">
      <p><Rich s={topic.guide}/></p>
      <details key={active}><summary>回忆公式和易错条件</summary>
        <MathTex block s={topic.formula}/><p><Rich s={topic.trap}/></p>
      </details>
      <div className="actions">
        <Link className="text-link accent" to={tagUrl(active)}>读精讲<ArrowUpRight/></Link>
        <Link className="text-link" to={figureUrl(active)}>看图解<ArrowUpRight/></Link>
        <Link className="text-link" to={quizLink(active)}>做辨析<ArrowUpRight/></Link>
        <Link className="text-link" to={topicPractice(active)}>练同类题<ArrowRight/></Link>
      </div>
      {annual&&annual.length>0&&<div className="hint-transfer">
        <div className="between wrap"><h3>真题也考过</h3><Link className="text-link accent" to={atlasLink(active)}>按方法查解析 <ArrowRight/></Link></div>
        {annual.slice(0,2).map(q=><Link key={q.id} to={solutionLink(q.id)}>{origin(q)}<span>{q.topic===active?'主考':'相关'}</span><ChevronRight/></Link>)}
      </div>}
    </div>:basic&&<div className="hint-body">
      <p><Rich s={basic.guide}/></p>
      <details key={active}><summary>回忆公式和易错条件</summary>
        <MathTex block s={basic.formula}/><p><Rich s={basic.trap}/></p>
      </details>
      <div className="actions">
        <Link className="text-link accent" to={tagUrl(active)}>读预备知识 <ArrowUpRight/></Link>
        <Link className="text-link" to={topicPractice(active)}>练同类题 <ArrowRight/></Link>
      </div>
    </div>}
  </section>
}

function Exercise({card,zoom,scale}:{card:BookCard}&Zoom){
  const {data,note,save,t}=useRoom()
  const [open,reveal]=useState(false)
  const [hint,showHint]=useState(false)
  const [params]=useSearchParams()
  const {guide,book}=practice(data)
  const {v,id,resource}=card
  const group='group'in v?v.group:undefined
  const work='group'in v
  const picked=!work&&params.get('from')==='picked'&&!!v.ref
  const label=work?'经典 1000 题':'基础过关 660 题'
  const unit=group?(group.id[0]==='t'?'卷':'章'):picked?'组':'册'
  const list=work?book!.bySet.get(v.group.id)!:picked?guide!.selected:guide!.items
  const chapters=work?v.group.chapters:[v.chapter]
  const listUrl=work?setLink(v.group):picked?'/drill?show=picked&view=single':drillPart(v)+'&view=single'
  const related=!work&&v.q.id==='j1p'&&v.no===535?guide?.byNo.get(534):undefined
  const done=!!note(resource,id)?.read
  const index=list.findIndex(row=>row===v)
  const count=list.filter(row=>note(resource,'group'in row?row.key:row.id)?.read).length
  const listPath=(row?:BookItem)=>row&&('group'in row?itemUrl(row):drillUrl(row)+(picked?'?from=picked':''))
  const from=params.get('from')==='topics'
  const selected=from?filterCards(data,params,note,card).list:[]
  const which=selected.indexOf(card)
  const browsing=which>=0
  const filtered=(item?:BookCard)=>item&&filteredUrl(item,params)
  const before=browsing?filtered(selected[which-1]):listPath(list[index-1])
  const after=browsing?filtered(selected[which+1]):listPath(list[index+1])
  const back=browsing?backToTopics(params,which):listUrl
  const flag=()=>void save(resource,id,{read:!done}).catch(()=>{})
  const primary=card.tags[0]
  const crumbs:[string,string][]=[['教材书架','/books'],browsing?['考点练习',back]:[label,listUrl]]
  return <>
    <Crumbs items={[...crumbs,'第 '+v.no+' 题']}/>
    <div className="single-meta eyebrow">{names[t]}　/　{work?'1000':'660'} 题　/　{card.info.replaceAll(' · ','　/　')}</div>
    <div className="single-head between wrap">
      <h1>第 {v.no} 题 <small>{work?'/ '+list.length:''}</small></h1>
      <div className="row">
        <Star kind={resource} id={id}/>
        <div className="clip-controls row" role="group" aria-label="调整题图大小">
          <button className="icon" aria-label="缩小" disabled={zoom<=75} onClick={()=>scale(zoom-25)}><Minus/></button>
          <button className="clip-reset" aria-label="恢复原始大小" onClick={()=>scale(100)}>{zoom}%</button>
          <button className="icon" aria-label="放大" disabled={zoom>=250} onClick={()=>scale(zoom+25)}><Plus/></button>
        </div>
      </div>
    </div>
    <div className="single-layout">
      <div className="stack">
        <div className="surface pad single-content">
          {browsing&&<div className="from-tags between wrap"><Link className="text-link accent" to={back}><ChevronLeft/>返回筛选结果</Link><span>当前第 {which+1} / {selected.length} 题</span></div>}
          {related&&<div className="shared-stem">
            <p>这道题沿用第 534 题的条件。<Link className="text-link accent" to={drillUrl(related)}>去做前题 <ArrowUpRight/></Link></p>
            <Snippet item={related} b={related.q} zoom={zoom} scale={scale}/>
          </div>}
          <Snippet item={v} b={card.q} zoom={zoom} scale={scale}/>
          <div className="actions single-actions">
            <button className={cx('btn',!open&&'primary')} aria-expanded={open} aria-controls="single-explainer" onClick={()=>reveal(!open)}>
              {open?'收起解析':'查看解析'}{open?<ChevronUp/>:<ChevronDown/>}
            </button>
            {primary&&<button className="btn" aria-expanded={hint} aria-controls="book-hints" onClick={()=>showHint(!hint)}><Lightbulb/>{hint?'收起提示':'考点提示'}</button>}
            <button className={cx('btn check-item',done&&'marked')} aria-pressed={done} onClick={flag}>
              <Check/>{done?'已练':'标为已练'}
            </button>
          </div>
          {hint&&primary&&<Hints tags={card.tags}/>}
          <div hidden={!open} id="single-explainer">
            {open&&<Snippet item={v} b={card.a} answer zoom={zoom} scale={scale}/>}
            {open&&!hint&&primary&&<Hints tags={card.tags}/>}
          </div>
        </div>
        <div className="between single-paging">
          {before?<Link className="btn" to={before} replace><ChevronLeft/>上一题</Link>:<span className="meta">{browsing?'筛选首题':'本'+unit+'首题'}</span>}
          <Link className="text-link" to={back}><ListOrdered/>{browsing?'考点题单':'题号表'}</Link>
          {after?<Link className="btn" to={after} replace>下一题<ChevronRight/></Link>:<Link className="btn" to={back}>{browsing?'返回列表':'回顾本'+unit}</Link>}
        </div>
        <p className="meta">轻点题图可放大或还原。如遇跨栏图表、共用题干或公式不全，点页码查看完整书页。</p>
      </div>
      <aside className="stack">
        <div className="surface pad single-set">
          <Link className="between" to={listUrl}><h3>{group?shortTitle(group):picked?'基础篇推荐题':label}</h3><ChevronRight/></Link>
          <div className="read-bar"><span style={{width:100*count/list.length+'%'}}/></div>
          <span className="meta">{group?'本'+unit:picked?'推荐题':'本卷'}已练 {count} / {list.length} 题</span>
          {chapters.map(ch=><Link key={ch} className="text-link accent" to={'/chapter/'+ch}>{chapterName(ch)} <ArrowUpRight/></Link>)}
          {!work&&!!v.ref&&<Link className="text-link" to={'/book/wu27/'+v.ref}>武忠祥推荐页 <ArrowUpRight/></Link>}
        </div>
        <div className="surface pad"><Memo kind={resource} id={id} hint="写下第一步、卡住的地方，或重做时要检查的条件…"/></div>
      </aside>
    </div>
  </>
}
export default function WorkbookExercise(){
  const {data,t,loading}=useRoom()
  const {pathname}=useLocation()
  const [zoom,scale]=useState(100)
  const card=practice(data).byPath.get(pathname)
  if(loading)return <Loading/>
  if(!card)return <Missing title={names[t]+'没有这条习题记录'}><Link className="btn" to="/books">返回书架</Link></Missing>
  return <Exercise card={card} key={card.path} zoom={zoom} scale={scale}/>
}
