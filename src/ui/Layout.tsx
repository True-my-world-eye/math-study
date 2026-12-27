import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Link,useLocation,useNavigate,useNavigationType} from 'react-router-dom'
import {Bookmark,BookMarked,BookOpenCheck,CalendarDays,Database,FilePenLine,History,Menu,Moon,Search,Settings2,Sun,X,HardDrive,LibraryBig} from 'lucide-react'
import {useRoom} from './Room'
import {isHidden} from '../core/select'
import {rememberOpening} from '../core/search'
import Find from './Find'
import {TrackPick,cx} from './Kit'
import {names} from '../core/model'
import {website} from '../core/edition'
import {hasPrimary} from '../core/primary'
import {sheetsFor} from '../core/reference'
const links=[
  ['首页','/','^/$'],['知识库','/study','^/(study|topic|chapter|scope|path|handouts)'],['全程复习','/course','^/course'],
  ['历年真题','/papers','^/paper'],['自定义练习','/custom','^/(practice|question|build|mock|same|methods|blueprints|custom|mine|sets)'],
  ['公式手册','/formulas','^/(formula|flash|tables)'],['实验室','/labs','^/lab'],
  website&&!hasPrimary?['资料','/resources','^/(resources|book|drill|workbooks)']:['教材','/books','^/(resources|book|drill|workbooks)']
]
export function Wordmark(){
  return <Link aria-label="考研数学复习室首页" className="wordmark" to="/">
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.05" strokeLinecap="round">
        <path d="M2.8 24.2C7.2 26 11 23.8 14.3 14S21.7 2.7 28.3 4.5"/>
        <path d="M4.7 28.4C12 30.5 16.2 26.5 19 17S26 7.9 31.1 9" strokeWidth="2.6"/>
        <path d="M7.6 32.5C16 34.3 21.4 30 24 20.8S30 12.7 33.8 13.4"/>
      </g>
    </svg>
    <span>数学复习室</span>
  </Link>
}
const scrollMemory=new Map<string,number>()
export function Layout({children}:{children:ReactNode}){
  const {pathname,search,key}=useLocation(),movement=useNavigationType()
  const {t,switchTrack,toggleTheme,theme,openSearch,p,searchText,data}=useRoom()
  const [menu,show]=useState(false)
  const [focus,full]=useState(false)
  const lastLoc=useRef(key),lastPath=useRef(pathname)
  const chosen=p.tray.filter(id=>!isHidden(id,p.reserved)&&!data.holds.has(id)).length
  const annual=pathname.startsWith('/question/p')&&/^\/question\/p[123]-/.test(pathname)
  const section=pathname==='/textbooks'?(website&&!hasPrimary?'/resources':'/books'):annual?'/papers':pathname.startsWith('/topic/')&&new URLSearchParams(search).get('course')==='1'?'/course':pathname
  const nav=useNavigate()
  const paper=pathname.startsWith('/print/')
  const home=pathname==='/'
  const test=pathname.startsWith('/run/')
  const reader=/^\/(topic|book)\//.test(pathname)
  useEffect(()=>{
    const event=()=>full(document.body.dataset.reading==='1')
    window.addEventListener('room:focus',event)
    return ()=>window.removeEventListener('room:focus',event)
  },[])
  useEffect(()=>{
    rememberOpening(t,pathname)
    const active=links.find(a=>new RegExp(a[2]).test(section))
    const pages:Record<string,string>={resources:'学习资源',textbooks:'纸书对照',settings:'设置与备份',sets:'我的题单',saved:'我的收藏',sources:'资料来源',agenda:'复习日历',review:'错题本',print:'打印',run:'作答与复盘'}
    const view=new URLSearchParams(search).get('view')
    const paper=annual||pathname==='/papers/solutions'
    const match=pathname.match(/^\/(topic|formula|chapter)\/([a-z0-9-]+)$/)
    const name=match&&(match[1]==='chapter'?data.chapters.find(c=>c.id===match[2])?.title:data.topicsMap.get(match[2])?.title)
    const table=pathname.startsWith('/tables/')?sheetsFor(t).find(s=>'/tables/'+s.id===pathname):undefined
    const row=table?.rows.find(r=>r.id===Number(new URLSearchParams(search).get('row')))
    const title=name?(match?.[1]==='formula'?name+' · 公式':name):table?(row?row.label+' · ':'')+table.title:undefined
    document.title=(title??(pathname==='/textbooks'?'纸书对照':paper&&(view==='step'||view==='steps')?'真题关键一步':paper&&(view==='change'||view==='changes')?'真题变式':active?.[0]??pages[pathname.split('/')[1]]??'学习记录'))+' · '+names[t]+' | 考研数学复习室'
    show(false)
    if(!reader)full(false)
    const top=movement==='REPLACE'&&lastPath.current===pathname?window.scrollY:movement==='POP'&&lastLoc.current!==key?scrollMemory.get(key)??0:0
    lastLoc.current=key;lastPath.current=pathname
    window.scrollTo(0,top)
    const frame=requestAnimationFrame(()=>{if(top>0)window.scrollTo(0,top)})
    const scroll=()=>{scrollMemory.set(key,window.scrollY);if(scrollMemory.size>180)scrollMemory.delete([...scrollMemory.keys()][0])}
    document.addEventListener('scroll',scroll,{passive:true})
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener('scroll',scroll)}
  },[pathname,search,t,key])
  useEffect(()=>{
    const f=(e:KeyboardEvent)=>{if(e.key==='Escape')show(false)}
    window.addEventListener('keydown',f)
    return ()=>window.removeEventListener('keydown',f)
  },[])
  if(paper)return <>{children}</>
  const navItems=links.map(([label,path,pattern])=><Link to={path} key={label} aria-current={new RegExp(pattern).test(section)?'page':undefined}>{label}</Link>)
  return <div className={cx('app-frame',focus&&'focus-layout')}>
    <a className="skip-link" href="#content" onClick={e=>{e.preventDefault();document.querySelector<HTMLElement>('#content')?.focus()}}>跳转到正文</a>
    {!focus&&<header className="global-header">
      <div className="frame topbar">
        <button type="button" className="menu-icon icon" aria-expanded={menu} aria-label="导航菜单" onClick={()=>show(v=>!v)}>{menu?<X/>:<Menu/>}</button>
        <Wordmark/>
        <nav aria-label="主导航" className="primary-nav">{navItems}</nav>
        <div className="head-utilities">
          {!home&&<button className="icon query-utility" aria-label="搜索" title="搜索 Ctrl K" onClick={()=>{show(false);openSearch()}}><Search/></button>}
          <TrackPick value={t} onChange={n=>switchTrack(n)}/>
          <span className="header-divider"/>
          <Link to="/records" className="icon records" aria-label="学习记录" title="学习记录"><History/><span>记录</span></Link>
          <button type="button" className={cx('icon',!home&&'theme-utility')} title={theme==='dark'?'切换浅色':'切换深色'} aria-label={theme==='dark'?'切换浅色':'切换深色'} onClick={toggleTheme}>{theme==='dark'?<Sun/>:<Moon/>}</button>
          <Link to="/settings" className="icon preferences" aria-label="设置与备份" title="设置与备份"><Settings2/></Link>
        </div>
      </div>
      {menu&&<><button className="menu-shade" onClick={()=>show(false)} aria-label="收起菜单"/><nav aria-label="移动导航" className="mobile-menu">
        <button className="mobile-search" onClick={()=>{show(false);openSearch()}}><Search/>全站搜索</button>
        {!home&&<button className="mobile-search mobile-theme" onClick={()=>{show(false);toggleTheme()}}>{theme==='dark'?<Sun/>:<Moon/>}{theme==='dark'?'切换浅色':'切换深色'}</button>}
        {navItems}
        <Link to="/study/today"><BookOpenCheck/>今日一课</Link><Link to="/agenda"><CalendarDays/>复习日历</Link><Link to="/review"><BookMarked/>错题本</Link><Link to="/saved"><Bookmark/>我的收藏</Link>
        <Link to="/sets"><LibraryBig/>我的题单</Link><Link to="/build"><FilePenLine/>自定义组卷{chosen?' ('+chosen+')':''}</Link><Link to="/records"><History/>学习记录</Link>
        <Link to="/scope"><BookOpenCheck/>考试范围</Link><Link to="/settings"><Database/>设置与备份</Link>
        <Link to="/sources"><LibraryBig/>资料来源</Link>
      </nav></>}
    </header>}
    <main id="content" tabIndex={-1} className={cx('frame','main',test&&'test-main')}>{children}</main>
    {!focus&&!test&&!pathname.startsWith('/book/')&&<footer className="frame foot">
      <div className="row"><HardDrive/>学习记录仅保存在当前浏览器</div>
      <div className="row"><Link to="/records">学习记录</Link><Link to="/settings">备份与恢复</Link><Link to="/sources">资料来源</Link></div>
    </footer>}
    {searchText!==null&&<Find key={t}/>}
    {!focus&&chosen>0&&!pathname.startsWith('/papers/')&&/^\/(practice|paper|review|saved|methods)/.test(pathname)&&<button className="tray-float btn primary" onClick={()=>nav('/build')}><FilePenLine/>已选 {chosen} 题</button>}
  </div>
}
export function useFocusMode(){
  const [focus,set]=useState(false)
  useEffect(()=>{
    const send=(v:boolean)=>{document.body.dataset.reading=v?'1':'0';window.dispatchEvent(new Event('room:focus'))}
    send(focus)
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))set(false)}
    window.addEventListener('keydown',esc)
    return ()=>{send(false);window.removeEventListener('keydown',esc)}
  },[focus])
  return [focus,()=>set(v=>!v)] as const
}
