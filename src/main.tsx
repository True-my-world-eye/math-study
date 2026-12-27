import {Component,lazy,StrictMode,Suspense,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {HashRouter,Route,Routes} from 'react-router-dom'
import {website} from './core/edition'
import './styles/reading.css'
import {RoomProvider,useRoom} from './ui/Room'
import {Layout} from './ui/Layout'
import {Loading,Missing} from './ui/Kit'
import Home from './pages/Home'
import './styles/base.css'
import './styles/home.css'

import './styles/learning.css'
import './styles/teaching.css'
import './styles/course.css'
const Sets=lazy(()=>import('./pages/Sets'))
const Custom=lazy(()=>import('./pages/Custom'))
const Course=lazy(()=>import('./pages/Course'))
const Study=lazy(()=>import('./pages/Study').then(m=>({default:m.Study})))
const Chapter=lazy(()=>import('./pages/Study').then(m=>({default:m.Chapter})))
const Scope=lazy(()=>import('./pages/Study').then(m=>({default:m.Scope})))

import './styles/figures.css'
const Connections=lazy(()=>import('./pages/Connections'))
const Figures=lazy(()=>import('./pages/Figures'))
import './styles/checks.css'
import './styles/corrections.css'
const Corrections=lazy(()=>import('./pages/Corrections'))
import './styles/bridges.css'
const Bridges=lazy(()=>import('./pages/Bridges'))
import './styles/today.css'
const Today=lazy(()=>import('./pages/Today'))
const Checks=lazy(()=>import('./pages/Checks'))
const Lesson=lazy(()=>import('./pages/Lesson'))

const Formulas=lazy(()=>import('./pages/Formulas').then(m=>({default:m.Formulas})))
const FormulaPage=lazy(()=>import('./pages/Formulas').then(m=>({default:m.FormulaPage})))
const Flash=lazy(()=>import('./pages/Formulas').then(m=>({default:m.Flash})))

import './styles/books.css'
import './styles/bank.css'
import './styles/exercise.css'
import './styles/workbooks.css'
import './styles/book-practice.css'
const TopicPractice=lazy(()=>import('./pages/TopicPractice'))
const WorkbookExercise=lazy(()=>import('./pages/WorkbookExercise'))
const Workbooks=lazy(()=>import('./pages/Workbooks'))
const Books=lazy(()=>import('./pages/Books').then(m=>({default:m.Books})))
const BookReader=lazy(()=>import('./pages/Books').then(m=>({default:m.BookReader})))

import './styles/atlas.css'
const Solutions=lazy(()=>import('./pages/Solutions'))
const Compare=lazy(()=>import('./pages/Compare'))
const Papers=lazy(()=>import('./pages/Papers').then(m=>({default:m.Papers})))
const YearPage=lazy(()=>import('./pages/Papers').then(m=>({default:m.YearPage})))

const Practice=lazy(()=>import('./pages/Practice'))

const Mock=lazy(()=>import('./pages/Compose').then(m=>({default:m.Mock})))
const Build=lazy(()=>import('./pages/Compose').then(m=>({default:m.Build})))
const Same=lazy(()=>import('./pages/Compose').then(m=>({default:m.Same})))

const QuestionPage=lazy(()=>import('./pages/Question'))

const SessionPage=lazy(()=>import('./pages/Session'))

import './styles/print.css'
import './styles/records.css'
const GuidePrint=lazy(()=>import('./pages/GuidePrint'))
const Print=lazy(()=>import('./pages/Print'))

const Agenda=lazy(()=>import('./pages/Agenda'))
const ReviewPage=lazy(()=>import('./pages/Review'))

const Saved=lazy(()=>import('./pages/Saved'))

const Records=lazy(()=>import('./pages/Records'))

const Settings=lazy(()=>import('./pages/Settings'))

import './styles/settings.css'
const Mine=lazy(()=>import('./pages/Mine'))
const Textbooks=lazy(()=>import('./pages/Textbooks'))
const Resources=lazy(()=>import('./pages/Resources'))
const Sources=lazy(()=>import('./pages/Sources'))

import './styles/labs.css'
const Labs=lazy(()=>import('./pages/Labs').then(m=>({default:m.Labs})))
const LabPage=lazy(()=>import('./pages/Labs').then(m=>({default:m.LabPage})))

const Drill=lazy(()=>import('./pages/Drill'))

import './styles/tables.css'
const Tables=lazy(()=>import('./pages/Tables'))

import './styles/distribution.css'
const Distribution=lazy(()=>import('./pages/Distribution'))

import './styles/methods.css'
const Methods=lazy(()=>import('./pages/Methods').then(m=>({default:m.Methods})))
const MethodPage=lazy(()=>import('./pages/Methods').then(m=>({default:m.MethodPage})))

import './styles/blueprints.css'
const Blueprints=lazy(()=>import('./pages/Blueprints'))

import './styles/path.css'
const StudyPath=lazy(()=>import('./pages/Path'))

import './styles/folio.css'
const Notes=lazy(()=>import('./pages/Notes'))

const Handouts=lazy(()=>import('./pages/Handouts'))

class Boundary extends Component<{children:ReactNode},{error?:Error}>{
  state:{error?:Error}={}
  static getDerivedStateFromError(error:Error){return {error}}
  render(){
    if(this.state.error)return <main className="frame main stack">
      <h1>暂时无法打开复习室</h1>
      <p>请检查浏览器是否允许保存本机数据，再尝试刷新。{website?'若网站刚更新，请重新联网打开原地址。':'若刚更新版本，请先确认本机服务已启动。'}</p>
      <p className="muted">{this.state.error.message}</p>
      <div className="row"><button className="btn primary" onClick={()=>location.reload()}>重新加载</button>
      <button className="btn" onClick={()=>{location.hash='/';location.reload()}}>回到首页</button></div>
    </main>
    return this.props.children
  }
}
const OpenShelf=lazy(()=>import('./pages/OpenShelf'))
function LibraryView({children,lookup=false}:{children:ReactNode,lookup?:boolean}){
  const {loading,data}=useRoom()
  if(!website||data.catalog.length)return children
  if(loading)return <Loading/>
  return lookup?<Textbooks/>:<OpenShelf/>
}
function App(){
  return <HashRouter><RoomProvider><Layout>
    <Suspense fallback={<Loading label="正在打开页面"/>}>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/course" element={<Course/>}/>
        <Route path="/study" element={<Study/>}/>
        <Route path="/study/map" element={<Connections/>}/>
        <Route path="/study/figures" element={<Figures/>}/>
        <Route path="/study/today" element={<Today/>}/>
        <Route path="/study/corrections" element={<Corrections/>}/>
        <Route path="/study/checks" element={<Checks/>}/>
        <Route path="/study/basics/:id?" element={<Bridges/>}/>
        <Route path="/chapter/:id" element={<Chapter/>}/>
        <Route path="/scope" element={<Scope/>}/>
        <Route path="/topic/:id" element={<Lesson/>}/>
        <Route path="/formulas" element={<Formulas/>}/>
        <Route path="/formula/:id" element={<FormulaPage/>}/>
        <Route path="/flash" element={<Flash/>}/>
        <Route path="/books" element={<LibraryView><Books/></LibraryView>}/>
        <Route path="/books/topics" element={<LibraryView lookup><TopicPractice/></LibraryView>}/>
        <Route path="/drill/:item" element={<LibraryView lookup><WorkbookExercise/></LibraryView>}/>
        <Route path="/book/:id/:page" element={<LibraryView><BookReader/></LibraryView>}/>
        <Route path="/papers" element={<Papers/>}/>
        <Route path="/papers/solutions" element={<Solutions/>}/>
        <Route path="/papers/compare/:id" element={<Compare/>}/>
        <Route path="/paper/:year" element={<YearPage/>}/>
        <Route path="/sets/:id?" element={<Sets/>}/>
        <Route path="/custom" element={<Custom/>}/>
        <Route path="/practice" element={<Practice/>}/>
        <Route path="/mock" element={<Mock/>}/>
        <Route path="/build" element={<Build/>}/>
        <Route path="/same/:code" element={<Same/>}/>
        <Route path="/question/:id" element={<QuestionPage/>}/>
        <Route path="/run/:id" element={<SessionPage/>}/>
        <Route path="/print/guides/:ids" element={<GuidePrint/>}/>
        <Route path="/print/:id/:mode" element={<Print/>}/>
        <Route path="/agenda" element={<Agenda/>}/>
        <Route path="/review" element={<ReviewPage/>}/>
        <Route path="/saved" element={<Saved/>}/>
        <Route path="/records" element={<Records/>}/>
        <Route path="/settings" element={<Settings/>}/>
        <Route path="/sources" element={<Sources/>}/>
        <Route path="/mine" element={<Mine/>}/>
        <Route path="/resources" element={<Resources/>}/>
        <Route path="/textbooks" element={<Textbooks/>}/>
        <Route path="/labs" element={<Labs/>}/>
        <Route path="/lab/:id" element={<LabPage/>}/>
        <Route path="/workbooks" element={<LibraryView lookup><Workbooks/></LibraryView>}/>
        <Route path="/workbooks/:item" element={<LibraryView lookup><WorkbookExercise/></LibraryView>}/>
        <Route path="/drill" element={<LibraryView lookup><Drill/></LibraryView>}/>
        <Route path="/tables" element={<Tables/>}/>
        <Route path="/tables/:id" element={<Tables/>}/>
        <Route path="/papers/distribution" element={<Distribution/>}/>
        <Route path="/methods" element={<Methods/>}/>
        <Route path="/methods/:id" element={<MethodPage/>}/>
        <Route path="/blueprints" element={<Blueprints/>}/>
        <Route path="/path" element={<StudyPath/>}/>
        <Route path="/print/notes/:id" element={<Notes/>}/>
        <Route path="/handouts" element={<Handouts/>}/>
        <Route path="*" element={<Missing title="没有找到这个页面"/>}/>
      </Routes>
    </Suspense>
  </Layout></RoomProvider></HashRouter>
}
// Directly typed hash links have no router key. Give each new custom builder
// its own anonymous history entry, so Back restores the right in-memory draw.
// Do not put the selected questions or keywords in history or the URL.
function markCustomEntry(){
  if(!/^#\/custom(?:[/?]|$)/.test(location.hash)||history.state?.key)return
  const key='mix-'+crypto.getRandomValues(new Uint32Array(2)).join('-')
  history.replaceState({...history.state,key},'')
}
markCustomEntry()
window.addEventListener('popstate',markCustomEntry,true)
if(import.meta.hot)import.meta.hot.dispose(()=>window.removeEventListener('popstate',markCustomEntry,true))
const previous=import.meta.hot?.data.root as ReturnType<typeof createRoot>|undefined
const reactRoot=previous??createRoot(document.querySelector('#root')!)
if(import.meta.hot)import.meta.hot.data.root=reactRoot
reactRoot.render(<StrictMode><Boundary><App/></Boundary></StrictMode>)
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>{void navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(e=>console.warn('离线启动暂不可用',e))})
}
