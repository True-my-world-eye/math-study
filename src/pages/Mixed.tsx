import {useEffect} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {ArrowLeft,ArrowRight,BookOpen,CheckCircle2,ChevronRight} from 'lucide-react'
import {agendaUrl,labels,nextText,resultOf,type Mix,type Schedule,type ShortTask} from '../core/agenda'
import {laneName} from '../core/checks'
import {chapterName} from '../core/chapters'
import {names} from '../core/model'
import {solutionLink} from '../core/atlas'
import {useRoom} from '../ui/Room'
import {cx,PageHead,ReadingSize,Star} from '../ui/Kit'
import {CheckView} from '../ui/Classroom'
import {FormulaFace} from '../ui/FormulaFace'
import {Drill} from './Corrections'
import ChangeTask from './ChangeTask'
import {changeLink} from '../core/changes'
import StepTask from './StepTask'

function target(v:ShortTask){
  return v.kind==='change'?changeLink(v.id):v.kind==='step'?solutionLink(v.id,v.progress.card.at):
    v.kind==='formula'?'/formula/'+v.id:'/topic/'+v.id+'?section=concept'
}
function Content({v,prior}:{v:ShortTask,prior?:string}){
  const {data}=useRoom()
  switch(v.kind){
    case 'check':
      return <div className="surface pad mixed-check">
        <CheckView id={v.id} lane={v.lane} reading={v.row.reading}/>
      </div>
    case 'repair':
      return <Drill row={v.row} back={agendaUrl} embedded/>
    case 'change':
      return <ChangeTask q={v.q} embedded/>
    case 'step':
      return <StepTask q={v.q} embedded/>
    case 'formula':
      return <div className="surface pad flash-question">
        <FormulaFace v={data.topicsMap.get(v.id)!} expected={prior!}/>
      </div>
  }
}
export default function Mixed({s,mix,items}:{s:Schedule,mix:Mix,items:ShortTask[]}){
  const {search}=useLocation(),nav=useNavigate()
  const back=agendaUrl+search
  const go=(at:number)=>{
    window.scrollTo(0,0)
    nav(back,{replace:true,state:{agenda:{...mix,at}}})
  }
  const at=mix.at
  const next=at+1
  const v=items[at]
  const states=items.map((row,i)=>resultOf(row,mix.items[i]))
  const result=states[at]
  const total=items.length
  const finished=states.filter(Boolean).length
  const correct=states.filter(r=>r?.ok).length
  const missed=states.findIndex(r=>!r)
  useEffect(()=>{
    document.querySelector<HTMLElement>('.mixed-head')?.focus({preventScroll:true})
  },[at])
  if(!v)return <div className="mixed-summary">
    <PageHead title={'本组已练 '+finished+' / '+total+' 项'} sub={names[s.track]+' · 独立答对或记得 '+correct+' 项，需回看 '+(finished-correct)+' 项，跳过 '+(total-finished)+' 项。'}>
      {missed>=0&&<button className="btn primary" onClick={()=>go(missed)}>继续跳过的题<ArrowRight/></button>}
      <Link className="btn" to={back} replace>返回复习日历</Link>
    </PageHead>
    <p className="sub mixed-explain">概念、找错、小问和变式按今天的首答统计，公式按本组开始后的最新评价统计。原题成绩单独保留。</p>
    <div className="surface">{items.map((row,i)=>{
      const state=states[i]
      return <div className="mixed-line" key={row.key}>
        <div>
          <span className="meta">{labels[row.kind]} · {chapterName(row.chapter)}</span>
          <h3>{row.title}</h3>
          <span className={cx('meta',state&&(state.ok?'mint':'amber'))}>
            {state?state.label+' · '+nextText(row,s.today)+' 复习':'已跳过，未计入复习'}
          </span>
        </div>
        {state?<Link className="text-link" to={target(row)}>看讲解<ChevronRight/></Link>:
          <button className="btn small" onClick={()=>go(i)}>继续做</button>}
      </div>
    })}</div>
  </div>
  const title=v.kind==='check'?laneName[v.lane]+'题':labels[v.kind]
  return <div className={cx('mixed',(v.kind==='step'||v.kind==='change')&&'with-paper')} data-kind={v.kind}>
    <div className="between wrap mixed-return">
      <Link to={back} replace className="text-link"><ArrowLeft/>复习日历</Link>
      <div className="actions"><ReadingSize/>
        <Star kind={v.kind==='step'||v.kind==='change'?'question':v.kind==='formula'?'formula':'topic'} id={v.id}/>
      </div>
    </div>
    <div className="between wrap mixed-head" tabIndex={-1}>
      <h2>{names[s.track]} · {title}</h2>
      <span className="sub">第 {at+1} / {total} 项　已练 {finished} 项</span>
    </div>
    <div className="mix-bar" aria-label="混练进度">{items.map((item,i)=>
      <button key={item.key} type="button" aria-label={'第 '+(i+1)+' 项 · '+(states[i]?.label??'未完成')}
        className={cx(i===at&&'at',states[i]&&(states[i].ok?'yes':'miss'))}
        onClick={()=>go(i)} aria-current={i===at?'step':undefined}><i/></button>)}</div>
    <Content v={v} key={v.key} prior={mix.items[at].prior}/>
    <div className="mixed-foot between wrap">
      {result?<div className="actions">
        <span className={cx('sub',result.ok?'mint':'amber')} role="status"><CheckCircle2/>{result.label} · {nextText(v,s.today)} 复习</span>
        <Link className="text-link" to={target(v)}><BookOpen/>看讲解</Link>
      </div>:<span className="sub">{v.kind==='formula'?'评价后才算完成':v.kind==='change'?'核对后请自评，先看解法也会记录':'同日重选保留第一次判断'}</span>}
      <div className="actions">
        {at>0&&<button className="text-link" onClick={()=>go(at-1)}>上一项</button>}
        <button className={cx('btn mixed-next',!!result&&'primary')} onClick={()=>go(next)}>
          {next===total?result?'本组小结':'跳过并小结':!result?'暂时跳过':'下一项'}<ArrowRight/>
        </button>
      </div>
    </div>
  </div>
}
