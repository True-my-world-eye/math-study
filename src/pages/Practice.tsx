import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,FilePenLine,Layers3,ListOrdered,Shuffle,Timer} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Empty,Loading,PageHead,QLink} from '../ui/Kit'
import {BankFilters,CountInput,useBank,LocalMissing} from '../ui/Bank'
import {Pager} from '../ui/Filters'
import {sample} from '../core/run'
import {names,subjectName} from '../core/model'
import {titleOf} from '../core/library'
import {chapterName} from '../core/chapters'
import {isHidden,distinctEditions} from '../core/select'

export default function Practice(){
  const bank=useBank()
  const {s,rows,cur,f}=bank
  const {p,train,h,data,t,loading}=useRoom()
  const [n,set]=useState<number>()
  const amount=n??p.dailySize
  const pool=s.source==='old'?distinctEditions(rows,h):rows
  const sequence=distinctEditions(cur,h)
  const count=Math.min(amount,pool.length)
  const title=s.topic?titleOf(s.topic):s.chapter?chapterName(s.chapter):f.subject?subjectName(f.subject,t):names[t]+' · '+(s.source==='personal'?'我的题目':s.source==='method'?'大题专题':s.source==='basic'?'随堂练习':'混合练习')
  const selected=p.tray.filter(id=>!isHidden(id,p.reserved)).length
  const peek=f.params.get('preview')!=='no'
  return <>
    <PageHead title="全部题库" sub={names[t]+' · 自选范围，逐题看解法。默认只抽取未保留的常规题，随机练习优先未做过的考点题。'}>
      <Link className="btn primary" to={'/custom'+(s.topic?'?topic='+s.topic:s.chapter?'?chapter='+s.chapter:f.subject?'?subject='+f.subject:'')}><Shuffle/>跨章选题</Link>
      <Link className="btn" to="/methods"><Layers3/>大题专题</Link>
      <Link className="btn" to="/sets">我的题单</Link>
      <Link className="btn" to="/build"><FilePenLine/>自定义组卷{selected>0?' ('+selected+')':''}</Link>
      <Link className="btn" to="/mock"><Timer/>全真模拟</Link>
    </PageHead>
    <BankFilters bank={bank}/>
    {s.source==='personal'&&<Link className="text-link accent" to="/mine">管理我的题目<ArrowRight/></Link>}
    <div className="practice-columns">
      <div className="stack bank-list">
        <div className="between bank-head"><div className="row"><h2>题目列表</h2><span className="meta">共 {rows.length} 题</span></div>
          <label className="check-line"><input type="checkbox" checked={peek} onChange={()=>f.set({preview:peek?'no':''})}/>预览真题</label>
        </div>
        {loading?<Loading/>:!data.hasPapers&&(s.source==='annual'||s.source==='old')?<LocalMissing/>:
          rows.length?<><div className="surface">{cur.map(q=><QLink key={q.id} q={q} preview={peek}/>)}</div>
          <Pager page={bank.page} total={rows.length} size={bank.size} noun="题" onPage={i=>{bank.move(i);window.scrollTo(0,0)}}/></>:<Empty title="当前范围没有匹配的题目"><button className="btn" onClick={bank.reset}>清除筛选</button></Empty>}
      </div>
      <aside className="stack practice-side">
        <div className="surface pad stack">
          <h3>开始一组练习</h3>
          <div className="sub">{title}　<br/>可练 {pool.length} 题，未做 {pool.filter(q=>!h.used.has(q.id)).length} 题</div>
          <div className="actions presets">{[5,10,20].map(k=><button className="pill" key={k} aria-pressed={k===amount} onClick={()=>set(k)}>{k} 题</button>)}<CountInput n={amount} set={set}/></div>
          <button className="btn primary block" disabled={!count||loading} onClick={()=>train(sample(pool,amount,h.used),title)}><Shuffle/>随机练 {count} 题</button>
          <button className="btn block" disabled={!cur.length||loading} onClick={()=>train(sequence,title+' · 顺序练习')}><ListOrdered/>按本页顺序练 {sequence.length} 题</button>
          <p className="meta">也可点题目单独作答，或用右侧加号加入自定义试卷。同一组里，早年重复题只练一次。</p>
        </div>
        <Link className="text-link accent" to="/blueprints">按章节分配题量 · 专项组卷 <ArrowRight/></Link>
        <Link className="text-link" to="/review">从错题本重练 <ArrowRight/></Link>
      </aside>
    </div>
  </>
}
