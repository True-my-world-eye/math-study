import {useEffect,useState,type ReactNode} from 'react'
import {Link} from 'react-router-dom'
import {localReader} from '../core/reader'
import {pageImage} from '../core/books'
import {website} from '../core/edition'
type Props={children:(url:string)=>ReactNode,book:string,n:number,fail?:()=>void}
export function PageSource(props:Props){
  if(!website)return props.children(pageImage(props.book,props.n))
  return <FilePage key={props.book+'-'+props.n} {...props}/>
}
function FilePage({book,n,children,fail}:Props){
  const [url,set]=useState<string>(),[failed,error]=useState(false)
  const reader=localReader()
  useEffect(()=>{
    let alive=true,objectUrl:string|undefined
    if(!reader){error(true);return}
    reader.page(book,n).then(blob=>{
      if(!alive)return
      objectUrl=URL.createObjectURL(blob)
      set(objectUrl)
    }).catch(()=>{if(alive)error(true)})
    return ()=>{
      alive=false
      if(objectUrl)URL.revokeObjectURL(objectUrl)
    }
  },[book,n,reader])
  useEffect(()=>{if(failed)fail?.()},[fail,failed])
  if(failed)return fail?null:<span className="img-error" role="alert">无法读取这一页。请回到<Link className="text-link accent" to="/books">教材书架</Link>重新选择完整文件。</span>
  return url?children(url):<span className="meta" role="status">读取书页…</span>
}
