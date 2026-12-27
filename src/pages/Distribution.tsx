import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookOpen,ChevronRight,Download,FilePenLine,LockKeyhole,Shuffle} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {ChapterSelect,Pager,Subjects,useSubjectFilter} from '../ui/Filters'
import {Loading,Dialog,Crumbs,PageHead,Segments,QLink,Empty,cx} from '../ui/Kit'
import {LocalMissing} from '../ui/Bank'
import {currentYear,kinds,names,subjectName,type Question,type Subject} from '../core/model'
import {chapterName} from '../core/chapters'
import {pointsSum,sample} from '../core/run'
import {download} from '../core/review'
import {amount,distribution,exportDistribution,type Metric,type Horizon} from '../core/distribution'

const ranges=[['5','近 5 年'],['10','近 10 年'],['all','1997 起']] as const
const units=[['score','分值'],['count','题量']] as const
const types=['choice','fill','written'] as const
const levels=[1,2,3,4,5]
type Pick={items:Question[],title:string,link?:string,year?:number}
function Details({value,close}:{value:Pick,close:()=>void}){
  const {h,train}=useRoom()
  const {items,title,link,year}=value
  const [page,move]=useState(1)
  const [preview,show]=useState(items.length<5)
  const size=7
  const part=items.slice((page-1)*size,page*size)
  const begin=(all:boolean)=>void train(all?items:sample(items,10,h.used),title+' · 真题')
  return <Dialog wide title={title} close={close} cls="heat-detail">
    <div className="between wrap heat-chooser">
      <span className="sub">{items.length} 题　{pointsSum(items)} 分　已练 {items.filter(q=>h.used.has(q.id)).length} 题</span>
      <div className="actions">
        {link&&<Link className="btn small" to={link}><BookOpen/>读讲义</Link>}
        {year&&<Link className="btn small" to={'/paper/'+year}>打开原卷<ArrowRight/></Link>}
        {items.length>10&&<button className="btn small" onClick={()=>begin(false)}><Shuffle/>随机练 10 题</button>}
        {items.length<=100&&<button className="btn small primary" onClick={()=>begin(true)}><FilePenLine/>顺序练 {items.length} 题</button>}
      </div>
    </div>
    <div className="heat-choices between wrap">
      <label className="check-line"><input type="checkbox" checked={preview} onChange={()=>show(!preview)}/>预览题面</label>
      <Pager total={items.length} page={page} size={size} onPage={i=>move(i)} noun="题"/>
    </div>
    <div className="heat-items" key={page}>{part.map(q=><QLink key={q.id} q={q} preview={preview}/>)}</div>
  </Dialog>
}
export default function Distribution(){
  const {data,loading,t,h}=useRoom()
  const f=useSubjectFilter()
  const get=(s:string)=>f.params.get(s)
  const mode:Metric=get('by')==='count'?'count':'score'
  const years:Horizon=ranges.find(([n])=>n===get('years'))?.[0]??'10'
  const kind=types.find(k=>k===get('kind'))??''
  const recall=get('recall')==='1'
  const byAmount=get('sort')==='amount'
  const query={subject:f.subject,chapter:f.chapter,years,kind,recall} as const
  const d=distribution(data,query)
  const field=mode==='count'?'题':'分'
  const unit=mode==='count'?'题量':'分值'
  const [pick,setPick]=useState<Pick>()
  const end=currentYear-1
  const label=f.chapter?chapterName(f.chapter):f.subject?subjectName(f.subject,t):'全卷'
  const caption=[names[t],label,kind?kinds[kind]:'',d.from+'–'+end,recall?'含回忆版':''].filter(Boolean).join(' · ')
  const largest=Math.max(1,...d.rows.flatMap(r=>r.cells.map(items=>amount(items,mode))))
  const peak=Math.max(1,...d.rows.map(r=>amount(r.items,mode)))
  const total=amount(d.qs,mode)
  const rows=byAmount?[...d.rows].sort((a,b)=>amount(b.items,mode)-amount(a.items,mode)||b.hits-a.hits):d.rows
  const subName=(s:Subject)=>s==='p'?'概率统计':subjectName(s,t)
  const displayYear=(year:number)=>year===currentYear?year+' 回忆版':year+' 年'
  const cell=({items,title,link,year}:Pick,top=false)=>{
    const value=amount(items,mode)
    if(!value)return <span className="zero-cell" aria-label="0">·</span>
    const summary=title+' · '+items.length+' 题 · '+pointsSum(items)+' 分'
    const level=Math.ceil(value/largest*5)
    return <button className={cx('heat-action',!top&&'heat-'+level)} aria-label={summary} title={summary}
      onClick={()=>setPick({items,title,link,year})}>{value}</button>
  }
  const ready=pick?.items.every(q=>q.paper?.track===t&&!data.reserved.includes(q.paper.year)&&!data.holds.has(q.id)&&data.byId.has(q.id))
  return <>
    <Crumbs items={[['历年真题','/papers'],'考点分布']}/>
    <PageHead title="真题考点分布" sub={names[t]+' · 按主考点统计，每题只计一次。点章节拆开看考点，点数字查看对应真题。'}>
      {!!d.qs.length&&<button className="btn" onClick={()=>download(caption+' · '+unit+'.csv',exportDistribution(d,mode,caption),'text/csv')}><Download/>导出表格</button>}
      <Link className="btn" to="/practice?source=annual">按考点练习<ArrowRight/></Link>
    </PageHead>
    {loading?<Loading/>:!data.hasPapers?<LocalMissing/>:<div className="heat-view">
      <section className="surface heat-panel">
        <div className="between wrap">
          <Subjects f={f}/>
          <div className="actions">
            <ChapterSelect f={f}/>
            <select aria-label="题型" value={kind} onChange={e=>f.set({kind:e.target.value})}>
              <option value="">全部题型</option>
              {types.map(k=><option key={k} value={k}>{kinds[k]}</option>)}
            </select>
          </div>
        </div>
        <div className="between wrap">
          <div className="actions">
            <Segments value={years} options={ranges} label="统计时段" onChange={v=>f.set({years:v})}/>
            <label className="check-line"><input type="checkbox" checked={recall} onChange={()=>f.set({recall:recall?'':'1'})}/>另计 {currentYear} 回忆版</label>
          </div>
          <div className="actions">
            <select aria-label="排序" value={byAmount?'amount':''} onChange={e=>f.set({sort:e.target.value})}>
              <option value="">目录顺序</option><option value="amount">按{unit}从高到低</option>
            </select>
            <Segments value={mode} options={units} label="统计指标" onChange={v=>f.set({by:v})}/>
          </div>
        </div>
      </section>
      <div className="between wrap heat-brief">
        <div className="actions">
          <strong>{d.from}–{end}{recall?' + '+currentYear+' 回忆版':''}</strong>
          <span>{d.years.length} 套　{d.qs.length} 题　{pointsSum(d.qs)} 分</span>
          {d.locked>0&&<Link className="text-link amber" to="/papers"><LockKeyhole/>{d.locked} 套已保留</Link>}
          {d.omitted>0&&<span className="meta">已略去 {d.omitted} 道旧纲或存疑题</span>}
        </div>
        {!!d.qs.length&&<div className="heat-legend meta" aria-label={'颜色由浅到深，最大值 '+largest+' '+field}>
          <span>0</span><i/>{levels.map(n=><i className={'heat-'+n} key={n}/>)}<span>{largest} {field}</span>
        </div>}
      </div>
      {!d.qs.length?<div className="surface"><Empty title="当前范围内没有可统计的真题">
        <p>可扩大年份范围、切换题型或调整保留年份。</p><Link to="/papers" className="btn">管理年份</Link>
      </Empty></div>:<>
        {f.chapter&&<div className="between wrap heat-section">
          <div className="actions"><button className="text-link" onClick={()=>f.setChapter('')}>返回章节</button><ChevronRight/><h2>{label}</h2></div>
          <Link to={'/chapter/'+f.chapter} className="text-link accent">本章讲义<ArrowRight/></Link>
        </div>}
        <div className="surface heat-shell" key={years+f.chapter+f.subject+String(recall)} tabIndex={0} role="region" aria-label="可横向滚动的考点分布表">
          <table className="heat-table">
            <caption className="sr-only">{caption} · 真题{unit}分布</caption>
            <thead><tr>
              <th scope="col">{f.chapter?'主考点':'章节'}<span className="heat-subtitle"> / 出现年数</span></th>
              <th scope="col">合计<small>（{field}）</small></th>
              {d.years.map(y=><th scope="col" key={y}><Link className={cx(y===currentYear&&'amber')} to={'/paper/'+y} title={displayYear(y)+'试卷'}>{y}{y===currentYear&&'*'}</Link></th>)}
              <th scope="col">已练 / 题量</th>
            </tr></thead>
            <tbody>{rows.map(r=>{
              const link=(f.chapter?'/topic/':'/chapter/')+r.id
              const used=r.items.filter(q=>h.used.has(q.id)).length
              return <tr key={r.id}>
                <th scope="row">
                  <div className="heat-heading">
                    {!f.subject&&<span className={'heat-spot '+r.subject} title={subName(r.subject)} aria-label={subName(r.subject)}/>}
                    {f.chapter?<Link to={link}>{r.title}</Link>:<button onClick={()=>f.setChapter(r.id)}>{r.title}<ChevronRight/></button>}
                    <span>{r.hits}<small> 年</small></span>
                  </div>
                </th>
                <td className="heat-total">
                  {cell({title:r.title,items:r.items,link},true)}
                  <i style={{width:amount(r.items,mode)/peak*90+'%'}}/>
                </td>
                {r.cells.map((items,i)=><td key={d.years[i]}>{cell({title:displayYear(d.years[i])+' · '+r.title,items,year:d.years[i],link})}</td>)}
                <td className="heat-used">{r.items.length?<><b className={cx(used===r.items.length&&'mint')}>{used}</b> / {r.items.length}</>:'—'}</td>
              </tr>
            })}</tbody>
            <tfoot><tr><th scope="row">合计</th><td>{total}</td>
              {d.totals.map((items,i)=><td key={d.years[i]}>{cell({items,title:displayYear(d.years[i])+' · '+label,year:d.years[i]},true)}</td>)}
              <td>{d.qs.filter(q=>h.used.has(q.id)).length} / {d.qs.length}</td>
            </tr></tfoot>
          </table>
        </div>
        <div className="between wrap heat-tail">
          {!f.subject&&<div className="actions">{data.subjects.map(s=><button className="text-link" key={s} onClick={()=>f.setSubject(s)}>
            <span className={'heat-spot '+s}/>{subName(s)} {amount(d.qs.filter(q=>q.chapter.startsWith(s)),mode)} {field}</button>)}</div>}
          <span className="meta">“·” 表示该年没有以此为主的题目。专项练习另含相关考点题。</span>
        </div>
      </>}
      <p className="meta">1997–2002 年按原卷 100 分计，2003 年起按 150 分计。未纳入早年选题、旧纲题、存疑题、保留题与正在考试的同题。历年分布仅供安排复习时参考。</p>
    </div>}
    {pick&&ready&&<Details value={pick} close={()=>setPick(undefined)}/>}
  </>
}
