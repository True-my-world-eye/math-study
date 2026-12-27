import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,Check,ChevronRight,Clock3,Flag,Grid3X3,Keyboard,Printer} from 'lucide-react'
import {Dialog,cx} from './Kit'
import {useRoom} from './Room'
import {answered,complete,duration,scored,practiceMode,type Operation,type Run,type Item} from '../core/run'
import {isPick,lettersFor} from './Exercise'
import {kinds} from '../core/model'

export function Duration({r}:{r:Run}){
  const [now,update]=useState(Date.now)
  useEffect(()=>{
    if(r.handed)return
    const timer=window.setInterval(()=>update(Date.now()),500)
    return ()=>window.clearInterval(timer)
  },[r.handed])
  const rest=!!r.deadline&&!r.handed
  const seconds=rest?Math.ceil((r.deadline!-now)/1000):((r.handed??now)-r.created)/1000
  return <span className={cx('clock',rest&&seconds<900&&'amber',rest&&seconds<300&&'red')}><Clock3/><span>{rest?'剩余':'用时'}</span><b>{duration(seconds,true)}</b></span>
}
export const itemLabel=(i:Item)=>scored(i)?complete(i)?'全对':i.earned?'部分得分':'未得分':i.openedAt?'待自评':answered(i)?'已作答':'未答'
export const itemStyle=(i:Item)=>scored(i)?complete(i)?'ok':'lost':i.openedAt?'pending':answered(i)?'answered':''
export type Apply=(ops:Operation|Operation[],expected?:Item[])=>Promise<Run|undefined>
export function AnswerCard({r,go,quick,finish}:{r:Run,go:(index:number)=>void,quick:()=>void,finish:()=>void}){
  const {data}=useRoom()
  const left=r.items.filter(i=>!answered(i)&&!i.openedAt).length
  const marked=r.items.filter(i=>i.flag).length
  const report=r.state==='done'
  const grading=r.state==='grading'
  const active=r.state==='active'
  const practice=practiceMode(r.mode)
  const all=r.items.length
  const unscored=r.items.filter(i=>i.openedAt!==undefined&&!scored(i)).length
  const count=active?r.items.filter(i=>answered(i)||!!i.openedAt).length:all-unscored
  const subtitle=active?count+' / '+all+' 已答':count+' / '+all+' 已评'
  return <>
    <div className="between card-title"><h3 className="row"><Grid3X3/>答题卡</h3><span className="meta">{subtitle}</span></div>
    <div className="read-bar"><span style={{width:count*100/all+'%'}}/></div>
    <div className="card-grid" aria-label="题号列表">{r.items.map((v,j)=>{
      const q=data.byId.get(v.qid)!
      const text='第 '+(j+1)+' 题 · '+kinds[q.kind]+' · '+itemLabel(v)+(v.flag?' · 已标记':'')
      return <button key={v.qid} type="button" aria-current={r.cursor===j?'step':undefined} title={text} aria-label={text} className={cx('card-square',itemStyle(v))} onClick={()=>go(j)}>{j+1}{v.flag&&<Flag/>}</button>
    })}</div>
    <div className="card-signs">
      {active&&<><span><i/>未答 {left}</span><span><i className="answered"/>已答</span></>}
      {(!active||practice)&&<><span><i className="ok"/>全对</span><span><i className="lost"/>失分</span>{!!unscored&&<span><i className="pending"/>待评 {unscored}</span>}</>}
      <span><Flag/>标记 {marked}</span>
    </div>
    {marked>0&&<button className="text-link next-flag" onClick={()=>{const j=r.items.findIndex((i,k)=>i.flag&&k>r.cursor);go(j<0?r.items.findIndex(i=>i.flag):j)}}>跳到标记题<ChevronRight/></button>}
    {grading&&unscored>0&&<button className="btn primary block" onClick={()=>go(r.items.findIndex(i=>!scored(i)))}>定位待自评题<ArrowRight/></button>}
    {active&&<button className="btn block" onClick={quick}><Keyboard/>批量录入答案</button>}
    <button className={cx('btn block',!grading&&'primary')} onClick={finish}>{report?'查看成绩单':active?practice?'结束练习':'交卷':'查看评分进度'}<ArrowRight/></button>
    <div className="answer-print">
      <Link target="_blank" rel="noreferrer" className="text-link" to={'/print/'+r.id+'/paper'}><Printer/>题册</Link>
      <Link target="_blank" rel="noreferrer" className="text-link" to={'/print/'+r.id+'/sheet'}>答题卡</Link>
      {!active&&<Link target="_blank" rel="noreferrer" className="text-link" to={'/print/'+r.id+'/answers'}>解析</Link>}
    </div>
  </>
}
export function QuickInput({r,apply,close}:{r:Run,apply:Apply,close:()=>void}){
  const {data}=useRoom()
  const [base]=useState(r.items)
  const [rows,change]=useState(base)
  const [s,set]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false)
  const picks=base.map((i,index)=>[index,i] as const).filter(([,i])=>isPick(data.byId.get(i.qid)!)&&!i.openedAt)
  const patch=(j:number,v:Partial<Item>)=>change(a=>a.map((it,index)=>index===j?{...it,...v}:it))
  const parse=()=>{
    const str=s.normalize('NFKC').toUpperCase().replace(/[\s,，、;；|]/g,'')
    if(str.length!==picks.length){fail('请填 '+picks.length+' 位选择，缺答保留位置用短横线。');return}
    if(picks.some(([,i],k)=>str[k]!=='-'&&!lettersFor(data.byId.get(i.qid)!).includes(str[k]))){fail('选择题只接受 A 至 D，判断题使用 A 或 B。');return}
    const next=rows.slice()
    picks.forEach(([j],k)=>{if(str[k]!=='-')next[j]={...next[j],response:str[k],paperWork:false}})
    change(next);set('');fail('')
  }
  const save=async()=>{
    if(busy)return
    if(s.trim()){fail('请先把连续答案填入下表，或清空连续输入框。');return}
    const ops:Operation[]=[]
    for(const [j,i] of rows.entries()){
      const old=base[j],live=r.items[j]
      if(old.openedAt)continue
      if(old.response===i.response&&!!old.paperWork===!!i.paperWork)continue
      if(live.openedAt||live.response!==old.response||!!live.paperWork!==!!old.paperWork){fail('其他页面已更新第 '+(j+1)+' 题，请退出后重新核对。');return}
      if(old.response!==i.response)ops.push({type:'answer',index:j,value:i.response})
      if(!!old.paperWork!==!!i.paperWork)ops.push({type:'paperWork',index:j})
    }
    lock(true)
    if(!ops.length||await apply(ops,base))close()
    else fail('批量作答未写入。请关闭窗口，核对其他页面的修改或本机存储状态。')
    lock(false)
  }
  return <Dialog title="批量录入答案" close={close} cls="quick-modal">
    <div className="quick-panel">
      {picks.length>0&&<>
        <p className="sub">按题序连续录入 {picks.length} 道未核对的选择或判断题，短横线表示保留原状。</p>
        <div className="row"><input aria-label="连续输入选择题答案" data-focus value={s} onChange={e=>{set(e.target.value);fail('')}} placeholder="例如 AC--B" maxLength={400} onKeyDown={e=>{if(e.key==='Enter')parse()}}/><button className="btn" disabled={!s.trim()} onClick={parse}>填入下表</button></div>
      </>}
      {error&&<p role="alert" className="red smalltext">{error}</p>}
      <button className="text-link accent" onClick={()=>change(a=>a.map(i=>!isPick(data.byId.get(i.qid)!)&&!i.openedAt&&!i.response.trim()?{...i,paperWork:true}:i))}><Check/>将未填的填空与解答题标为纸上作答</button>
    </div>
    <div className="batch-rows">{rows.map((i,j)=>{
      const q=data.byId.get(i.qid)!
      return <div className="batch-row" key={i.qid}>
        <span className="num">{j+1}</span><span className="meta">{kinds[q.kind]}</span>
        {i.openedAt?<span className="mint">已核对</span>:<>
          {isPick(q)?<div className="batch-choices">{lettersFor(q).map(a=><button key={a} aria-label={'第 '+(j+1)+' 题 '+a} aria-pressed={i.response===a} onClick={()=>patch(j,{response:i.response===a?'':a,paperWork:false})}>{a}</button>)}</div>:
          <input className="batch-fill" value={i.response} maxLength={q.kind==='written'?5000:500} aria-label={'第 '+(j+1)+' 题答案'} disabled={i.paperWork} onChange={e=>patch(j,{response:e.target.value})} placeholder="答案或主要结论"/>}
          <label className="check-line"><input type="checkbox" aria-label={'第 '+(j+1)+' 题纸上作答'} checked={!!i.paperWork} onChange={()=>patch(j,{paperWork:!i.paperWork})}/>纸上</label>
        </>}
      </div>
    })}</div>
    <div className="modal-foot"><span className="meta push">已答 {rows.filter(answered).length} / {rows.length}</span><button className="btn" onClick={close}>取消</button><button className="btn primary" disabled={busy} onClick={()=>void save()}>保存作答</button></div>
  </Dialog>
}
