import {useId,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ChevronUp,Delete,Keyboard,Undo2} from 'lucide-react'
import {mathKeys,moveField,type Field,type MathKey} from '../core/math-edit'
import {readNumber} from '../core/numeric'
import {MathTex} from './Math'

const labels:Partial<Record<MathKey,string>>={'⌫':'退格','√':'平方根','xⁿ':'乘方','|x|':'绝对值','π':'圆周率','e':'自然常数',
  '←':'光标左移','→':'光标右移','(':'成对括号',')':'右括号','撤销':'撤销上一次按键','ln':'自然对数','÷':'除','−':'减','+':'加','×':'乘','.':'小数点'}
const icons:Partial<Record<MathKey,typeof ArrowLeft>>={'⌫':Delete,'←':ArrowLeft,'→':ArrowRight,'撤销':Undo2}
type Options={
  value:string,disabled:boolean,onFocus:()=>void,onBlur:()=>void,onChange:(v:string)=>void
}
export function NumberEntry({value,disabled,onFocus,onBlur,onChange}:Options){
  const id=useId()
  const [expanded,expand]=useState(false)
  const [undos,setUndos]=useState<Field[]>([])
  const input=useRef<HTMLInputElement>(null)
  const cursor=useRef<Field|null>(null)
  const opened=expanded&&!disabled
  const n=disabled||!value.trim()?undefined:readNumber(value)
  function restore(){
    const el=input.current,desired=cursor.current
    if(!el||!desired||el.disabled||el.value!==desired.text)return
    el.focus({preventScroll:true})
    el.setSelectionRange(desired.start,desired.end)
    cursor.current=null
  }
  useLayoutEffect(restore,[value,expanded,disabled])
  const selection=(el:HTMLInputElement):Field=>({text:el.value,start:el.selectionStart??el.value.length,end:el.selectionEnd??el.value.length})
  const toggle=()=>{
    if(disabled||!input.current)return
    cursor.current=selection(input.current)
    if(!expanded)input.current.blur()
    expand(!expanded)
  }
  const press=(key:MathKey)=>{
    const el=input.current
    if(!el||disabled)return
    const prev=selection(el)
    if(prev.text!==value)return
    const next=key==='撤销'?undos.at(-1):moveField(prev,key)
    if(!next||next.text.length>500)return
    cursor.current=next
    if(prev.text===next.text){restore();return}
    setUndos(key==='撤销'?undos.slice(0,-1):[...undos.slice(-39),prev])
    onChange(next.text)
  }
  return <div className="number-entry" onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')e.stopPropagation()}}>
    <div className="number-label">
      <label htmlFor={id}>我的答案</label>
      {!disabled&&<button type="button" aria-expanded={opened} className="text-link" onClick={toggle}>
        {opened?<ChevronUp/>:<Keyboard/>}{opened?'收起键盘':'数学键盘'}
      </button>}
    </div>
    <input ref={input} id={id} type="text" value={value} autoComplete="off" autoCapitalize="off" spellCheck={false}
      aria-describedby={disabled?undefined:id+'-reading'} inputMode={opened?'none':'text'} maxLength={500} placeholder="例如 1/2、sqrt(2)、pi 或 ln(2)"
      disabled={disabled} onFocus={onFocus} onBlur={onBlur} onKeyDown={e=>{if(e.key==='Escape'&&opened){e.stopPropagation();toggle()}}}
      onChange={e=>{cursor.current=null;setUndos([]);onChange(e.target.value)}}/>
    {!disabled&&<div id={id+'-reading'} className={opened?'pad-readout':'free-readout'}>{n?<div className="number-preview">
      {n.formula&&/[^\d.]/.test(value)&&<span className="preview-math"><MathTex s={'\\displaystyle '+n.formula}/></span>}
      <p className="meta">识别结果约为 <b>{Number(n.value.toPrecision(12))}</b></p>
    </div>:<p className="meta">{value.trim()?'未识别为单一数值，提交后可对照解析自评。':
      opened?'选中一段算式，再按根号、函数或括号即可套用。':'可识别分数、根式、常数及常用函数。无法识别的写法可自评。'}</p>}</div>}
    {opened&&<div className="math-pad" role="group" aria-label="数学键盘">
      {mathKeys.map((k,j)=>{
        const Icon=icons[k]
        return <button type="button" className={j>23?'pad-edit':j%6<3?'pad-digit':j%6===3?'pad-op':'pad-fn'} key={k}
          title={labels[k]} aria-label={labels[k]??k} disabled={k==='撤销'&&!undos.length} onMouseDown={e=>e.preventDefault()} onClick={()=>press(k)}>
          {Icon?<Icon/>:k}
        </button>
      })}
    </div>}
  </div>
}
