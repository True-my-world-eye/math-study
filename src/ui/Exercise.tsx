import {useState,useEffect,useRef,type ReactNode} from 'react'
import {Scratch} from './Scratch'
import {Link,useParams} from 'react-router-dom'
import {ArrowRight,Check,ChevronDown,ChevronRight,Lightbulb,PenLine,RefreshCw,TriangleAlert} from 'lucide-react'
import {Add,Star,SheetImage,cx,TopicLink} from './Kit'
import {Rich} from './Math'
import {HintLadder,Walkthrough} from './Coaching'
import {ReplayLink} from './ReplayLink'
import {useRoom} from './Room'
import {answerLetters,kinds,origin,type Question} from '../core/model'
import {AnnualStem,Figure,type ShowChoices} from './AnnualStem'
import {NumberEntry} from './NumberEntry'
import {stepLink} from '../core/step-cards'
import {paperLink} from '../core/select'
import {secondary,titleOf} from '../core/library'
import {answered,complete,nextVariant,stepPoints,scored,reasons,type Reason,type Item} from '../core/run'

export const isPick=(q:Question)=>q.kind==='choice'||q.kind==='judge'
export const lettersFor=(q:Question)=>q.kind==='judge'?answerLetters.slice(0,2):answerLetters
export function answerText(q:Question){
  if(q.kind==='judge')return q.answer==='A'?'正确':'错误'
  return q.answer??''
}
export function Stem({q,eager=false,print=false,choices}:{q:Question,eager?:boolean,print?:boolean,choices?:ShowChoices}){
  if(q.paper)return print&&!q.paper.typeset?<SheetImage q={q} eager={eager} zoom={false}/>:<AnnualStem key={q.id} q={q} eager={eager} choices={choices}/>
  return <><div className={cx('question-text',q.personal&&'personal-text')}><Rich s={q.prompt}/></div>{choices?.(q.options)}</>
}
export function StaticOptions({q}:{q:Question}){
  if(q.paper?.typeset||!q.options)return null
  return <div className="static-options">{q.options.map((s,j)=><div key={j}><b>{answerLetters[j]}.</b><Rich s={s}/></div>)}</div>
}
export function ItemHeading({q,i,number,exam=false}:{q:Question,i:Item,number?:number,exam?:boolean}){
  const original=!!q.paper&&q.points!==i.points
  return <div className="item-heading">
    {number!==undefined&&<h2>第 {number} 题</h2>}
    <span className="pill on">{kinds[q.kind]}</span>
    <span className="item-points">{q.paper&&q.paper.year<1997?'练习 ':''}{i.points} 分</span>
    {q.paper?.printedPoints&&<span className="meta">题面标注 {q.paper.printedPoints} 分</span>}
    {q.paper?.year===2027&&<span className="tiny-tag amber">回忆版</span>}
    {q.paper?.debated&&<span className="tiny-tag amber">题设存疑 · 自评</span>}
    {q.paper?.outside&&<span className="tiny-tag amber">旧纲</span>}
    {original&&<span className="meta">按本卷分值计</span>}
    <span className="push"/>
    <Star kind="question" id={q.id}/>{!exam&&<Add id={q.id}/>}
  </div>
}
function TypedAnswer({q,i,answer}:{q:Question,i:Item,answer:(v:string)=>void}){
  const [text,set]=useState(i.response)
  const focused=useRef(false)
  useEffect(()=>{if(!focused.current||i.openedAt)set(i.response)},[i.response,i.openedAt])
  const written=q.kind==='written'
  const update=(v:string)=>{set(v);answer(v)}
  const common={value:text,readOnly:!!i.openedAt,disabled:!!i.paperWork&&!i.openedAt,
    onFocus:()=>{focused.current=true},onBlur:()=>{focused.current=false},autoComplete:'off',spellCheck:false}
  if(i.openedAt)return <div className="typed-recap">
    <span>我的作答</span><div>{i.response||(!i.paperWork?'未作答':'已在纸上作答')}</div>
  </div>
  return <div className="typed-response">
    {!written&&q.answer?<NumberEntry {...common} onChange={update}/>:<label>
      <span>{written?'解题过程':'我的答案'}</span>
      {written?<textarea {...common} maxLength={5000} placeholder="写下关键步骤和结论，也可以勾选下方的纸上作答。" onChange={e=>update(e.target.value)}/>:
        <input type="text" {...common} maxLength={500} placeholder="填写答案，交卷后对照解析自评" onChange={e=>update(e.target.value)}/>}
    </label>}
    {!q.answer&&!written&&!i.paperWork&&<p className="meta">本题对照解析自评。多空题请按顺序填写。</p>}
  </div>
}
export function Response({q,i,answer,paper,practice=false,run}:{q:Question,i:Item,run?:string,answer:(v:string)=>void,paper:()=>void,practice?:boolean}){
  const {data}=useRoom()
  const tp=data.topicsMap.get(q.topic)
  const {id:from}=useParams()
  const [hinted,show]=useState('')
  const hint=hinted===q.id
  const frozen=!!i.openedAt
  return <div className="question-response">
    <Stem q={q} eager choices={isPick(q)?(options,drawings)=><>
      <div className={cx('choices',!!drawings&&'picture-choices',!options&&'letters-only',q.kind==='judge'&&'judge',frozen&&'locked')}>
        {lettersFor(q).map((letter,j)=>{
          const chosen=letter===i.response,right=frozen&&q.answer===letter,wrong=frozen&&!!q.answer&&chosen&&!right
          const choice=(image?:ReactNode)=><button type="button" key={letter} aria-pressed={chosen} aria-label={options&&!image?undefined:'选项 '+letter} className={cx('answer-option',chosen&&'chosen',right&&'right',wrong&&'incorrect')} disabled={frozen||i.paperWork} onClick={()=>answer(chosen?'':letter)}>
            <b>{letter}</b>{image??(options&&<span><Rich s={options[j]}/></span>)}{right&&<Check/>}
          </button>
          return drawings?<Figure key={letter} q={q} label={'选项 '+letter} rect={drawings[j]} render={choice}/>:choice()
        })}
      </div>
      {frozen&&<p className="choice-recap">我的选择　<strong>{i.response?(q.kind==='judge'?i.response==='A'?'正确':'错误':i.response):i.paperWork?'纸上作答':'未选'}</strong></p>}
    </>:undefined}/>
    {!isPick(q)&&<TypedAnswer q={q} i={i} answer={answer}/>}
    {!frozen&&<div className="answer-access">
      <label className="check-line"><input type="checkbox" checked={!!i.paperWork} onChange={paper}/>已在纸上作答，稍后自评</label>
      {practice&&q.teaching?.card&&<Link className="text-link accent" to={stepLink(q.id)} state={{from}}>试做关键一步</Link>}
      {practice&&(tp||q.teaching)&&<button className="text-link" onClick={()=>show(hint?'':q.id)} aria-expanded={hint}><Lightbulb/>{hint?'收起提示':'思路提示'}<ChevronDown className={cx(hint&&'flip')}/></button>}
    </div>}
    <Scratch qid={q.id} run={run} readonly={frozen} onPaper={!!i.paperWork} paper={paper} problem={<><Stem q={q}/><StaticOptions q={q}/></>}/>
    {!frozen&&practice&&hint&&(q.teaching?<HintLadder key={q.id} q={q}/>:tp&&<div className="info-copy hint-body">
      {q.paper?<><strong>考点回顾 · {tp.title}</strong><p><Rich s={tp.intuition}/></p></>:<Rich s={q.focus?.hint??tp.guide}/>}
    </div>)}
  </div>
}
export function Explanation({q,print=false,points=q.points,earned,response,at}:{q:Question,print?:boolean,points?:number,earned?:number[],response?:string,at?:number}){
  const [stepping,hide]=useState(at!==undefined)
  const [scan,open]=useState(at===undefined)
  const weights=(q.focus||earned)&&stepPoints(q,points)
  const show=q.answer&&q.kind!=='written'&&(!q.paper||q.kind!=='fill')
  return <div className="explanation">
    {q.paper?.correction&&<div className="trap errata"><TriangleAlert/><div><strong>版本与校勘提示</strong><p><Rich s={q.paper.correction}/></p></div></div>}
    {show&&!stepping&&<div className="answer-key"><span>参考答案</span><strong><Rich s={answerText(q)}/></strong>
      {q.options&&q.kind==='choice'&&q.answer&&q.options[answerLetters.indexOf(q.answer)]&&<Rich s={q.options[answerLetters.indexOf(q.answer)]}/>}
    </div>}
    {!print&&q.paper&&q.teaching&&<>
      <Walkthrough key={q.id} q={q} points={points} earned={earned} response={response} at={at} showAnswer={full=>{hide(!full);open(full)}} openScan={()=>open(true)}/>
      {!q.paper.typeset&&<h3 className="scan-source">{stepping?<button className="text-link" aria-expanded={scan} onClick={()=>open(!scan)}>{scan?'收起原页解析':'查看原页解析（含完整答案）'}<ChevronDown className={cx(scan&&'flip')}/></button>:'原页解析'}</h3>}
    </>}
    {q.paper?q.paper.typeset?null:scan&&<SheetImage key={q.id} q={q} part="a" eager zoom={!print}/>:<div className="solution-steps">
      {q.steps.map((s,index)=><div key={index}><span>{q.steps.length>1?index+1:'解'}</span><p><Rich s={s}/>{weights?.[index]&&<small className={cx('method-credit',earned&&earned[index]<weights[index]&&'partial')}>{earned?'得 '+earned[index]+' / '+weights[index]:'建议 '+weights[index]} 分</small>}</p></div>)}
    </div>}
    {!print&&q.replay&&<ReplayLink id={q.id} config={q.replay}/>}
  </div>
}
export function SourceLine({q}:{q:Question}){
  return <div className="source-line">
    {q.paper?<Link to={paperLink(q.paper)}>{origin(q)} <ChevronRight/></Link>:q.focus?<Link to={'/methods/'+q.focus.method}>{origin(q)}<ChevronRight/></Link>:q.personal?<Link to="/mine">{origin(q)}<ChevronRight/></Link>:<span>原创题</span>}

    <TopicLink id={q.topic}/>
    {secondary(q).map(tp=><TopicLink key={tp} id={tp}/>)}
  </div>
}
export function MorePractice({q}:{q:Question}){
  const {data,h,train}=useRoom()
  const next=nextVariant(q,data.bank,h.used)
  return <div className="actions">
    {next&&<button className="btn" onClick={()=>train([next],titleOf(next.topic)+' · 同考点练习')}><RefreshCw/>换一道同考点题</button>}
    {data.topicsMap.has(q.topic)&&<Link className="text-link" to={'/practice?topic='+q.topic}>更多练习 <ArrowRight/></Link>}
  </div>
}
export function ReasonPicker({value,onChange,correct=false}:{value?:Reason,correct?:boolean,onChange:(value?:Reason)=>void}){
  return <div className="reasons actions">
    <span>{correct?'复习原因':'失分原因'}</span>
    {reasons.map(r=><button className={cx('pill',r===value&&'on')} key={r} type="button" onClick={()=>onChange(value===r?undefined:r)} aria-pressed={value===r}>{r}</button>)}
  </div>
}
type Grading={q:Question,i:Item,onGrade:(value:number,rubric?:number[],cause?:Reason)=>void,onReason:(r?:Reason)=>void,advance:boolean}
export function Grade({q,i,onGrade,onReason,advance}:Grading){
  const {message}=useRoom()
  const [edit,toggle]=useState(false)
  const [mark,set]=useState(i.earned===undefined?'':String(i.earned))
  const [cause,why]=useState<Reason|undefined>(i.reason)
  const [steps,rate]=useState<number[]|undefined>(i.rubric)
  const total=i.points
  const weights=stepPoints(q,total)
  const byStep=(j:number,value:number)=>{
    const row=weights.map((_,index)=>steps?.[index]??0)
    row[j]=value;rate(row);set(String(row.reduce((a,b)=>a+b,0)))
  }
  const change=(v:string)=>{set(v);rate(undefined)}
  const submit=()=>{
    if(!mark||!Number.isInteger(+mark)||+mark<0||+mark>total){message('请填 0 到 '+total+' 的整数分',true);return}
    onGrade(+mark,steps,+mark===total&&!i.flag?undefined:cause)
    toggle(false)
  }
  if(!edit&&scored(i))return <div className="grade-score">
    <div className="between wrap">
      <div className="row">
        <strong className={complete(i)?'mint':'amber'}>{i.earned} / {total} 分</strong>
        <span className="meta">{i.mark==='self'?'自行评分':!answered(i)?'未作答':'自动核对'}</span>
      </div>
      <button className="text-link" onClick={()=>{set(String(i.earned));rate(i.rubric);why(i.reason);toggle(true)}}><PenLine/>调整分数</button>
    </div>
    {i.flag&&<p className="meta">已标记，满分也会收入错题本。取消标记不会改变得分。</p>}
    {(!complete(i)||i.flag)&&<ReasonPicker correct={complete(i)} value={i.reason} onChange={onReason}/>}
  </div>
  return <div className="grade-box stack">
    <div className="between">
      <h3>对照解析自评</h3>
      {edit&&<button className="text-link" onClick={()=>toggle(false)}>取消调整</button>}
    </div>
    {q.kind==='written'&&weights.length>0&&weights.length===(q.teaching?.steps.length??q.steps.length)?<div className="scoring-steps">
      <p className="meta">可按上面的步骤分配得分，也可直接给总分。拆分是本站的练习建议，不代表官方评分细则。</p>
      <div className="actions">{weights.map((w,j)=><label key={j} className="row">步骤 {j+1}{q.teaching&&<span className="credit-key"><Rich s={q.teaching.steps[j].title}/></span>}
        <select value={steps?.[j]??0} onChange={e=>byStep(j,Number(e.target.value))} aria-label={'步骤 '+(j+1)+' 得分'}>
          {Array.from({length:w+1},(_,k)=><option key={k} value={k}>{k} / {w}</option>)}
        </select></label>)}</div>
    </div>:<p className="meta">{q.paper&&q.kind==='written'?'请检查列式、关键变形、条件和最终结论。按参考解答估分，本站没有官方分步评分细则。':'请核对答案和等价写法。本次总分会计入练习记录。'}</p>}
    <div className="actions scoring-input">
      <label className="row"><input type="number" min={0} max={total} value={mark} placeholder="分数" onChange={e=>change(e.target.value)} aria-label="本题得分"/> / {total} 分</label>
      <button className="btn small" onClick={()=>change('0')}>零分</button>
      <button className="btn small" onClick={()=>change(String(total))}>满分</button>
    </div>
    {mark&&(+mark<total||i.flag)&&<ReasonPicker correct={+mark===total} value={cause} onChange={why}/>}
    <div className="actions"><button className="btn primary" onClick={submit} disabled={mark===''}><Check/>{advance&&!scored(i)?'确认并评下一题':'确认分数'}</button></div>
  </div>
}
