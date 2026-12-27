import {Printer} from 'lucide-react'
import {Link,useLocation} from 'react-router-dom'
import {guidePrintPath,type GuideLayout} from '../core/guide-print'
import type {Question} from '../core/model'

export function GuidePrintLink({items,label,className,blank=false,mode}:{mode?:GuideLayout,items:Question[],label:string,className?:string,blank?:boolean}){
  const {pathname,search}=useLocation()
  return <Link className={className??'text-link'} state={{back:pathname+search}}
    to={guidePrintPath(items)+(mode?'?layout='+mode:blank?'?layout=blank':'')}><Printer/>{label}</Link>
}
