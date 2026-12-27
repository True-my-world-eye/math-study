import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useLiveQuery} from 'dexie-react-hooks'
import {ArrowRight,Check,FolderOpen,FolderPlus} from 'lucide-react'
import {names} from '../core/model'
import {db} from '../core/store'
import {additionPlan,appendToSet,makeSet,ordered,type QuestionSet} from '../core/sets'
import {pointsSum,type Entry} from '../core/run'
import {useRoom} from './Room'
import {Dialog} from './Kit'

export function SetsLink({cls='btn'}:{cls?:string}){
  return <Link to="/sets" className={cls}><FolderOpen/>我的题单</Link>
}
type Options={items:Entry[],title:string,minutes?:number,disabled?:boolean,label?:string,cls?:string,addOnly?:boolean}
export function SaveSet({items,title,minutes=0,disabled,label='存为题单',cls='btn small',addOnly}:Options){
  const {t}=useRoom()
  const [sheet,show]=useState<{items:Entry[],title:string,minutes:number,track:number}>()
  return <>
    <button className={cls} disabled={disabled||!items.length} onClick={()=>show({items:ordered(items),title:title.slice(0,80),minutes,track:t})}><FolderPlus/>{label}</button>
    {sheet&&sheet.track===t&&<SaveDialog {...sheet} addOnly={addOnly} close={()=>show(undefined)}/>}
  </>
}
function SaveDialog({items,title,minutes=0,addOnly,close}:Options&{close:()=>void}){
  const {t,data,p,loading}=useRoom()
  const list=useLiveQuery(()=>db.sets.where('track').equals(t).reverse().sortBy('updated'),[t])
  const [name,edit]=useState(title),[target,choose]=useState<QuestionSet>()
  const [mode,select]=useState<'new'|'append'|'replace'>('new')
  const [saved,show]=useState<QuestionSet>()
  const [busy,lock]=useState(false),[error,warn]=useState('')
  const [accept,confirm]=useState(false)
  const append=mode==='append'&&target?additionPlan(target,items,data.byId,p.reserved,data.holds):null
  const revised=target&&list&&!list.some(s=>s.id===target.id&&s.updated===target.updated&&s.code===target.code)
  const warning=revised?'这份题单刚刚有变动，请重新选择。':append?.warning||error
  const replace=mode==='replace'&&target
  const blocked=busy||loading||!list||!name.trim()||!!replace&&!accept||!!revised||!!append?.warning
  const save=async()=>{
    if(blocked)return
    lock(true);warn('')
    try{
      show(append&&target?await appendToSet(db,t,target,items,data.byId)
        :await makeSet(db,t,name,items,minutes,data.byId,replace||undefined))
    }catch(e){warn((e as Error).message)}
    finally{lock(false)}
  }
  if(saved)return <Dialog title="题单已保存" close={close}>
    <div className="modal-copy stack"><h3 className="row mint"><Check/>{saved.title}</h3><p>{names[t]} · {append?'已追加 '+append.added+' 题，共 '+append.items.length:items.length} 题。以后可以从「我的题单」按原顺序重练，或单独练失分题。</p></div>
    <div className="modal-foot"><button className="btn" onClick={close}>留在本页</button><Link to={'/sets/'+saved.id} className="btn primary">查看题单<ArrowRight/></Link></div>
  </Dialog>
  return <Dialog title="保存固定题单" close={()=>!busy&&close()}>
    <div className="modal-copy stack">
      {!!(list?.length||target)&&<label className="stack">保存方式<select disabled={busy} value={target?mode+':'+target.id:''} onChange={e=>{
        const [action,id]=e.target.value.split(':')
        const next=list?.find(v=>v.id===id)
        select(next?(action==='append'?'append':'replace'):'new')
        choose(next);confirm(false);warn('');edit(next?.title??title)
      }}><option value="">新建一份题单</option>
        <optgroup label="保留原题，追加在末尾">{list?.map(s=><option key={s.id} value={'append:'+s.id}>追加到「{s.title}」</option>)}</optgroup>
        {!addOnly&&<optgroup label="整份替换">{list?.map(s=><option key={s.id} value={'replace:'+s.id}>更新「{s.title}」</option>)}</optgroup>}
      </select></label>}
      {append?<div className="stack" aria-live="polite">
        <p>{names[t]} · 原有 {append.initial} 题，追加 {append.added} 题{append.skipped?'，跳过 '+append.skipped+' 道重复题':''}。</p>
        {!append.warning&&<p>合计 {append.items.length} 题 · {pointsSum(append.items)} 分 · {append.minutes?append.minutes+' 分钟':'不限时'}。原题的顺序和分值保持不变。</p>}
      </div>:<>
        <label className="stack">题单名称<input data-focus maxLength={80} value={name} onChange={e=>edit(e.target.value)} disabled={busy}/></label>
        <p>{names[t]} · {items.length} 题 · {pointsSum(items)} 分 · {minutes?minutes+' 分钟':'不限时'}。固定每一道题、顺序和分值。重练时从空白卷开始。</p>
      </>}
      {replace&&<label className="check-line amber"><input type="checkbox" checked={accept} onChange={e=>confirm(e.target.checked)}/>替换「{replace.title}」原有题目。保留历次作答。</label>}
      {warning&&<p role="alert" className="amber">{warning}</p>}
    </div>
    <div className="modal-foot"><button className="btn" onClick={close} disabled={busy}>取消</button><button className="btn primary" onClick={()=>void save()} disabled={blocked}>{busy?'保存中…':append?'确认追加':replace?'确认更新':'保存题单'}</button></div>
  </Dialog>
}
