import {useEffect,useMemo,useRef,useState} from 'react'
import {Link,Navigate,useLocation,useSearchParams} from 'react-router-dom'
import {Archive,ArchiveRestore,ArrowLeft,ArrowRight,Check,ChevronRight,Download,FilePenLine,FilePlus2,Import,PenLine,Plus,Save,SlidersHorizontal} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Add,Ask,Crumbs,Dialog,Empty,Loading,PageHead,SearchBox,Section,Segments,Star} from '../ui/Kit'
import {Rich} from '../ui/Math'
import {StudyHold} from '../ui/StudyHold'
import {type Authored,type Writing,type QuestionFile,archiveQuestion,keepQuestion,newWriting,prepareWriting,questionFile,exportQuestions,mergeQuestions} from '../core/personal'
import {kinds,names,answerLetters,subjectName,type Question} from '../core/model'
import {activePersonal,match,titleOf} from '../core/library'
import {chapterName} from '../core/chapters'
import {db} from '../core/store'
import {download} from '../core/review'
import {localDay} from '../core/history'
import {readNumber} from '../core/numeric'
import {Pager} from '../ui/Filters'
import '../styles/mine.css'

function loadDraft(key:string,initial:Writing){
  try{
    const text=sessionStorage.getItem(key)
    if(text){
      const cached=JSON.parse(text) as Writing
      if(cached&&['choice','written','fill'].includes(cached.kind)&&Array.isArray(cached.options)&&cached.options.length===4&&
        cached.options.every(s=>typeof s==='string')&&Object.entries(initial).every(([k,v])=>typeof v===typeof cached[k as keyof Writing]))return cached
    }
  }catch{/* Session recovery is optional. */}
  return initial
}
type AfterSave=(qid:string,study:boolean)=>void
function Editor({id,topic,original,onSaved}:{id?:string,topic:string,original?:Authored,onSaved:AfterSave}){
  const {data,t,report,message}=useRoom()
  const key='room:writing:'+t+':'+(id??'new')
  const [v,set]=useState(()=>loadDraft(key,newWriting(topic,original)))
  const [busy,lock]=useState(false),[error,fail]=useState(''),[clear,ask]=useState(false)
  const [recovered,remember]=useState(false)
  const [chapter,select]=useState(()=>data.topicsMap.get(v.topic)?.chapter??data.topicsMap.get(topic)!.chapter)
  const patch=(change:Partial<Writing>)=>{set({...v,...change});fail('')}
  const changed=JSON.stringify(v)!==JSON.stringify(newWriting(topic,original))
  const points=v.kind==='written'?10:5
  const active=data.topics.filter(tp=>tp.chapter===chapter)
  const reference=v.kind==='fill'&&v.number.trim()?readNumber(v.number):undefined
  const saving=useRef(false)
  const ready=useMemo(()=>prepareWriting(v,t),[v,t])
  useEffect(()=>{
    if(saving.current)return
    try{
      if(changed)sessionStorage.setItem(key,JSON.stringify(v))
      else sessionStorage.removeItem(key)
      remember(changed)
    }catch{remember(false)}
  },[v,key,changed])
  const remove=()=>{try{sessionStorage.removeItem(key)}catch{/* optional */}}
  const keep=async(study:boolean)=>{
    if(!ready.entry){fail(ready.error);return}
    if(saving.current)return
    saving.current=true;lock(true)
    try{
      const saved=await keepQuestion(db,t,ready.entry,id)
      remove()
      message(saved===id?'内容没有变化':id?'已保存新版，旧版保留在归档中':'已加入我的题目')
      onSaved(saved,study)
    }catch(e){saving.current=false;lock(false);report(e)}
  }
  return <>
    <Crumbs items={[[names[t]+' · 我的题目','/mine'],id?'修订':'新题']}/>
    <PageHead title={id?'修订题目':'录入题目'} sub={id?'保存新版后原题会归档。已有的作答、笔记和试卷草稿保留原版。':'选择一个所属考点，再输入题面和解析。可以直接写中文，用一对 $ 包住 LaTeX 公式。'}>
      <Link className="btn" to="/mine"><ArrowLeft/>返回我的题目</Link>
    </PageHead>
    <div className="write-page">
      <section className="surface write-fields">
        <div className="write-pair">
          <label>章节<select aria-label="所属章节" value={chapter} onChange={e=>{
            const chapter=e.target.value
            select(chapter);patch({topic:data.topics.find(tp=>tp.chapter===chapter)!.id})
          }}>
            {data.subjects.map(s=><optgroup label={subjectName(s,t)} key={s}>{data.chapters.filter(c=>c.subject===s).map(c=>
              <option key={c.id} value={c.id}>{c.title}</option>)}</optgroup>)}
          </select></label>
          <label>考点<select aria-label="所属考点" value={v.topic} onChange={e=>patch({topic:e.target.value})}>
            {active.map(tp=><option value={tp.id} key={tp.id}>{tp.title}</option>)}
          </select></label>
        </div>
        <div className="write-format">
          <Segments label="录入题型" value={v.kind} options={[[ 'choice','单选题'],['fill','填空题'],['written','解答题']] as const}
            onChange={kind=>patch({kind,points:+v.points===points?String(kind==='written'?10:5):v.points})}/>
          <label>分值<input aria-label="分值" type="number" min="1" max="150" inputMode="numeric" value={v.points} onChange={e=>patch({points:e.target.value})}/></label>
        </div>
        <label>来源或标签 <small>选填</small>
          <input aria-label="来源或标签" maxLength={80} placeholder="例如 周末模拟卷 · 第 8 题" value={v.source} onChange={e=>patch({source:e.target.value})}/>
        </label>
        <label>题干<textarea aria-label="题干" rows={4} maxLength={2400} placeholder={'例如 计算 $\\int_0^1 x^2\\,dx$。'} value={v.prompt} onChange={e=>patch({prompt:e.target.value})}/></label>
        <details className="writing-help">
          <summary>常用公式怎么输入？</summary>
          <p>写在同一行，前后各加一个 $。也可从讲义复制 LaTeX 后补上这两个符号。</p>
          {['\\frac{1}{2}','\\sqrt{x+1}','\\lim_{x\\to 0}\\frac{\\sin x}{x}','\\int_0^1 x^2\\,dx'].map(s=><div key={s}><code>{'$'+s+'$'}</code><Rich s={'$'+s+'$'}/></div>)}
        </details>
        {v.kind==='choice'&&<div className="writing-choices">
          <h3>选项 <small>点字母标出正确答案</small></h3>
          {v.options.map((s,i)=><div key={i}>
            <button aria-pressed={v.key===answerLetters[i]} aria-label={'正确选项 '+answerLetters[i]} onClick={()=>patch({key:answerLetters[i]})}>{answerLetters[i]}</button>
            <input aria-label={'选项 '+answerLetters[i]} value={s} maxLength={360} onChange={e=>patch({options:v.options.map((text,j)=>i===j?e.target.value:text)})}/>
          </div>)}
        </div>}
        {v.kind==='fill'&&<label>自动核对的数值 <small>选填</small>
          <input aria-label="参考数值" value={v.number} maxLength={150} placeholder="例如 1/2、sqrt(2)、pi" onChange={e=>patch({number:e.target.value})}/>
          <small>多空题、区间和含变量的结果请留空，答案写在解析中，作答后自己评分。</small>
        </label>}
        <label>参考解析 <small>换行分步，最多 12 步</small>
          <textarea aria-label="参考解析" rows={5} value={v.solution} maxLength={14411} placeholder="写出思路、计算过程和最终答案。" onChange={e=>patch({solution:e.target.value})}/>
        </label>
        <div className="between wrap writing-status">
          <span className="meta">{recovered?'草稿暂存在此标签页，关闭前请保存。':changed?'此浏览器未暂存草稿，离开前请保存。':'保存后的题目只存于此浏览器。'}</span>
          {changed&&<button className="text-link" onClick={()=>ask(true)}>撤销本次录入</button>}
        </div>
      </section>
      <aside className="surface write-preview">
        <Section title="题目预览" meta={kinds[v.kind]+' · '+(v.points||0)+' 分'}/>
        <p className="meta">{names[t]}　/　{titleOf(v.topic)}</p>
        <div className="draft-body">
          <div className="personal-text"><Rich s={v.prompt||'输入题干后，会在这里显示公式。'}/></div>
          {v.kind==='choice'&&v.options.map((s,i)=><div className="draft-choice" key={i}>
            <span>{answerLetters[i]}.</span><div><Rich s={s||'…'}/></div>{v.key===answerLetters[i]&&<Check/>}
          </div>)}
          <div className="writing-solution">
            <h3>{v.kind==='choice'?'参考答案　'+(v.key||'待指定'):reference?'自动核对数值':'对照解析自评'}</h3>
            {reference&&<Rich s={'$'+reference.formula+'$'}/>}
            {v.solution.split(/\r?\n/).filter(s=>s.trim()).slice(0,12).map((s,i)=><p key={i}>{i+1}　<Rich s={s}/></p>)}
          </div>
        </div>
        {error&&<p role="alert" className="amber">{error}</p>}
        <div className="actions">
          <button className="btn primary" disabled={busy} onClick={()=>void keep(false)}><Save/>{id?'保存新版':'保存题目'}</button>
          <button className="btn" disabled={busy} onClick={()=>void keep(true)}>保存并练习<ArrowRight/></button>
        </div>
      </aside>
    </div>
    {clear&&<Ask title="撤销尚未保存的录入" close={()=>ask(false)} yes={()=>{remove();set(newWriting(topic,original));select(data.topicsMap.get(topic)!.chapter);ask(false);fail('')}} confirm="撤销录入">本次输入的未保存内容将丢失，已经保存的题目不受影响。</Ask>}
  </>
}

function Collection(){
  const {t,data,h,message,report}=useRoom()
  const [archived,view]=useState(false),[word,filter]=useState(''),[at,move]=useState(1)
  const [pending,ask]=useState<Question>(),[incoming,preview]=useState<QuestionFile>()
  const [busy,lock]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const items=data.personal.filter(q=>!data.holds.has(q.id))
  const pool=activePersonal(data),hidden=data.personal.length-items.length
  const pageSize=12
  const results=items.filter(q=>!!q.personal?.archived===archived&&match([q.personal?.source,titleOf(q.topic),chapterName(q.chapter),q.prompt,kinds[q.kind]].join(' '),word))
  const page=Math.min(at,Math.max(1,Math.ceil(results.length/pageSize)))
  const rows=results.slice((page-1)*pageSize,page*pageSize)
  const save=async()=>{
    try{download(names[t]+'-我的题目-'+localDay(Date.now())+'.json',JSON.stringify(await exportQuestions(db,t),null,2))}
    catch(e){report(e)}
  }
  const read=async(file:File)=>{
    try{
      if(file.size>128*1048576)throw Error('请检查文件，题目文件大小不能超过 128 MiB。')
      preview(questionFile(t,JSON.parse((await file.text()).replace(/^\uFEFF/,''))))
    }catch(e){report(e instanceof SyntaxError?Error('请选择导出的 JSON 题目文件。'):e)}
  }
  const confirm=async()=>{
    if(busy)return
    lock(true)
    try{
      if(pending){
        await archiveQuestion(db,t,pending.id,!pending.personal?.archived)
        message(pending.personal?.archived?'已恢复题目':'已移到归档')
        ask(undefined)
      }else if(incoming){
        const {added,skipped}=await mergeQuestions(db,t,incoming)
        message('已加入 '+added+' 道题，跳过 '+skipped+' 道已有题。')
        preview(undefined);filter('');move(1);view(false)
      }
    }catch(e){report(e)}finally{lock(false)}
  }
  return <>
    <PageHead title="我的题目" sub={names[t]+' · 录入题目后可单独练习、加入试卷或与真题混练。题目保存在当前浏览器，按卷种分别管理。'}>
      <Link className="btn primary" to="/mine?new=1"><Plus/>录入题目</Link>
      <button className="btn" onClick={()=>input.current?.click()}><Import/>导入题目</button>
      <button className="btn" disabled={!items.length||!!hidden} onClick={()=>void save()}><Download/>导出题目</button>
      <input hidden type="file" ref={input} data-import="mine" accept=".json,application/json" onChange={e=>{
        const file=e.target.files?.[0];if(file)void read(file)
        e.target.value=''
      }}/>
    </PageHead>
    <div className="mine-layout">
      <section className="mine-list">
        <div className="between wrap mine-tools">
          <Segments label="我的题目范围" value={archived?'archive':'active'} options={[[ 'active','在练 ('+pool.length+')'],['archive','归档 ('+(items.length-pool.length)+')']] as const} onChange={v=>{view(v==='archive');move(1)}}/>
          <SearchBox value={word} onChange={v=>{filter(v);move(1)}} placeholder="搜题干、来源或考点"/>
        </div>
        {!!hidden&&<p className="info-copy">有 {hidden} 道题正在考试中，交卷后再查看、修改或导出。</p>}
        {rows.map(q=><article className="surface personal-row" key={q.id} data-id={q.id}>
          <div className="between wrap"><div className="actions">
            <span className="tiny-tag">{kinds[q.kind]}</span>
            <Link className="text-link" to={'/topic/'+q.topic}>{titleOf(q.topic)}<ChevronRight/></Link>
            <small>{q.points} 分{q.personal?.source?'　·　'+q.personal.source:''}</small>
          </div><Star id={q.id} kind="question"/></div>
          <Link className="personal-text" to={'/question/'+q.id}><Rich s={q.prompt}/></Link>
          <div className="between wrap">
            <div className="actions">
              <Link className="text-link accent" to={'/question/'+q.id}>{h.used.has(q.id)?'再做一遍':'开始作答'}<ArrowRight/></Link>
              {!archived&&<Add id={q.id} label/>}
            </div>
            <div className="actions">
              {!archived&&<Link className="text-link" to={'/mine?edit='+q.id}><FilePenLine/>修订</Link>}
              <button className="text-link" onClick={()=>ask(q)}>{archived?<><ArchiveRestore/>恢复</>:<><Archive/>归档</>}</button>
            </div>
          </div>
        </article>)}
        {!rows.length&&<div className="surface">
          <Empty icon={<FilePlus2/>} title={word?'没有找到对应的题目':archived?'还没有归档题目':'从一道值得再做的题开始'}>
            {word?<button className="btn" onClick={()=>filter('')}>清空搜索</button>:archived?'旧版本和暂时不练的题会保存在这里。':<>
              <p>把题干、选项和自己的解法放在一起，保存后就能按考点组题。</p>
              <Link className="btn primary" to="/mine?new=1"><PenLine/>写第一题</Link></>}
          </Empty>
        </div>}
        <Pager page={page} total={results.length} size={pageSize} noun="题" onPage={v=>{move(v);window.scrollTo(0,0)}}/>
      </section>
      <aside className="surface mine-help">
        <h2>练习与组卷</h2>
        {pool.length>0&&<Link className="btn block primary" to="/custom?source=personal">只练我的题目<ArrowRight/></Link>}
        <Link className="btn block" to="/custom"><SlidersHorizontal/>自定义练习</Link>
        <Link className="btn block" to="/build?source=personal">手动组卷</Link>
        <p>想和真题一起练，在自定义练习的题目来源里勾选“我的题目”。归档只影响新选题，原有草稿和记录保留原题。</p>
        <h3>换设备或换站点</h3>
        <p>导出题目会包含本卷的题干、解析、来源和归档版本。只迁移题目时，在新站点导入这个文件。同编号题不会重复添加。</p>
        <Link to="/settings?tab=backup" className="text-link accent">连同作答和笔记一起备份<ArrowRight/></Link>
      </aside>
    </div>
    {pending&&<Ask title={archived?'恢复到在练题目':'将题目归档'} close={()=>ask(undefined)} confirm={archived?'恢复题目':'确认归档'} yes={()=>void confirm()}>
      {archived?'恢复后可再次用于练习和手动组卷。':'归档后暂时不参与新选题。已有试卷、作答和笔记不变，可随时恢复。'}
    </Ask>}
    {incoming&&<Dialog title="导入我的题目" close={()=>preview(undefined)}>
      <div className="modal-copy"><p>{names[t]}共 {incoming.entries.length} 道自录题，含 {incoming.entries.filter(v=>v.personal.archived).length} 道归档题。</p>
        <p>只添加未录入的题，保留现有题目与作答。同一编号存在内容冲突时会取消整个导入。</p></div>
      <div className="modal-foot"><button className="btn" onClick={()=>preview(undefined)}>取消</button><button className="btn primary" disabled={busy} onClick={()=>void confirm()}>确认导入</button></div>
    </Dialog>}
  </>
}

export default function Mine(){
  const {data,t,note,loaded}=useRoom()
  const [params]=useSearchParams()
  const {key}=useLocation()
  // The write transaction can finish before Dexie publishes the new list.
  // Don't briefly show the archived original or an unavailable question.
  const [saved,setSaved]=useState<{key:string,track:number,qid:string,study:boolean}>()
  const onSaved:AfterSave=(qid,study)=>setSaved({key,track:t,qid,study})
  if(!loaded)return <Loading/>
  if(saved?.key===key&&saved.track===t){
    if(!data.byId.has(saved.qid))return <><Loading label="已保存，正在读取题目"/><Link className="btn" to="/mine" replace>返回我的题目</Link></>
    return <Navigate replace to={saved.study?'/question/'+saved.qid:'/mine'}/>
  }
  const id=params.get('edit')??undefined
  if(id){
    const hold=data.holds.get(id)
    if(hold)return <StudyHold hold={hold}/>
    const personal=note('question',id)?.personal
    if(!personal||personal.archived)return <Empty title="这道题未收录或已归档"><Link className="btn" to="/mine">我的题目</Link></Empty>
    return <Editor key={id} onSaved={onSaved} id={id} topic={personal.entry.topic} original={personal.entry}/>
  }
  const topic=data.topicsMap.get(params.get('topic')??'')??data.topics[0]
  return params.has('new')?<Editor key={'new-'+t} onSaved={onSaved} topic={topic.id}/>:<Collection key={t}/>
}
