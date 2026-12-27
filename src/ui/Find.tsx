import {useDeferredValue,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {useLocation,useNavigate} from 'react-router-dom'
import {ArrowUpRight,Search,LoaderCircle} from 'lucide-react'
import {useRoom} from './Room'
import {cx,Dialog,Empty} from './Kit'
import {Rich} from './Math'
import {groups,indexContent,indexPages,lookup,recentRows,type Group,type Result} from '../core/search'
import {ocrRows} from '../core/books'
import {names} from '../core/model'
import {CourseHint} from './CourseHint'
import {outsideCourse} from '../core/term-search'
import {hasPrimary} from '../core/primary'
export default function Find(){
  const {data,h,searchText,closeSearch,t,loading}=useRoom()
  const nav=useNavigate(),input=useRef<HTMLInputElement>(null)
  const [text,set]=useState(searchText??''),query=useDeferredValue(text)
  const [group,filter]=useState<Group>('全部')
  const [pages,setPages]=useState<Result[]>([])
  const [pos,select]=useState(0),[limit,raise]=useState(40)
  const [pending,working]=useState(false),[failed,fail]=useState(false)
  const rows=useMemo(()=>indexContent(data,Array.from(h.marks.values())),[data,h.marks])
  const all=useMemo(()=>[...rows,...pages],[rows,pages])
  const recent=useMemo(()=>recentRows(all,t),[all,t])
  const hits=useMemo(()=>{
    const found=lookup(all,query,group)
    return !query.trim()&&group==='全部'?[...recent,...found]:found
  },[all,query,group,recent])
  const elsewhere=outsideCourse(query,t,group)
  const root=useRef<HTMLDivElement>(null)
  const pageRows=hits.slice(0,limit)
  useEffect(()=>{
    if(!data.books.length)return
    let ignore=false
    working(true)
    void ocrRows().then(r=>{if(!ignore)setPages(indexPages(data.books.filter(b=>b.id!=='drill'||data.track===2),r))}).catch(()=>{if(!ignore)fail(true)}).finally(()=>{if(!ignore)working(false)})
    return ()=>{ignore=true}
  },[data.books])
  useLayoutEffect(()=>{raise(40);select(elsewhere?-1:0);if(root.current)root.current.scrollTop=0},[query,group,elsewhere?.path])
  useEffect(()=>{root.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})},[pos])
  const loc=useLocation()
  const open=(r:Result)=>{
    const topic=loc.pathname.match(/^\/topic\/([a-z0-9-]+)$/)?.[1]
    const marker=topic&&data.topicsMap.has(topic)&&new URLSearchParams(loc.search).get('course')==='1'
      ?{track:t,id:topic,y:window.scrollY}:loc.state?.resume
    closeSearch()
    nav(r.path,marker&&/^\/(topic|formula|tables)\//.test(r.path)?{state:{resume:marker}}:{})
  }
  return <Dialog close={closeSearch} title={names[t]+' · 快速搜索'} cls="find-modal">
    <div className="find-top">
      <label className="searchbox"><Search/><input data-focus ref={input} type="search" role="combobox" aria-expanded={true} aria-autocomplete="list" aria-controls="result-list" aria-activedescendant={pageRows[pos]?'find-'+pos:undefined} aria-label="搜索全部内容" placeholder={data.books.length||hasPrimary?'搜考点、公式、教材或 2026-17':'搜考点、公式、题干或 2026-17'} value={text} onChange={e=>set(e.target.value)} onKeyDown={e=>{
        if(e.nativeEvent.isComposing||e.keyCode===229)return
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeSearch();return}
        if(e.key==='Enter'){
          e.preventDefault()
          // An unrelated body match must never open instead of a course choice.
          if(outsideCourse(text,t,group)&&(pos<0||text!==query)){
            root.current?.parentElement?.querySelector<HTMLButtonElement>('.find-other button')?.focus()
            return
          }
          const hit=text!==query?lookup(all,text,group)[0]:pageRows[pos]
          if(hit)open(hit)
        }
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault()
          if(!hits.length)return
          const i=pos<0?(e.key==='ArrowDown'?0:pageRows.length-1):(pos+(e.key==='ArrowDown'?1:-1)+pageRows.length)%pageRows.length
          if(i===0&&e.key==='ArrowDown'&&hits.length>limit){raise(limit+40);select(pos+1)}else select(i)
        }
      }}/></label>
      <div className="find-groups">{groups.filter(g=>g!=='教材'||hasPrimary||data.books.length>0).map(g=><button key={g} className={cx('pill',g===group&&'on')} aria-pressed={g===group} onClick={()=>{filter(g);input.current?.focus()}}>{g}</button>)}</div>
    </div>
    {elsewhere&&<CourseHint item={elsewhere} related={pageRows.length>0}/>}
    <div ref={root} className="find-matches" id="result-list" role="listbox" aria-label="搜索结果">
      {pageRows.map((r,i)=><button role="option" aria-selected={pos===i} id={'find-'+i} key={r.group+r.path} className="find-row" onClick={()=>open(r)}>
        <span className="tiny-tag">{r.group==='全部'?'入口':r.group}</span>
        <span><strong>{r.group==='笔记'?r.title:<Rich s={r.title}/>}</strong><small>{r.group==='笔记'?r.detail:<Rich s={r.detail}/>}</small></span>
        <ArrowUpRight/>
      </button>)}
      {!pageRows.length&&!elsewhere&&(loading?<p className="meta">正在读取本卷题库…</p>:<Empty title="没有匹配的内容">换一个关键词，或检查卷种、保留年份与题库范围。</Empty>)}
      {hits.length>limit&&<button className="btn ghost block" onClick={()=>raise(limit+40)}>继续显示，共 {hits.length} 条</button>}
    </div>
    <div className="between find-bottom"><span className="row">{pending&&<LoaderCircle className="spin"/>}{failed?'教材正文索引未加载':data.reserved.length?'已隐藏保留年份':text.trim()||group!=='全部'?'找到 '+hits.length+' 条':recent.length?'最近浏览与快捷入口':'快捷入口'}</span><span>↑ ↓ 选择　Enter 打开　Esc 关闭</span></div>
  </Dialog>
}
