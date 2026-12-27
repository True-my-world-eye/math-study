import {useEffect,useState,useRef,useCallback} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {hasPrimary} from '../core/primary'
import {website,withExams} from '../core/edition'
import {useInstalledUpdate} from '../ui/useInstalledUpdate'
import {ArrowRight,BookOpen,Check,Database,Download,HardDrive,Import,Monitor,Moon,RefreshCw,Sun,Trash2,X} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Ask,Crumbs,cx,Dialog,Loading,PageHead,ReadingSize,Section,TrackPick} from '../ui/Kit'
import {CountInput} from '../ui/Bank'
import {checkBackup,exportBackup,mergeBackup} from '../core/exchange'
import {download} from '../core/review'
import {backupParts,forTrack,importLimit} from '../core/backup-files'
import {localDay,showTime} from '../core/history'
import {names} from '../core/model'
import {db} from '../core/store'
import {checkBundle,forgetBundle,inspectOffline,megabytes,removeIncomplete,saveBundle,type Bundle,type SavedBundle} from '../core/cache'

function Preferences(){
  const {p,t,theme,toggleTheme,switchTrack,profile,message}=useRoom()
  const [size,change]=useState(p.dailySize)
  const [annual,choose]=useState(p.includeAnnual)
  useEffect(()=>choose(p.includeAnnual),[p.includeAnnual,t])
  useEffect(()=>change(p.dailySize),[p.dailySize])
  return <section className="surface pad prefs">
    <h2><Monitor/>学习偏好</h2>
    <div className="preference-row">
      <div><h3>当前卷种</h3><p>三种卷的笔记、进度和保留年份分开保存。</p></div>
      <TrackPick value={t} onChange={n=>switchTrack(n,'/settings')}/>
    </div>
    <div className="preference-row">
      <div><h3>页面外观</h3><p>主题与字号适用于所有卷种。</p></div>
      <button className="btn small" onClick={toggleTheme}>{theme==='dark'?<><Sun/>切换浅色</>:<><Moon/>切换深色</>}</button>
    </div>
    <div className="preference-row">
      <div><h3>正文字号</h3><p style={{fontSize:'var(--reading-size)',color:'var(--text)'}}>例题和解析会按这个字号排版。</p></div>
      <ReadingSize/>
    </div>
    <div className="preference-row">
      <div><h3>默认练习题数</h3><p>用于专项、重练和自测，每组 1 至 50 题。</p></div>
      <div className="row"><CountInput n={size} set={change} max={50} label="默认练习题数"/><button className="btn small" disabled={!size||size===p.dailySize} onClick={()=>void profile(v=>v.dailySize=size).then(ok=>{if(ok)message('默认题数已更新')})}>保存</button></div>
    </div>
    <div className="preference-row">
      <div><h3>默认混合历年真题</h3><p>影响专项练习和模拟卷的初始来源。保留年份始终隐藏。</p></div>
      <label className="check-line"><input aria-label="默认混合历年真题" type="checkbox" checked={annual} onChange={e=>{
          const on=e.target.checked
          choose(on)
          void profile(v=>v.includeAnnual=on).then(ok=>{if(!ok)choose(!on)})
        }}/>{annual?'已开启':'已关闭'}</label>
    </div>
  </section>
}
function Backup(){
  const {report,message,t}=useRoom()
  const [scope,select]=useState('all')
  const [split,show]=useState<{name:string,files:ReturnType<typeof backupParts>}>()
  const [downloaded,mark]=useState<number[]>([])
  const [imported,preview]=useState<ReturnType<typeof checkBackup>>()
  const [update,toggle]=useState(false),[busy,lock]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const exportFile=async()=>{
    lock(true)
    try{
      const all=await exportBackup(db)
      const files=backupParts(scope==='current'?forTrack(all,t):all)
      const name='数学复习室-'+(scope==='current'?names[t]+'-':'')+localDay(all.exported)
      if(files.length>1){mark([]);show({name,files});return}
      download(name+'.json',JSON.stringify(files[0]))
      message('已生成'+(scope==='current'?names[t]:'三种卷')+'的学习记录备份')
    }catch(e){report(e)}finally{lock(false)}
  }
  const load=async(file:File)=>{
    lock(true)
    try{
      if(file.size>importLimit)throw Error('文件超过 128 MiB，请核对是否为学习记录备份。')
      const raw=await file.text()
      preview(checkBackup(JSON.parse(raw.replace(/^\uFEFF/,''))))
      toggle(false)
    }catch(e){report(e instanceof SyntaxError?Error('无法读取 JSON，请选择复习室生成的备份文件。'):e)}
    finally{lock(false);if(input.current)input.current.value=''}
  }
  const confirm=async()=>{
    lock(true)
    try{
      const {changed,skipped}=await mergeBackup(db,imported,update)
      preview(undefined)
      message('已写入 '+changed+' 条，保留本机已有记录 '+skipped+' 条')
    }catch(e){preview(undefined);report(e)}finally{lock(false)}
  }
  return <section className="surface pad stack prefs backup-panel">
    <h2><Database/>备份与恢复</h2>
    <p className="sub">学习记录保存在当前浏览器的本机数据库。更换浏览器、访问地址或电脑之前，请先导出备份。清除站点数据也会删除记录。</p>
    <div className="actions">
      <select aria-label="备份范围" disabled={busy} value={scope} onChange={e=>select(e.target.value)}>
        <option value="all">全部三卷</option><option value="current">只导出{names[t]}</option>
      </select>
      <button className="btn primary" disabled={busy} onClick={()=>void exportFile()}><Download/>导出备份</button>
      <button className="btn" disabled={busy} onClick={()=>input.current?.click()}><Import/>导入备份</button>
      <input hidden ref={input} aria-label="本机备份文件" type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
    </div>
    <div className="info-copy">JSON 文件含所选卷种的作答内容、分数、笔记、收藏、全程复习书签、概念及找错首答、自录题和解析、固定题单、手写演算、单题及组卷草稿、常用筛选和预设。请保存在私人目录。原题图片、教材、离线副本及外观设置不随记录导出。</div>
    {split&&<Dialog title="分卷保存大文件" close={()=>show(undefined)}>
      <div className="modal-copy stack">
        <p>这次备份比较大，已分成 {split.files.length} 个文件。请逐个下载，恢复时逐个导入。文件中会重复包含少量关联记录，导入时自动去重。</p>
        {split.files.map((b,j)=><button key={j} className="btn" onClick={()=>{
          download(split.name+'-'+(j+1)+'共'+split.files.length+'份.json',JSON.stringify(b))
          mark(a=>a.includes(j)?a:[...a,j])
        }}>{downloaded.includes(j)?<Check/>:<Download/>}第 {j+1} 份 · {b.runs.length} 条作答，{b.pads?.length??0} 份演算</button>)}
      </div>
      <div className="modal-foot"><button className="btn" onClick={()=>show(undefined)}>关闭</button></div>
    </Dialog>}
    {imported&&<Dialog wide title="核对备份内容" close={()=>{if(!busy)preview(undefined)}}>
      <div className="modal-copy stack">
        <p>导出时间　{new Date(imported.exported).toLocaleString('zh-CN')}</p>
        <div className="responsive-table"><table className="data-table">
          <thead><tr><th>卷种</th><th>作答</th><th>资源记录</th><th>自录题</th><th>题单</th><th>演算</th><th>偏好</th><th>预设</th></tr></thead>
          <tbody>{([1,2,3] as const).map(n=><tr key={n}><td>{names[n]}</td>
            <td>{imported.runs.filter(v=>v.track===n).length}</td><td>{imported.notes.filter(v=>v.track===n).length}</td><td>{imported.notes.filter(v=>v.track===n&&v.personal).length}</td><td>{imported.sets?.filter(v=>v.track===n).length??0}</td><td>{imported.pads?.filter(v=>v.track===n).length??0}</td><td>{imported.profiles.some(v=>v.track===n)?'有':'无'}</td><td>{(imported.profiles.find(v=>v.track===n)?.presets?.length??0)+(imported.profiles.find(v=>v.track===n)?.mixes?.length??0)}</td>
          </tr>)}</tbody>
        </table></div>
        <p>默认只补充不存在的记录。导入计时卷时，仍按最初的截止时间判断是否到时。</p>
        <label className="check-line"><input type="checkbox" checked={update} onChange={()=>toggle(!update)}/>发生冲突时，用时间较新的备份记录覆盖旧记录</label>
        {update&&<p className="amber">将比较每条作答、资源、题单、演算和卷种偏好的更新时间。单条记录会整体替换，导入前建议另存本机备份。</p>}
      </div>
      <div className="modal-foot"><button disabled={busy} className="btn" onClick={()=>preview(undefined)}>取消</button><button disabled={busy} className="btn primary" onClick={()=>void confirm()}>确认导入</button></div>
    </Dialog>}
  </section>
}
type Stage={id:string,done:number,total:number,check:boolean}
function OfflinePanel(){
  const {message,report,reload,t}=useRoom()
  const [info,update]=useState<Awaited<ReturnType<typeof inspectOffline>>>()
  const [busy,set]=useState<Stage>()
  const [remove,ask]=useState<SavedBundle>()
  const [warning,warn]=useState('')
  const worker=useInstalledUpdate()
  const [live,control]=useState(false)
  const abort=useRef<AbortController>(null)
  const refresh=useCallback(async()=>{
    if(!('serviceWorker' in navigator)||!('caches' in window)){warn(website?'当前环境不支持离线启动。可在线学习，离线使用请通过 HTTPS 在受支持的浏览器打开。':'此浏览器不支持应用离线启动。打开本机服务后可照常复习。');return}
    try{
      warn('')
      control(!!navigator.serviceWorker.controller)
      const snapshot=await inspectOffline()
      update(snapshot)
    }catch(e){warn('无法查看本机缓存，请检查浏览器的存储权限。');report(e)}
  },[report])
  useEffect(()=>{
    void refresh()
    const changed=()=>void refresh()
    navigator.serviceWorker?.addEventListener('controllerchange',changed)
    window.addEventListener('focus',changed)
    return ()=>{navigator.serviceWorker?.removeEventListener('controllerchange',changed);window.removeEventListener('focus',changed);abort.current?.abort()}
  },[refresh])
  useEffect(()=>{
    const prevent=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
    if(busy)window.addEventListener('beforeunload',prevent)
    return ()=>window.removeEventListener('beforeunload',prevent)
  },[!!busy])
  const run=async(b:Bundle,check=false)=>{
    if(busy)return
    const ctrl=new AbortController()
    abort.current=ctrl
    const progress=(done:number,total:number)=>set({id:b.id,done,total,check})
    progress(0,b.files.length)
    try{
      if(check)await checkBundle(b,progress,ctrl.signal)
      else await saveBundle(b,progress,ctrl.signal)
      message(check?'校验通过，共 '+b.files.length+' 个文件':'已保存 '+b.label)
    }catch(e){
      if(ctrl.signal.aborted)message('已取消，之前保存的副本仍可使用。')
      else report(e instanceof TypeError?Error('请保持本机服务运行，确认有足够的存储空间后重试。'):e)
    }finally{
      set(undefined);abort.current=null
      await refresh()
    }
  }
  const drop=async()=>{
    try{if(remove)await forgetBundle(remove.id);ask(undefined);message('已移除浏览器中的离线副本');await refresh()}
    catch(e){ask(undefined);report(e)}
  }
  const refreshMaterials=()=>{
    reload()
    void refresh()
    if(import.meta.env.PROD&&navigator.serviceWorker){
      void navigator.serviceWorker.getRegistration().then(reg=>{
        if(reg&&!reg.installing&&!reg.waiting)return reg.update()
      }).catch(()=>{/* The app may be running from an offline copy. */})
    }
  }
  const applyUpdate=()=>{
    if(worker?.state!=='installed'){void refresh();return}
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
    worker.postMessage('MATH_UPDATE')
  }
  const groups=info?.groups.slice().sort((a,b)=>Number(b.id===String(t))-Number(a.id===String(t)))??[]
  const list=[...groups,...(info?.saved.filter(s=>!groups.some(g=>g.id===s.id))??[])]
  return <section className="surface pad stack prefs offline-panel">
    <div className="between wrap"><h2><HardDrive/>离线管理</h2>
      <div className="actions">{worker&&<button className="btn small primary" onClick={applyUpdate} disabled={!!busy}>应用新版本</button>}
        <button className="text-link" disabled={!!busy} onClick={refreshMaterials}><RefreshCw/>刷新资料</button>
      </div>
    </div>
    {worker&&<p className="info-copy">更新离线版会重新加载此页，保留笔记、进度和已保存的草稿。请先保存其他复习页的作答，等计时练习结束再更新。</p>}
    {website?<p className="sub">首次打开时会在浏览器里保存课程、公式、练习{withExams&&'和三卷真题及解析'}。离线时仍可通过同一地址阅读，请在个人设备使用。清除网站数据前先导出学习记录。</p>:<p className="sub">本机服务运行时，无需联网即可使用本机全部资料。希望停掉服务后继续使用时，先在这里保存所需卷种和教材，在同一浏览器用原地址打开。副本只存放在本机，浏览器空间不足时可能被回收。</p>}
    {warning?<p className="amber">{warning}</p>:!info?<Loading/>:<>
      <div className="offline-summary">
        <div><strong className={cx(info.core&&live?'mint':'amber')}>{info.core&&live?'基础应用已可离线启动':import.meta.env.PROD?'等待完成离线安装':'开发模式不启用离线安装'}</strong>
          <p>{withExams?'讲义、真题、题图与分步解析一同保存。':'讲义、原创题、公式和实验随基础应用保存。'}{hasPrimary&&'教材原页只在打开时联网读取。离线看原书可选设备上的随身书架。'}</p></div>
        <div className="meta">{info.estimate.usage!==undefined&&'当前站点约占 '+megabytes(info.estimate.usage)}{!website&&<><br/>已保存 {info.saved.length} 组资料</>}</div>
      </div>
      {!website&&<>
      {busy&&<div className="info-copy">正在{busy.check?'校验':'保存'}，请保持本页打开。离开本页会取消本次操作，已完成的副本会保留。</div>}
      {list.length?<div className="bundle-list">{list.map(b=>{
        const existing=info.saved.find(s=>s.id===b.id)
        const current=existing&&existing.version===b.version
        const running=busy&&busy.id===b.id
        return <div className="bundle" key={b.id} data-id={b.id}>
          <div className="bundle-name">
            <strong>{b.label}</strong>
            <div className="meta">{megabytes(b.bytes)}　·　{'files' in b?b.files.length:b.items} 个文件
              {existing&&<span className={current?'mint':'amber'}>　{current?'已保存 '+showTime(existing.time):'可更新'}</span>}</div>
          </div>
          {running?<div className="bundle-progress">
            <progress value={busy.done} max={busy.total}/><span>{busy.done} / {busy.total}</span>
            <button className="icon" title="取消" aria-label="取消操作" onClick={()=>abort.current?.abort()}><X/></button>
          </div>:<div className="actions">
            {current&&'files' in b&&<button disabled={!!busy} className="text-link" onClick={()=>void run(b,true)}><Check/>校验</button>}
            {'files' in b&&<button className={cx('btn small',!existing&&'primary')} disabled={!live||!info.core||!!busy} onClick={()=>void run(b)}>{current?'重新保存':existing?'更新副本':'保存离线副本'}</button>}
            {existing&&<button className="icon" onClick={()=>ask(existing)} title="移除离线副本" aria-label={'移除 '+b.label+' 离线副本'} disabled={!!busy}><Trash2/></button>}
          </div>}
        </div>
      })}</div>:<p className="sub">未取得本机资料清单。服务停用时，需要先启动服务才能添加副本。</p>}
      {info.partials>0&&<div className="actions"><button className="btn small" disabled={!!busy} onClick={()=>void removeIncomplete().then(refresh).catch(report)}>清理未完成的副本</button></div>}
      <p className="meta">教材副本同时包含共用的目录和文字检索索引，停服时可看到未保存书目的入口。要查看对应扫描页，需保存该册或重新打开本机服务。保存和校验会逐文件核对摘要。</p>
      </>}
    </>}
    {remove&&<Ask title="移除本组离线副本" confirm="移除副本" danger close={()=>ask(undefined)} yes={()=>void drop()}>{remove.label} 将从浏览器的离线存储中移除。原始文件、学习记录和其他资料组不受影响。</Ask>}
  </section>
}
export default function Settings(){
  const [params]=useSearchParams()
  useEffect(()=>{
    const tab=params.get('tab')
    if(tab!=='offline'&&tab!=='backup')return
    const frame=requestAnimationFrame(()=>document.querySelector('.'+tab+'-panel')?.scrollIntoView({block:'start'}))
    return ()=>cancelAnimationFrame(frame)
  },[params])
  return <>
    <Crumbs items={['设置与备份']}/>
    <PageHead title="设置与备份" sub="学习记录保存在当前浏览器。换设备或换站点时，从这里导出和恢复。"><Link className="btn" to="/sources"><BookOpen/>资料说明<ArrowRight/></Link></PageHead>
    <div className="grid cols2"><Preferences/><Backup/></div>
    <div className="settings-gap"/>
    <OfflinePanel/>
    <div className="settings-gap"/>
    <div className="surface pad">
      <Section title="常用快捷键"/>
      <div className="key-hints">
        <span><kbd>Ctrl K</kbd> 全站搜索</span><span><kbd>←</kbd> <kbd>→</kbd> 切题或翻页</span><span><kbd>A – D</kbd> 选择答案</span><span><kbd>Ctrl Enter</kbd> 保存笔记</span><span><kbd>Esc</kbd> 退出专注</span>
      </div>
    </div>
  </>
}
