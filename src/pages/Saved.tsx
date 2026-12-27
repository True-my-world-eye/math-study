import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,Bookmark,ChevronRight,FilePenLine,NotebookPen,Play} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Add,Crumbs,Empty,Loading,Memo,PageHead,SearchBox,Segments,Star} from '../ui/Kit'
import {Pager} from '../ui/Filters'
import {MathTex} from '../ui/Math'
import {match} from '../core/library'
import {isHidden} from '../core/select'
import {resolveNote,resourceName} from '../core/review'
import {showTime} from '../core/history'
import {names,type Question} from '../core/model'

const sets=[['stars','我的收藏'],['memo','全部笔记'],['read','已读考点']] as const
type Selection=typeof sets[number][0]
export default function Saved(){
  const {data,t,p,h,loading,train}=useRoom()
  const [sel,filter]=useState<Selection>('stars')
  const [kind,pick]=useState(''),[s,search]=useState('')
  const [edit,toggle]=useState('')
  const [at,move]=useState(1)
  const rows=[...h.marks.values()].filter(n=>n.track===t&&(n.kind!=='question'||!isHidden(n.id,p.reserved)))
    .filter(n=>n.kind!=='question'||!data.holds.has(n.id)||sel==='stars'&&data.holds.get(n.id)?.reason==='exam')
    .filter(n=>sel==='read'?(n.kind==='topic'||n.kind==='foundation')&&n.read:(sel==='stars'?n.star:!!n.text)&&(!kind||n.kind===kind))
    .sort((a,b)=>b.updated-a.updated)
    .map(n=>n.kind==='question'&&data.holds.has(n.id)?
      {n:{...n,text:''},path:'/question/'+n.id,name:'试卷作答中',info:'交卷后可查看本题和笔记',missing:false,masked:true}:
      {n,...resolveNote(n,data),masked:false}).filter(({n,name,info})=>!s||match([name,info,n.text].join(' '),s))
  const qs=rows.filter(r=>r.n.kind==='question'&&!r.masked).map(r=>data.byId.get(r.n.id)).filter((q):q is Question=>!!q)
  const limit=16,page=Math.max(1,Math.min(at,Math.ceil(rows.length/limit)))
  useEffect(()=>{move(1);toggle('')},[s,sel,kind])
  return <>
    <Crumbs items={['我的收藏']}/>
    <PageHead title="收藏与笔记" sub={names[t]+' · 按最近更新排序。取消收藏时保留笔记。'}>
      <Link className="btn" to="/build"><FilePenLine/>自定义组卷</Link>
      {qs.length>0&&<button className="btn primary" onClick={()=>train(qs.slice(0,100),names[t]+' · 收藏练习')}><Play/>练这 {Math.min(100,qs.length)} 题</button>}
    </PageHead>
    <div className="between section-filter">
      <Segments label="个人资料类型" value={sel} options={sets} onChange={v=>{filter(v);pick('')}}/>
      <SearchBox value={s} onChange={search} placeholder="搜索标题和个人笔记"/>
    </div>
    <div className="actions filter-line">
      {sel!=='read'&&<select value={kind} aria-label="内容类别" onChange={e=>pick(e.target.value)}><option value="">全部类别</option>{Object.entries(resourceName).filter(([k])=>k!=='check'&&k!=='repair').map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>}
      <span className="meta">共 {rows.length} 条</span>
      {p.reserved.length>0&&<Link className="text-link" to="/papers">保留年份已隐藏<ChevronRight/></Link>}
    </div>
    {loading?<Loading/>:!rows.length?<div className="surface">
      <Empty icon={sel==='stars'?<Bookmark/>:<NotebookPen/>} title={s||kind?'没有匹配的内容':sel==='stars'?'还没有收藏':sel==='memo'?'还没有笔记':'还没有标为已读的考点'}>
        <p>在讲义、试题、公式、实验或教材页使用收藏和笔记，之后可以随时返回。</p>
        <Link to="/study" className="btn">浏览知识库 <ArrowRight/></Link>
      </Empty>
    </div>:<>
      <section className="surface saved-panel">
        {rows.slice((page-1)*limit,page*limit).map(({name,n,info,path,missing,masked})=>{
          const formula=n.kind==='formula'?data.topicsMap.get(n.id)?.formula:undefined
          return <div className="saved-row" key={n.key}>
            <div className="between">
              <Link className="saved-heading" to={path}>
                <span className="tiny-tag">{resourceName[n.kind]}</span>
                <span><strong>{name}</strong><small>{info}</small></span>
              </Link>
              <div className="row">
                <span className="meta">{showTime(n.updated)}</span>
                {!masked&&<button className="icon" aria-label="编辑笔记" title="编辑笔记" aria-expanded={edit===n.key} onClick={()=>toggle(edit===n.key?'':n.key)}><NotebookPen/></button>}
                <Star kind={n.kind} id={n.id}/>
                {n.kind==='question'&&!masked&&!missing&&<Add id={n.id}/>}
              </div>
            </div>
            {!masked&&edit===n.key?<div className="review-extra"><Memo kind={n.kind} id={n.id}/></div>:n.text&&<p className="saved-text">{n.text}</p>}
            {formula&&<div className="saved-formula"><MathTex block s={formula}/></div>}
          </div>
        })}
      </section>
      <Pager total={rows.length} size={limit} page={page} onPage={n=>{move(n);window.scrollTo(0,0)}}/>
    </>}
  </>
}
