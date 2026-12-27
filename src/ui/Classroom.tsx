import {useState,useRef} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,Check,ChevronDown,CornerDownRight,RotateCcw,X} from 'lucide-react'
import {checksUrl,classroomLink,quizLink,readingOf} from '../core/classroom'
import {calendarLabel,checkProgress,checked,laneName,optionOrder,probeFor,recordCheck} from '../core/checks'
import {localDay,type CheckLane} from '../core/history'
import type {Probe,Reading} from '../core/teaching'
import {db} from '../core/store'
import {titleOf} from '../core/library'
import {cx,Segments} from './Kit'
import {useRoom} from './Room'
import {Rich} from './Math'
import {Illustration} from './explain/Illustration'
import {mapLink} from '../core/map-url'
import {bridgeList} from '../core/bridge'
import {foundationUrl} from '../core/foundations'

export function Decision({reading,initial=false,order=[0,1,2],onPick}:{reading:Probe,initial?:boolean,order?:number[],onPick?:(v:number)=>void}){
  const [picked,choose]=useState(-1)
  const [explain,all]=useState(initial)
  const {ask,choices}=reading
  const current=choices[picked]
  return <div className="quick-question">
    <p className="quick-ask"><Rich s={ask}/></p>
    <div className="quick-options" role="group" aria-label="选一项并核对理由">
      {order.map((i,index)=>{
        const c=choices[i],pickedThis=picked===i
        const reveal=explain||pickedThis
        return <div key={i} className={cx('quick-choice',reveal&&(c.correct?'is-true':'is-false'),pickedThis&&'is-picked')}>
          <button type="button" onClick={()=>{choose(i);onPick?.(i)}} aria-pressed={pickedThis}>
            <span>{'ABC'[index]}</span>
            <span><Rich s={c.text}/></span>
            {reveal&&(c.correct?<Check aria-label="正确"/>:<X aria-label="未选对"/>)}
          </button>
          {reveal&&<div className="quick-feedback">
            <CornerDownRight/><div><p><Rich s={c.why}/></p>
              {c.back&&<Link className="text-link accent" to={classroomLink(c.back)}>回看「{titleOf(c.back)}」<ArrowUpRight/></Link>}
            </div>
          </div>}
        </div>
      })}
    </div>
    <div className="actions quick-foot">
      <span aria-live="polite" className={cx('meta',current&&(current.correct?'mint':'amber'))}>
        {explain?'已展开三项理由':!current?'不计分，可反复试':current.correct?'选对了':'换个思路再选一次'}
      </span>
      {(current||explain)&&<button className="text-link" onClick={()=>{choose(-1);all(false)}}><RotateCcw/>再想一次</button>}
      <button className="text-link accent" aria-expanded={explain} onClick={()=>{if(!explain)onPick?.(-1);all(!explain)}}>{explain?'收起辨析':'比较三个选项'}<ChevronDown className={cx(explain&&'flip')}/></button>
    </div>
  </div>
}

export const laneLabels=[['basic','辨析题'],['variant','换个问法']] as const
export const outcomeLabel={blank:'未试',ok:'首答正确',read:'先看解析',miss:'首答需回看'}
export function CheckView({id,reading,lane,ready}:{id:string,reading:Reading,lane:CheckLane,ready?:(value:number)=>void}){
  const {t,note,report,loaded}=useRoom()
  const [order]=useState(()=>optionOrder(reading.stamp,lane,localDay(Date.now())))
  const [saving,setSaving]=useState<'idle'|'saving'|'saved'|'error'>('idle')
  const first=useRef<{value:number,day:string}>(null)
  const log=note('check',id)?.checks
  const progress=checkProgress(reading,log)
  const saved=progress.tried?.[lane]
  const lastResult=checked(reading,lane,saved)
  async function store(){
    const picked=first.current
    if(!picked)return
    setSaving('saving')
    try{
      if(saved===undefined)await recordCheck(db,t,id,lane,picked.value,picked.day,log?.stamp)
      setSaving('saved')
      ready?.(picked.value)
    }catch(e){report(e);setSaving('error')}
  }
  const respond=(value:number)=>{
    if(first.current)return
    first.current={value,day:localDay(Date.now())}
    void store()
  }
  if(!loaded)return <p className="meta">正在读取记录…</p>
  return <div className="check-view">
    <Decision reading={probeFor(reading,lane)} order={order} onPick={respond}/>
    <div className="actions check-record">
      <span role="status" className={cx('meta',lastResult==='ok'?'mint':lastResult!=='blank'&&'amber')}>
        {saving==='error'?'首答未保存':saving==='saving'?'保存中…':saved!==undefined?
          '今日'+outcomeLabel[lastResult]+(progress.next?' · '+calendarLabel(progress.next)+' 复习':''):
          '每题每天只记首答，先看解析会记作看过。'}
      </span>
      {saving==='error'&&<button type="button" onClick={()=>void store()} className="text-link accent">重试保存</button>}
      {!ready&&<Link className="text-link" to={checksUrl(id)}>概念复习记录<ArrowUpRight/></Link>}
    </div>
  </div>
}

export function Concept({id,chapter,guided=false}:{id:string,chapter:string,guided?:boolean}){
  const mode=guided?'&course=1':''
  const reading=readingOf(id)
  if(!reading)return null
  const bridges=bridgeList.filter(v=>v.links.includes(id))
  return <section className="concept">
    <h2><Rich s={reading.title}/></h2>
    {reading.body.map((s,i)=><p key={i}><Rich s={s}/></p>)}
    <section className="example-figure"><Illustration chapter={chapter} id={id}/></section>
    <div className="actions figure-shortcuts">
      <Link to={'/study/figures?chapter='+chapter+'&at='+id} className="text-link accent">本章图解<ArrowUpRight/></Link>
      <Link to={mapLink(id)} className="text-link">先修地图<ArrowUpRight/></Link>
      <Link to={quizLink(id)+mode} className="text-link">辨析题</Link>
      <Link to={'/topic/'+id+'?section=example'+mode} className="text-link">例题</Link>
      <Link to={'/topic/'+id+'?section=tasks'+mode} className="text-link">练习与真题</Link>
    </div>
    {reading.needs.length>0&&<div className="actions needs">
      <span>先修回顾</span>
      {reading.needs.map(k=><Link className="text-link" key={k} to={classroomLink(k)}>{titleOf(k)}<ArrowUpRight/></Link>)}
    </div>}
    {bridges.length>0&&<div className="actions needs">
      <span>预备课</span>
      {bridges.map(v=><Link className="text-link" key={v.id} to={foundationUrl(v.id)}>{v.title}<ArrowUpRight/></Link>)}
    </div>}
  </section>
}
export function CheckConcept({id,section,full,variant=false}:{id:string,section:string|null,full:boolean,variant?:boolean}){
  const reading=readingOf(id)
  const [open,set]=useState(full||section==='check')
  const [lane,select]=useState<CheckLane>(variant?'variant':'basic')
  const {note,t}=useRoom()
  if(!reading)return null
  const p=checkProgress(reading,note('check',id)?.checks)
  const alternate=!!reading.alternate
  return <section className="concept-test">
    <button type="button" className="test-head" aria-expanded={open} onClick={()=>set(!open)}>
      <span>随手辨一辨</span><span>{open?'收起问题':alternate?'试两题':'试一题'}<ChevronDown className={cx(open&&'flip')}/></span>
    </button>
    {open?<>{alternate&&<div className="check-lane between wrap">
        <Segments label="切换概念题" options={laneLabels} value={lane} onChange={select}/>
        {p.latest&&<span className="meta">{p.due?'已到期 · ':''}建议练{laneName[p.suggest]}题</span>}
      </div>}
      <CheckView id={id} lane={alternate?lane:'basic'} reading={reading} key={[t,id,lane,reading.stamp].join(':')}/>
    </>:<p className="test-teaser"><Rich s={reading.ask}/></p>}
  </section>
}
