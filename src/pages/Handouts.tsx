import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,BookOpen,Download,Printer} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {PageHead,Section} from '../ui/Kit'
import {names,subjectName,type Track} from '../core/model'
import {methodChapter,methodsFor} from '../core/methods'
import {sheetsFor} from '../core/reference'

import {website} from '../core/edition'
const docs=[
  ['volume','自学合订本'],['notes','考点精讲'],['exercises','基础训练'],['methods','大题专题'],['formulas','公式速查表']
] as const
const href=(n:Track,id:string)=>'/documents/'+n+'-'+id+'.pdf'
function Downloads({t}:{t:Track}){
  const {data}=useRoom()
  const [live,set]=useState<Record<string,number>>({})
  const sheets=sheetsFor(t)
  const methods=methodsFor(t)
  const explain:Record<string,string>={
    volume:'精讲、基础训练、大题专题与公式表合为一册。点题号看解析，点公式条目回到对应讲义。',
    notes:data.topics.length+' 个考点，每页一道例题和追问',
    exercises:data.topics.length*3+' 道随堂题，题目与解析分开',
    methods:methods.length+' 组解答题，含逐步评分参考',
    formulas:sheets.length+' 张表，按用途对照公式和条件'
  }
  useEffect(()=>{
    const controller=new AbortController()
    async function load(){
      const items=await Promise.all(docs.map(async([id])=>{
        try{
          const res=await fetch(href(t,id),{method:'HEAD',signal:controller.signal,cache:'no-store'})
          const len=Number(res.headers.get('content-length'))
          return [id,res.ok&&res.headers.get('content-type')==='application/pdf'&&len>0?len:0]
        }catch{return [id,0]}
      }))
      if(!controller.signal.aborted)set(Object.fromEntries(items))
    }
    void load()
    return ()=>controller.abort()
  },[t])
  if(!Object.values(live).some(Boolean))return null
  return <div className="handout-files">
    {!!live.volume&&<a className="surface volume-download" download={names[t]+'-自学合订本.pdf'} href={href(t,'volume')}>
      <BookOpen aria-hidden="true"/>
      <div><h3>{names[t]}自学合订本</h3><p className="sub">{explain.volume}</p></div>
      <span className="btn primary"><Download/>下载 PDF · {(live.volume/1048576).toFixed(1)} MB</span>
    </a>}
    {docs.slice(1).map(([id,title])=>live[id]?<a key={id} className="surface" download={names[t]+'-'+title+'.pdf'} href={href(t,id)}>
      <div className="between"><h3>{title}</h3><Download/></div>
      <span className="sub">{explain[id]}</span>
      <span className="meta">下载 PDF　·　{(live[id]/1048576).toFixed(1)} MB</span>
    </a>:null)}
  </div>
}
export default function Handouts(){
  const {t,data}=useRoom()
  const methods=methodsFor(t)
  return <div className="handout-index">
    <PageHead title="讲义与打印" sub={names[t]+' · 按章打印考点、随堂习题和解析。每页讲义的推导追问可以留白。'}>
      <Link className="btn" to="/tables"><Printer/>公式速查表</Link>
      <Link className="btn" to="/methods">大题专题 <ArrowRight/></Link>
    </PageHead>
    {!website&&<Downloads key={t} t={t}/>}
    {data.subjects.map(s=>{
      const chapters=data.chapters.filter(c=>c.subject===s)
      return <section key={s}>
        <Section title={subjectName(s,t)} meta={chapters.length+' 章'}/>
        <div className="surface">
          {chapters.map((c,i)=>{
            const len=data.topics.filter(tp=>tp.chapter===c.id).length
            const count=methods.filter(m=>methodChapter(m)===c.id).length
            return <div key={c.id} className="handout-row">
              <Link to={'/chapter/'+c.id}><span className="meta">{String(i+1).padStart(2,'0')}</span>{c.title}</Link>
              <div className="actions">
                <Link className="text-link accent" to={'/print/notes/'+c.id}>讲义 {len} 页</Link>
                <Link className="text-link" to={'/print/chapter-'+c.id+'/paper'}>习题 {len*3} 道</Link>
                <Link className="text-link" to={'/print/chapter-'+c.id+'/answers'}>解析</Link>
                {!!count&&<Link className="text-link" to={'/methods?chapter='+c.id}>专题 {count} 组</Link>}
              </div>
            </div>
          })}
        </div>
      </section>
    })}
  </div>
}
