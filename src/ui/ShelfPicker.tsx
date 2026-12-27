import {useEffect,useRef,useState} from 'react'
import {FolderOpen} from 'lucide-react'
import {useRoom} from './Room'

// Keep the user in the reading context. The selected file is read locally
// only for this tab. Navigation cancels the pending attachment.
export function ShelfPicker({inline=false,after}:{inline?:boolean,after?:()=>void}){
  const {selectShelf,message}=useRoom()
  const input=useRef<HTMLInputElement>(null)
  const [busy,lock]=useState(false),[error,warn]=useState('')
  const id=useRef(0)
  useEffect(()=>()=>{id.current++},[])
  const open=async(file:File)=>{
    const token=++id.current
    lock(true);warn('')
    try{
      const {readShelf}=await import('../core/portable-books')
      const reader=await readShelf(file)
      if(id.current!==token)return
      selectShelf(reader)
      if(inline)message('书架已打开，共 '+reader.books.length+' 册，仅在本标签页读取。')
      after?.()
    }catch(e){if(id.current===token)warn((e as Error).message)}
    finally{if(id.current===token)lock(false)}
  }
  return <>
    <input ref={input} type="file" hidden aria-label="选择书架文件" accept=".mathbooks" onChange={e=>{
      const f=e.target.files?.[0]
      e.target.value=''
      if(f&&!busy)void open(f)
    }}/>
    <button type="button" className={inline?'text-link accent pick-inline':'btn primary'} disabled={busy} onClick={()=>input.current?.click()}>
      <FolderOpen/>{busy?'正在核对目录…':inline?'打开本机书架 (.mathbooks)':'选择书架文件'}
    </button>
    {error&&<p role="alert" className="amber">{error}</p>}
  </>
}
