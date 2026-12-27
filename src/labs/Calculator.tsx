import {useMemo,useState} from 'react'
import {RotateCcw,Calculator as Icon} from 'lucide-react'
import {analysis} from './calc-calculus'
import {algebra} from './calc-linear'
import {probability} from './calc-probability'
import {runModel,type Model} from './compute'
import {MathTex} from '../ui/Math'
import {cx} from '../ui/Kit'
import {Explanation,Results,LabError,LabTable} from './Output'

export const models:Record<string,Model>={...analysis,...algebra,...probability}
export default function Calculator({id,args:seed}:{id:string,args?:string[]}){
  const def=models[id],init=()=>seed?.slice()??def.fields.map(v=>String(v[1]))
  const [args,set]=useState(init)
  const result=useMemo(()=>{
    try{return runModel(def,args)}catch(e){return (e as Error).message}
  },[def,args])
  const dense=def.fields.length>=8
  return <div className="calc-single stack">
    <div className="surface lab-equation"><MathTex block s={def.formula}/></div>
    <div className={cx('calc-layout',dense&&'dense')}>
      <div className="surface pad stack">
        <div className="between"><h2>输入参数</h2><button className="text-link" onClick={()=>set(init())}><RotateCcw/>重置</button></div>
        <p className="sub">{def.task}</p>
        <div className={cx('calc-fields',dense&&'dense',def.fields.length===1&&'one')}>
          {def.fields.map(([name],i)=><label className="work-field" key={name}>
            <span>{name}</span>
            <input value={args[i]} aria-label={name} onFocus={e=>e.target.select()} maxLength={70} autoComplete="off" spellCheck={false}
              onChange={e=>set(args.map((v,j)=>j===i?e.target.value:v))}/>
          </label>)}
        </div>
        <div className="actions">{def.choices.map(([title,ns])=><button key={title} className="pill" onClick={()=>set(ns.map(String))}>{title}</button>)}</div>
        <p className="meta">改动参数后自动计算。可以输入 1/3、sqrt(2) 和 pi 等表达式。{def===probability[id]?'概率请用 0 至 1 的数表示。':''}</p>
      </div>
      <div className="stack work-output">
        {typeof result==='string'?<LabError>{result}</LabError>:<>
          <section className="surface pad stack">
            <h2><Icon/>计算结果</h2>
            <Results values={result.values}/>
            {result.table&&<LabTable table={result.table}/>}
          </section>
          <Explanation label="推导与判断" text={result.why} note={result.note}/>
        </>}
      </div>
    </div>
    <p className="meta">计算器采用有限精度显示结果。极小的差值或接近临界的判别式请用精确式复核。</p>
  </div>
}
