import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {ChevronDown,ChevronLeft,ChevronRight,Download,Eraser,Maximize2,PenLine,Plus,Redo2,Trash2,Undo2} from 'lucide-react'
import {nextPad,savePad,inkSize,padKey,maxPages,maxPageSize,type Pad,type PadAddress,type Pen} from '../core/pads'
import {db} from '../core/store'
import {useRoom} from './Room'
import {cx,Dialog} from './Kit'
import {PadCanvas,downloadPage} from './PadCanvas'
import '../styles/scratch.css'

type Props={qid:string,run?:string,readonly:boolean,onPaper:boolean,paper:()=>void,problem:ReactNode}
export function Scratch(props:Props){
  const {t}=useRoom()
  const key=padKey(t,props.qid,props.run)
  return <Drawer {...props} key={key} address={{track:t,qid:props.qid,run:props.run}}/>
}
function Drawer(props:Props&{address:PadAddress}){
  const {address,readonly}=props
  const key=padKey(address.track,address.qid,address.run)
  const stored=useLiveQuery(async()=>(await db.pads.get(key))??null,[key])
  const [open,show]=useState(false)
  const [danger,warn]=useState(false)
  const ink=!!stored?.pages.some(page=>page.length)
  if(readonly&&!ink&&!open)return null
  return <div className="scratch">
    <button className="scratch-toggle" disabled={stored===undefined||danger&&open} onClick={()=>show(!open)} aria-expanded={open}>
      <PenLine/><span>{open?'收起演算':readonly?'查看本次演算':'演算草稿'}</span>
      {ink&&<small>{stored!.pages.length} 页</small>}<ChevronDown className={cx(open&&'flip')}/>
    </button>
    {open&&stored!==undefined&&<Editor {...props} stored={stored} warn={warn}/>}
  </div>
}

type Step={at:number,prev:string[],next:string[]}
const pens=[['k','黑笔'],['b','蓝笔'],['r','红笔'],['e','橡皮擦']] as const
function Editor({address,readonly,onPaper,paper,stored,warn,problem}:Props&{address:PadAddress,stored:Pad|null,warn:(v:boolean)=>void}){
  const {message}=useRoom()
  const [pages,render]=useState<string[][]>(stored?.pages??[[]])
  const [at,go]=useState(0),[tool,choose]=useState<Pen>('k')
  const [penOnly,filter]=useState(false),[large,expand]=useState(false)
  const [problemOpen,reveal]=useState(false)
  const [status,indicate]=useState<'saving'|'saved'|'failed'>('saved')
  const [reason,explain]=useState('')
  const previous=useRef<Step[]>([]),future=useRef<Step[]>([])
  const ver=useRef(stored?.revision),pending=useRef(0),failed=useRef(false)
  const current=useRef(pages)
  const strokes=pages[at],empty=!pages.some(page=>page.length)
  const blocked=status==='failed'||readonly
  useEffect(()=>{
    if(status==='saved')return
    const prevent=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',prevent)
    return ()=>window.removeEventListener('beforeunload',prevent)
  },[status])
  const reload=()=>{
    const rows=stored?.pages??[[]]
    previous.current=[];future.current=[];failed.current=false
    ver.current=stored?.revision;current.current=rows
    render(rows);go(0);indicate('saved');warn(false);explain('')
  }
  const persist=(rows:string[][])=>{
    current.current=rows;render(rows)
    const item=nextPad(address,rows)
    const expected=ver.current
    ver.current=item.revision;pending.current++;indicate('saving')
    // Start the write in the pointer-up event, before any navigation/submit.
    // IndexedDB serializes overlapping transactions. A moved revision aborts
    // the chain instead of silently overwriting another tab's strokes.
    void savePad(db,item,expected).catch(e=>{
      if(!failed.current){
        const text=e instanceof Error?e.message:'请检查存储空间。'
        failed.current=true;warn(true);indicate('failed');explain(text)
        message('演算未保存。'+text,true)
      }
    }).finally(()=>{
      pending.current--
      if(!pending.current&&!failed.current)indicate('saved')
    })
  }
  const setPage=(index:number,rows:string[])=>{
    const result=current.current.slice()
    result[index]=rows
    go(index);persist(result)
  }
  const change=(line?:string)=>{
    if(blocked||failed.current)return
    const prev=current.current[at]
    const next=line?[...prev,line]:[]
    if(inkSize(next)>maxPageSize||next.length>4000){
      message('这一页已满，最后一笔未保存。请新开一页。',true)
      const rows=current.current.slice();rows[at]=prev.slice();current.current=rows;render(rows)
      return
    }
    previous.current=[...previous.current.slice(-99),{at,prev,next}]
    future.current=[];setPage(at,next)
  }
  const undo=(forward=false)=>{
    if(blocked)return
    const step=(forward?future:previous).current.pop()
    if(!step)return
    const to=forward?previous:future
    to.current.push(step)
    setPage(step.at,forward?step.next:step.prev)
  }
  const add=()=>{
    if(blocked||pages.length>=maxPages)return
    go(pages.length);persist([...pages,[]])
  }
  const sheet=<div className="scratch-body">
    {!readonly&&<div className="scratch-bar">
      <div className="scratch-tools" role="group" aria-label="演算工具">
        {pens.map(([id,label])=><button className="icon" key={id} aria-label={label} title={label} data-pen={id}
          disabled={blocked} aria-pressed={tool===id} onClick={()=>choose(id)}>{id==='e'?<Eraser/>:<i/>}</button>)}
        <span className="scratch-sep"/>
        <button className="icon" disabled={blocked||!previous.current.length} onClick={()=>undo()} title="撤销" aria-label="撤销演算"><Undo2/></button>
        <button className="icon" disabled={blocked||!future.current.length} onClick={()=>undo(true)} title="恢复" aria-label="恢复演算"><Redo2/></button>
        <button className="icon" disabled={blocked||!strokes.length} onClick={()=>change()} title="清空本页，可撤销" aria-label="清空本页演算"><Trash2/></button>
      </div>
      <label className="check-line"><input type="checkbox" checked={penOnly} onChange={e=>filter(e.target.checked)}/>忽略手指</label>
    </div>}
    <PadCanvas strokes={strokes} tool={tool} readonly={blocked} penOnly={penOnly} commit={change}/>
    <div className="scratch-bar scratch-bottom">
      <div className="scratch-tools">
        <button className="icon" aria-label="上页草稿" disabled={!at} onClick={()=>go(at-1)}><ChevronLeft/></button>
        <span className="meta">{at+1} / {pages.length}</span>
        <button className="icon" aria-label="下页草稿" disabled={at>=pages.length-1} onClick={()=>go(at+1)}><ChevronRight/></button>
        {!readonly&&<button className="text-link" disabled={blocked||pages.length>=maxPages} onClick={add}><Plus/>加页</button>}
      </div>
      <div className="scratch-tools">
        <button className="icon" disabled={!strokes.length} aria-label="下载本页演算" title="下载本页 PNG" onClick={()=>downloadPage(strokes,at)}><Download/></button>
        {!large&&<button className="text-link" onClick={()=>expand(true)}><Maximize2/>放大</button>}
      </div>
    </div>
    {status==='failed'?<div className="info-copy amber" role="alert">未保存。{reason} <button className="text-link" onClick={reload}>读取已存草稿</button></div>:
      !readonly&&<div className="scratch-note"><small>{status==='saving'?'保存中…':empty?'可用鼠标、手写笔或手指':'已存入此浏览器'} · 演算不会自动计分</small>
        {!empty&&<button type="button" className="text-link accent" aria-pressed={onPaper} onClick={paper}>{onPaper?'已选作答后自评':'用演算自评'}</button>}
      </div>}
  </div>
  return large?<Dialog title={readonly?'本次演算':'演算草稿'} close={()=>expand(false)} wide cls="scratch-large">
    <details className="scratch-question" open={problemOpen} onToggle={e=>reveal(e.currentTarget.open)}>
      <summary>对照题面</summary>{problemOpen&&<div>{problem}</div>}
    </details>
    {sheet}
  </Dialog>:sheet
}
