import {useState} from 'react'
import {Link,useParams,useNavigate} from 'react-router-dom'
import {useLiveQuery} from 'dexie-react-hooks'
import {ArrowRight,BookOpen,ChevronRight,Copy,FilePenLine,FolderOpen,PenLine,Play,Printer,Search,Shuffle,Timer,Trash2} from 'lucide-react'
import {db} from '../core/store'
import {names} from '../core/model'
import {changeSet,copyToDraft,inspectSet,setProgress,trayStamp,type QuestionSet} from '../core/sets'
import {pointsSum,shuffle,type Entry} from '../core/run'
import {showTime} from '../core/history'
import {match} from '../core/library'
import {useRoom} from '../ui/Room'
import {Share} from '../ui/Share'
import {Crumbs,Ask,Dialog,PageHead,Loading,Empty,Missing,QLink} from '../ui/Kit'
import '../styles/sets.css'

export default function Sets(){
  const {t,loading}=useRoom()
  const {id}=useParams()
  const rows=useLiveQuery(async()=>({t,list:await db.sets.where('track').equals(t).reverse().sortBy('updated')}),[t])
  if(loading||!rows||t!==rows.t)return <Loading/>
  const current=rows.list.find(s=>s.id===id)
  return id?current?<Detail key={id} row={current}/>:<Missing title="当前卷种中没有这份题单"><Link className="btn" to="/sets">全部题单</Link></Missing>:<List key={t} rows={rows.list}/>
}
function List({rows}:{rows:QuestionSet[]}){
  const {data,t,h,p}=useRoom()
  const [word,query]=useState('')
  const filtered=rows.filter(s=>match(s.title,word.trim()))
  return <>
    <Crumbs items={[[('自定义练习'),'/custom'],'我的题单']}/>
    <PageHead title="我的题单" sub={names[t]+' · '+rows.length+' 份。每份都保留原题、题序、分值和时间设置。'}>
      <Link to="/build" className="btn"><FilePenLine/>手动组卷</Link>
      <Link to="/custom" className="btn primary"><Shuffle/>按条件选题</Link>
    </PageHead>
    {!rows.length?<Empty title="把想反复练的题放在一起" icon={<FolderOpen/>}>
      <p>先从自定义练习里预览、换题，再点「存为题单」。也可以直接把一次练习里的失分题存下来。</p>
      <div className="actions set-empty-links"><Link to="/custom" className="btn primary">选第一组题<ArrowRight/></Link><Link to="/records" className="btn">查看练习记录</Link></div>
    </Empty>:<>
      <div className="set-tools"><label><Search/><input type="search" placeholder="搜索题单名称" aria-label="搜索题单名称" value={word} onChange={e=>query(e.target.value)}/></label>
        <span className="meta">掌握情况取自本卷种每题的最近一次评分</span></div>
      <div className="surface set-list">
        {filtered.map(s=>{
          const {parsed,warning}=inspectSet(s,data.byId,p.reserved,data.holds)
          const {items,minutes}=parsed
          const {fresh,missed,solved}=setProgress(items,h)
          return <Link key={s.id} to={'/sets/'+s.id} className="set-entry">
            <div className="set-icon"><BookOpen/></div>
            <div><h2>{s.title}</h2><span className="meta">{items.length} 题 · {pointsSum(items)} 分 · {minutes?minutes+' 分钟':'不限时'}　{showTime(s.updated)}</span></div>
            {warning?<div className="amber">暂不可练</div>:<div className="set-stat">
              <div><span>{solved} 全对</span><span>{missed.length} 失分</span><span>{fresh.length} 未评</span></div>
              <div className="set-meter"><i style={{width:100*solved/items.length+'%'}}/><i style={{width:100*missed.length/items.length+'%'}}/></div>
            </div>}
            <ChevronRight/>
          </Link>
        })}
        {!filtered.length&&<Empty title="没有匹配的题单"><button className="text-link" onClick={()=>query('')}>查看全部</button></Empty>}
      </div>
      <p className="meta set-help">题单仅保存在当前浏览器。去<Link className="accent" to="/settings?tab=backup">设置与备份</Link>可以带到另一台设备。</p>
    </>}
  </>
}

function Detail({row}:{row:QuestionSet}){
  const {data,p,t,h,begin,report,message}=useRoom()
  const nav=useNavigate()
  const [dialog,open]=useState<'exam'|'copy'|'delete'|'rename'>()
  const [name,edit]=useState(row.title),[busy,lock]=useState(false)
  const [snapshot,remember]=useState({row,stamp:trayStamp(p)})
  const [expand,show]=useState(false)
  const {parsed,warning}=inspectSet(row,data.byId,p.reserved,data.holds)
  const {items,minutes}=parsed
  const {fresh,missed,marked,solved}=setProgress(items,h)
  const ask=(kind:typeof dialog)=>{
    edit(row.title);remember({row,stamp:trayStamp(p)});open(kind)
  }
  const close=()=>{if(!busy)open(undefined)}
  const act=async(selection:Entry[],mode:'custom'|'practice'|'retry'='practice')=>{
    if(busy||warning)return
    lock(true)
    try{await begin(mode,row.title,selection,mode==='custom'?minutes:0)}finally{lock(false);open(undefined)}
  }
  const confirm=async()=>{
    if(busy)return
    lock(true)
    try{
      if(dialog==='copy'){
        await copyToDraft(db,snapshot.row,data.byId,snapshot.stamp)
        nav('/build?tray=1')
      }else if(dialog==='delete'){
        await changeSet(db,snapshot.row)
        message('已删除题单。作答和成绩仍然保留。');nav('/sets',{replace:true})
      }else if(dialog==='rename'){
        await changeSet(db,snapshot.row,name)
        message('题单已改名')
      }
    }catch(e){report(e)}
    finally{open(undefined);lock(false)}
  }
  const description=names[t]+' · '+items.length+' 题 · '+pointsSum(items)+' 分 · '+(minutes?minutes+' 分钟':'不限时')
  return <>
    <Crumbs items={[[('我的题单'),'/sets'],'题单详情']}/>
    <PageHead title={row.title} sub={description}>
      <button className="btn small" onClick={()=>ask('rename')}><PenLine/>改名</button>
      <button className="btn small" onClick={()=>ask('delete')}><Trash2/>删除题单</button>
    </PageHead>
    {warning?<Empty title="这份题单暂时无法练习">
      <p>{warning}</p><div className="actions set-empty-links"><Link className="btn" to="/papers">历年真题</Link><Link className="btn" to="/records">学习记录</Link></div>
    </Empty>:<div className="set-detail">
      <aside className="surface pad stack">
        <h2>练习方式</h2>
        <button className="btn primary" disabled={busy} onClick={()=>void act(items)}><Play/>按原顺序练习</button>
        <div className="set-two">
          <button className="btn" disabled={busy||items.length<2} onClick={()=>void act(shuffle(items))}><Shuffle/>乱序练习</button>
          <button className="btn" disabled={busy} onClick={()=>ask('exam')}><Timer/>整卷作答</button>
        </div>
        <div className="line"/>
        <div className="between"><h3>最近一次评分</h3><b className="mint">{solved} / {items.length} 全对</b></div>
        <div className="set-meter"><i style={{width:100*solved/items.length+'%'}}/><i style={{width:100*missed.length/items.length+'%'}}/></div>
        <div className="set-choices">{([['只练失分题',missed],['只练未评分题',fresh],['只练标记题',marked]] as const).map(([label,part])=><button disabled={busy||!part.length} key={label} onClick={()=>void act(part,label==='只练失分题'?'retry':'practice')}>{label}<span>{part.length} 题<ChevronRight/></span></button>)}</div>
        <p className="meta">按每题在本卷种的最近一次评分统计。尚未完成自评的题目不计入本次得分。</p>
        <div className="line"/>
        <button className="btn" onClick={()=>ask('copy')}><Copy/>载入组卷草稿</button>
        <div className="actions"><Link className="btn small" to={'/print/'+row.code+'/paper'} state={{label:row.title}}><Printer/>打印题册</Link><Share code={row.code}/></div>
      </aside>
      <section className="surface set-paper">
        <div className="between wrap pad-sm"><h2>题目清单</h2><label className="check-line"><input type="checkbox" checked={expand} onChange={e=>show(e.target.checked)}/>展开题面</label></div>
        {items.map(({qid,points},i)=><div key={qid} className="set-q">
          <div className="set-index">{String(i+1).padStart(2,'0')}<small>{points} 分</small></div>
          <QLink q={data.byId.get(qid)!} compact={!expand} preview={expand}/>
        </div>)}
      </section>
    </div>}
    {dialog==='exam'&&!warning&&<Ask title="按题单整卷作答" close={close} confirm="开始整卷" yes={()=>void act(items,'custom')}>
      {description}。交卷后统一查看解析。{minutes>0&&'开始后计时不可暂停。'}
    </Ask>}
    {dialog==='copy'&&<Ask title="载入组卷草稿" close={close} confirm="确认载入" yes={()=>void confirm()}>
      {p.tray.length||p.draft?'将替换现有草稿（含 '+p.tray.length+' 题）的题序、分值、标题和时长。请先保存想保留的草稿。':'将按题单顺序填入一份可编辑的试卷草稿。'}原题单不变，可在组卷页另存或更新。
    </Ask>}
    {dialog==='delete'&&<Ask title="删除题单" close={close} confirm="确认删除" yes={()=>void confirm()} danger>删除「{snapshot.row.title}」。题库、你的自录题和历次作答都会保留。</Ask>}
    {dialog==='rename'&&<Dialog title="修改题单名称" close={close}>
      <div className="modal-copy"><input aria-label="题单名称" maxLength={80} data-focus value={name} onChange={e=>edit(e.target.value)}/></div>
      <div className="modal-foot"><button className="btn" onClick={close}>取消</button><button className="btn primary" onClick={()=>void confirm()} disabled={busy||!name.trim()}>保存名称</button></div>
    </Dialog>}
  </>
}
