import {useState} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {Check,Copy,Link2,Ticket} from 'lucide-react'
import {Dialog} from './Kit'
import {useRoom} from './Room'
import {parseCode,paperCode} from '../core/exchange'
import {website} from '../core/edition'
import type {Run} from '../core/run'
export function Share({run,code,label='同卷码'}:{run?:Run,code?:string,label?:string}){
  const [open,show]=useState(false),[copied,set]=useState('')
  const {data}=useRoom()
  const text=code??(run?paperCode(run,data.byId):'')
  const path='/same/'+text
  const copy=async(what:'link'|'code')=>{
    try{await navigator.clipboard.writeText(what==='link'?location.origin+location.pathname+'#'+path:text);set(what)}
    catch{set('failed')}
  }
  return <>
    <button className="btn small" disabled={!text} onClick={()=>{show(true);set('')}}><Ticket/>{label}</button>
    {open&&<Dialog title="同一张卷，独立作答" close={()=>show(false)}>
      <div className="modal-copy stack">
        <p>同卷码包含卷种、题序、分值、模式、时长和版本校验值。在组卷页粘贴，就能核对题目版本并生成空白卷。双方的作答记录各自保存。</p>
        <textarea readOnly aria-label="同卷码" value={text} spellCheck="false" onFocus={e=>e.target.select()}/>
        <p className="meta">{website?'在同一站点打开链接可重建试卷，换站点时请直接使用同卷码。':'本机链接仅适用于当前设备或使用相同地址的复习室。跨设备请使用同卷码。'}</p>
        {text.includes('.u'+data.track+'-')&&<p className="amber">同卷码只记录自录题编号。换设备后请先在“我的题目”导入题目文件。</p>}
        {copied==='failed'&&<p className="amber">剪贴板不可用，请选中上面的文字复制。</p>}
      </div>
      <div className="modal-foot">
        <Link to={path} onClick={()=>show(false)} className="text-link">预览空白卷</Link><span className="push"/>
        <button className="btn small" onClick={()=>void copy('link')}>{copied==='link'?<Check/>:<Link2/>}{copied==='link'?'已复制':website?'复制本站链接':'复制本机链接'}</button>
        <button className="btn primary small" onClick={()=>void copy('code')}>{copied==='code'?<Check/>:<Copy/>}{copied==='code'?'已复制':'复制同卷码'}</button>
      </div>
    </Dialog>}
  </>
}
export function ImportCode(){
  const [open,show]=useState(false),[value,set]=useState(''),[error,fail]=useState('')
  const nav=useNavigate()
  const go=()=>{
    const code=value.trim().split('#/same/').at(-1)??''
    try{parseCode(code);show(false);nav('/same/'+code)}
    catch(e){fail((e as Error).message)}
  }
  return <>
    <button className="btn" onClick={()=>show(true)}><Ticket/>输入同卷码</button>
    {open&&<Dialog title="打开同卷" close={()=>show(false)}>
      <div className="modal-copy stack">
        <p>粘贴同卷码或复习室同卷链接，确认卷种与题量后再开始。</p>
        <textarea value={value} data-focus aria-label="输入同卷码" maxLength={11300} onChange={e=>{set(e.target.value);fail('')}} placeholder="m2.2.custom.…"/>
        {error&&<p className="red">{error}</p>}
      </div>
      <div className="modal-foot"><button className="btn" onClick={()=>show(false)}>取消</button><button className="btn primary" disabled={!value.trim()} onClick={go}>核对试卷</button></div>
    </Dialog>}
  </>
}
