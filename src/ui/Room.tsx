import {createContext,useContext,useEffect,useMemo,useState,useRef,useCallback,type ReactNode} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {useNavigate} from 'react-router-dom'
import {CheckCircle2,AlertCircle,X} from 'lucide-react'
import {db} from '../core/store'
import {freshProfile,historyOf,keyOf,type Resource,type Note,type Profile} from '../core/history'
import {names, type Track, type Book, type Question} from '../core/model'
import {dataFor,loadBooks,loadTrack,type Data} from '../core/library'
import {asEntry,makeRun,due,type Entry,type Mode} from '../core/run'
import {studyView,limitsOf,checkHolds,type Limits} from '../core/protection'
import {checkEntries} from '../core/exchange'
import {setReader,type ShelfReader} from '../core/reader'
import {questionsOf} from '../core/personal'

type Bindings={
  selectShelf:(next?:ShelfReader)=>void,
  data:Data,limits:Limits,p:Profile,h:ReturnType<typeof historyOf>,loading:boolean,loaded:boolean,reload:()=>void,
  t:Track,switchTrack:(next:Track,to?:string)=>void,theme:string,toggleTheme:()=>void,
  message:(s:string,fail?:boolean)=>void,report:(e:unknown)=>void,openSearch:(q?:string)=>void,closeSearch:()=>void,searchText:string|null,
  begin:(mode:Mode,title:string,items:Entry[],minutes?:number,year?:number)=>Promise<void>,
  train:(qs:Question[],title?:string,mode?:'practice'|'retry')=>Promise<void>,
  note:(kind:Resource,id:string)=>Note|undefined,
  star:(kind:Resource,id:string)=>void,save:(kind:Resource,id:string,patch:Partial<Note>)=>Promise<void>,
  profile:(change:(p:Profile)=>void)=>Promise<boolean>,tray:(id:string)=>void,
  textSize:number,setTextSize:(v:number)=>void,
}
// A lesson can be lazy-loaded just after a local content rebuild. The
// already-mounted provider and the fresh module must share a context.
const createRoom=()=>createContext<Bindings|null>(null)
const Room=(import.meta.hot?.data.room as ReturnType<typeof createRoom>|undefined)??createRoom()
if(import.meta.hot)import.meta.hot.data.room=Room
export const useRoom=()=>useContext(Room)!
const retrieve=(key:string)=>{try{return localStorage.getItem('room:'+key)}catch{return null}}
const retain=(key:string,v:string)=>{try{localStorage.setItem('room:'+key,v)}catch{/* storage warning shown by DB boundary */}}
const initialTrack=():Track=>retrieve('track')==='1'?1:retrieve('track')==='3'?3:2
type Source={t:Track,annual:Question[],books:Book[]}
const annualCache=new Map<Track,Question[]>()
let shelf:Book[]=[]
export function RoomProvider({children}:{children:ReactNode}){
  const nav=useNavigate()
  const [t,setT]=useState<Track>(initialTrack)
  const [theme,setTheme]=useState(retrieve('theme')==='light'?'light':'dark')
  const [textSize,setSize]=useState(Math.max(14,Math.min(23,Number(retrieve('font'))||17)))
  const [rev,reload]=useState(0)
  const [source,setSource]=useState<Source>()
  const [searchText,search]=useState<string|null>(null)
  const [toast,announce]=useState<{s:string,fail:boolean}>()
  const timer=useRef<number>(undefined)
  const message=useCallback((s:string,fail=false)=>{
    announce({s,fail})
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>announce(undefined),fail?6200:2800)
  },[])
  const report=useCallback((error:unknown)=>message(error instanceof Error?error.message:'操作失败，请检查浏览器存储。',true),[message])
  const info=useLiveQuery(()=>db.transaction('r',db.overviewTables(),async()=>{
    const [overview,key]=await Promise.all([db.overview(t),db.restrictionKey()])
    const mine=overview.notes.flatMap(n=>n.personal?[{track:n.track,id:n.id,personal:n.personal}]:[])
    return {...overview,limits:JSON.stringify(key),mine:JSON.stringify(mine)}
  }),[t])
  const limits=useMemo(()=>limitsOf(info?JSON.parse(info.limits):{active:[],reserved:[]}),[info?.limits])
  const loaded=info?.track===t
  const p=useMemo(()=>loaded?info.profile:freshProfile(t),[info?.profile,loaded,t])
  const personal=useMemo(()=>loaded?questionsOf(JSON.parse(info.mine)):[],[loaded,info?.mine])
  const h=useMemo(()=>loaded?historyOf(info.runs,info.notes):historyOf([],[]),[info?.runs,info?.notes,loaded])
  useEffect(()=>{
    const ctrl=new AbortController()
    const signal=ctrl.signal
    void (async()=>{
      const [a,b]=await Promise.all([
        annualCache.has(t)?annualCache.get(t)!:loadTrack(t,signal).catch(()=>[]),
        shelf.length?shelf:loadBooks(signal).catch(()=>[])
      ])
      if(signal.aborted)return
      if(a.length)annualCache.set(t,a)
      if(b.length)shelf=b
      setSource({t,annual:a,books:b})
    })()
    return ()=>ctrl.abort()
  },[t,rev])
  const loading=source?.t!==t||!loaded
  // Cached papers can arrive before IndexedDB restores hidden years and active exams.
  const data=useMemo(()=>studyView(dataFor(t,loaded&&source?.t===t?source.annual:[],source?.books??[],p.reserved,personal),limits),[loaded,source,t,p.reserved.join(','),limits,personal])
  useEffect(()=>{
    if(loading)return
    const candidates=h.recent.filter(r=>r.deadline&&r.state==='active'&&r.items.every(i=>data.byId.has(i.qid)))
    if(!candidates.length)return
    const check=()=>{
      for(const r of candidates)if(due(r))void db.act(r.id,{type:'expire'},data.byId).catch(report)
    }
    check()
    const id=window.setInterval(check,900)
    window.addEventListener('focus',check)
    document.addEventListener('visibilitychange',check)
    return ()=>{window.clearInterval(id);window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check)}
  },[h,data,loading,report])
  useEffect(()=>{
    document.documentElement.dataset.theme=theme
    retain('theme',theme)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',theme==='dark'?'#101314':'#f5f7f6')
  },[theme])
  useEffect(()=>{
    document.documentElement.style.setProperty('--reading-size',textSize+'px')
    retain('font',String(textSize))
  },[textSize])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
        e.preventDefault()
        if(!document.querySelector('dialog[open]'))search('')
      }
    }
    const back=()=>search(null)
    document.addEventListener('keydown',key)
    window.addEventListener('popstate',back)
    return ()=>{document.removeEventListener('keydown',key);window.removeEventListener('popstate',back)}
  },[])
  const switchTrack=(next:Track,to='/')=>{
    if(t===next)return
    search(null);setT(next);retain('track',String(next))
    nav(to)
    message('已切换到'+names[next]+'，使用该卷种的学习记录')
  }
  const note=(kind:Resource,id:string)=>h.marks.get(keyOf(t,kind,id))
  const save=useCallback(async(kind:Resource,id:string,patch:Partial<Note>)=>{
    try{await db.setNote(t,kind,id,n=>Object.assign(n,patch))}catch(e){report(e);throw e}
  },[t,report])
  const profile=useCallback(async(change:(p:Profile)=>void)=>{
    try{await db.setProfile(t,change);return true}catch(e){report(e);return false}
  },[t,report])
  const star=(kind:Resource,id:string)=>void db.setNote(t,kind,id,n=>n.star=!n.star).then(n=>message(n.star?'已加入收藏':'已取消收藏')).catch(report)
  const tray=(id:string)=>void profile(p=>{
    const has=p.tray.includes(id)
    if(!has&&p.tray.length===100)throw Error('选题已满 100 道')
    p.tray=has?p.tray.filter(v=>id!==v):[...p.tray,id]
    if(has&&p.draft)delete p.draft.weights[id]
  })
  const begin=async(mode:Mode,title:string,entries:Entry[],minutes=0,year?:number)=>{
    try{
      if(loading)throw Error('正在核对试题，请稍候')
      const r=await db.transaction('rw',db.profiles,db.runs,async()=>{
        const latest=await db.profiles.get(t)
        checkEntries(entries,data.byId,latest?.reserved??p.reserved)
        checkHolds(entries,limitsOf(await db.restrictionKey()))
        const next=makeRun(t,mode,title,entries,minutes,year)
        await db.runs.add(next)
        return next
      })
      nav('/run/'+r.id)
    }catch(e){report(e)}
  }
  const train=async(qs:Question[],title='自由练习',mode:'practice'|'retry'='practice')=>begin(mode,title,qs.map(asEntry))
  return <Room.Provider value={{
    selectShelf:next=>{
      setReader(next)
      shelf=next?.books??[]
      setSource(current=>current?{...current,books:shelf}:current)
      reload(v=>v+1)
    },
    t,p,h,data,limits,loaded,loading,theme,toggleTheme:()=>setTheme(v=>v==='dark'?'light':'dark'),switchTrack,message,report,
    textSize,setTextSize:v=>setSize(Math.max(14,Math.min(23,v))),reload:()=>{annualCache.clear();shelf=[];setSource(undefined);reload(v=>v+1)},
    searchText,openSearch:(q='')=>search(q),closeSearch:()=>search(null),begin,train,note,star,save,profile,tray
  }}>
    {children}
    {toast&&<div role="status" className={'toast'+(toast.fail?' bad':'')}>{toast.fail?<AlertCircle/>:<CheckCircle2/>}<span>{toast.s}</span><button className="icon" onClick={()=>announce(undefined)} aria-label="关闭提示"><X/></button></div>}
  </Room.Provider>
}
