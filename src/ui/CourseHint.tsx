import {Link} from 'react-router-dom'
import {BookOpen} from 'lucide-react'
import {useRoom} from './Room'
import {inTrack,names,tracks,type Topic} from '../core/model'
import {outsideCourse} from '../core/term-search'
import {formulaTargets,sheetsFor} from '../core/reference'

export function CourseHint({item,related=false}:{item:NonNullable<ReturnType<typeof outsideCourse>>,related?:boolean}){
  const {t,switchTrack,openSearch}=useRoom()
  const query=item.paperQuery
  return <div className="find-other" role="status">
    {query?<p>当前是{names[t]}。查「{item.title}」请先切换卷种。保留卷和未交卷的题目仍会隐藏。</p>
      :<p>「{item.title}」不在{names[t]}范围内。可切换卷种查看。{related&&'下方为本卷的相关内容。'}</p>}
    <div className="actions">{tracks.filter(n=>inTrack(item,n)).map(n=><button type="button" className="btn small" key={n}
      onClick={()=>{switchTrack(n,item.path);if(query)openSearch(query)}}>切到{names[n]}{query?'搜索':'查看'}</button>)}</div>
  </div>
}

// A direct lookup should work the same way in the library and the handbook.
// Keep active subject, chapter, stars and due-date filters in force.
export function MatchingFormulas({text,topics}:{text:string,topics:Topic[]}){
  const {t}=useRoom()
  const matches=formulaTargets(text,sheetsFor(t)).filter(({sheet,row})=>topics.some(v=>v.id===(row??sheet.rows[0]).topic))
  if(!matches.length)return null
  return <nav className="actions quick-formulas" aria-label="对应公式">
    {matches.map(({sheet,row,path})=><Link className="text-link accent" key={path} to={path}>
      <BookOpen/>{sheet.title}{row?' · '+row.label:''}
    </Link>)}
  </nav>
}
