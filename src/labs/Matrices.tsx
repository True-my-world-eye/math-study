import {useMemo,useState} from 'react'
import {ArrowLeft,ArrowRight,ChevronsRight,ClipboardPaste,RotateCcw} from 'lucide-react'
import {cx,Segments} from '../ui/Kit'
import {MathTex} from '../ui/Math'
import {Explanation,LabError,Results} from './Output'
import {list,tex as r} from './common'
import {asMatrix,eliminate,matrixTex,vectorTex,multiply,pasteMatrix,sumTex,transpose,type Matrix,type Rat} from './matrix'

type Grid=string[][]
type Example=[string,Grid]
const equations:Example[]=[
  ['唯一解',[['1','2','-1','2'],['2','1','1','7'],['1','-1','3','8']]],
  ['一个自由变量',[['1','2','-1','3'],['2','4','-2','6'],['0','1','2','4']]],
  ['矛盾方程',[['1','-1','1'],['2','-2','3']]],
  ['非方阵',[['1','2','3','-1','5'],['0','1','2','3','1']]],
  ['分数运算',[['1/2','1','2'],['2','-1/3','0']]]
]
const left=[['1','2','-1'],['0','1','3']],right=[['1','1'],['0','2'],['3','-1']]
function GridEditor({name,grid,change,augmented=false}:{name:string,grid:Grid,change:(v:Grid)=>void,augmented?:boolean}){
  const [paste,open]=useState(false),[source,set]=useState(''),[error,warn]=useState('')
  const n=grid.length,m=grid[0].length-Number(augmented)
  const resize=(h:number,w:number)=>{
    change(list(h).map(i=>[...list(w).map(j=>j<m?grid[i]?.[j]??'0':'0'),...(augmented?[grid[i]?.[m]??'0']:[])]))
  }
  const setCell=(i:number,j:number,x:string)=>change(grid.map((row,k)=>k===i?row.map((t,l)=>j===l?x:t):row))
  const options=list(5).map(k=><option key={k} value={k+1}>{k+1}</option>)
  const insert=()=>{
    try{
      const next=pasteMatrix(source,augmented?6:5)
      if(augmented&&next[0].length<2)throw Error('最右一列应填写方程组的常数项，请至少输入两列。')
      change(next);open(false);set('');warn('')
    }catch(e){warn((e as Error).message)}
  }
  return <div className="matrix-input">
    <div className="matrix-edit-head actions">
      <h3>{augmented?'[ A | b ]':'矩阵 '+name}</h3>
      <div className="row"><select aria-label={name+' 行数'} value={n} onChange={e=>resize(+e.target.value,m)}>{options}</select>
        × <select aria-label={name+' 列数'} value={m} onChange={e=>resize(n,+e.target.value)}>{options}</select>{augmented?'＋ b':''}</div>
      <button className="text-link" aria-expanded={paste} onClick={()=>{open(!paste);warn('')}}><ClipboardPaste/>{paste?'收起':'批量输入'}</button>
    </div>
    {paste&&<div className="matrix-paste">
      <textarea placeholder={augmented?'1 2 3\n0 1 4':'1 2\n3 4'} aria-label={name+' 批量输入'} maxLength={800} value={source} onChange={e=>set(e.target.value)}/>
      <p className="meta">用空格或逗号分列，换行或分号分行。{augmented&&'最后一列为 b。'}</p>
      {error&&<LabError>{error}</LabError>}
      <button className="btn small" onClick={insert}>填入矩阵</button>
    </div>}
    <div className="matrix-overflow">
      <div className="matrix-fields" style={{gridTemplateColumns:'repeat('+grid[0].length+',minmax(52px,1fr))'}}>
        {grid.map((row,i)=>row.map((v,j)=><div className={cx(augmented&&j===m&&'matrix-divide')} key={i+'-'+j}>
          <input aria-label={augmented&&j===m?'b 第 '+(i+1)+' 行':name+' 第 '+(i+1)+' 行第 '+(j+1)+' 列'} value={v}
            maxLength={23} onFocus={e=>e.target.select()} onChange={e=>setCell(i,j,e.target.value)}/>
        </div>))}
      </div>
    </div>
  </div>
}
function EquationSteps({result,m,n}:{result:ReturnType<typeof eliminate>,m:number,n:number}){
  const [index,set]=useState(0)
  const [side,pick]=useState<'rhs'|'inverse'>('rhs')
  const {steps,rank,augmentedRank,consistent,free,determinant,inverse,particular,kernel,contradiction}=result
  const step=steps[index]??steps[0]
  const freeNames=free.map(i=>'x_{'+(i+1)+'}').join(',')
  const solution=particular?'x='+vectorTex(particular)+kernel.map((v,i)=>'+t_{'+(i+1)+'}'+vectorTex(v)).join(''):''
  return <div className="stack">
    <div className="surface pad stack">
      <div className="between wrap">
        <h2>逐步消元</h2>
        <Segments label="消元附加列" value={side} options={[['rhs','常数列 b'],['inverse','单位阵 I']]} onChange={pick}/>
      </div>
      <div className="row wrap"><div className="tiny-tag">{index===0?'初始矩阵':'第 '+index+' 步'}</div>
        {index>0&&<MathTex s={step.op}/>}<span className="meta">{side==='inverse'&&index===0?'把每次行变换同时作用于单位阵。':step.desc}</span>
      </div>
      <div className="matrix-overflow current-matrix">
        <table aria-label="消元过程"><tbody>{step.rows.map((row,i)=><tr key={i} className={cx(step.affected.includes(i)&&'active-row')}>
          {(side==='rhs'?row.slice(0,m+1):[...row.slice(0,m),...row.slice(m+1)]).map((v,j)=><td className={cx(j===m&&'matrix-divide')} key={j}><MathTex s={v.tex()}/></td>)}
        </tr>)}</tbody></table>
      </div>
      <div className="between wrap">
        <button className="btn small" disabled={index===0} onClick={()=>set(index-1)}><ArrowLeft/>上一步</button>
        <select value={index} onChange={e=>set(+e.target.value)} aria-label="消元步骤">{steps.map((_,i)=><option key={i} value={i}>{i} / {steps.length-1}</option>)}</select>
        <div className="actions">
          <button className="btn small primary" disabled={index>=steps.length-1} onClick={()=>set(index+1)}>下一步<ArrowRight/></button>
          <button className="icon" aria-label="最后一步" title="最后一步" disabled={index>=steps.length-1} onClick={()=>set(steps.length-1)}><ChevronsRight/></button>
        </div>
      </div>
      <p className="meta">{side==='inverse'?inverse?'最后一步左侧化为 I，右侧即为 A 的逆矩阵。':'右侧为行变换的累积结果。只有方阵且满秩时才得到逆矩阵。':'分隔线右侧是方程组的常数列。主元只在左侧系数部分选取。'}</p>
    </div>
    <div className="surface pad stack matrix-analysis">
      <h2>解的结构</h2>
      <Results values={[['秩 r(A)',rank],['增广矩阵秩',augmentedRank],['行列式 det A',determinant?.text()??'非方阵'],['Ax = b',!consistent?'无解':rank===m?'唯一解':'无穷多解']]}/>
      {particular?<><MathTex block s={solution}/>
        <p>{free.length?<><MathTex s={freeNames}/> 是自由变量。令它们全为 0 得到前面的特解，再逐个取 1 得到齐次解的基向量。各参数可以任取实数。</>:'两秩相等，且等于未知量个数 '+m+'，所以解唯一。'}</p>
      </>:<p>消元后第 {contradiction+1} 行给出 <MathTex s={'0='+steps.at(-1)!.rows[contradiction][m].tex()}/>，方程组矛盾。系数矩阵的秩小于增广矩阵的秩。</p>}
      <div className="line"/>
      <h3>齐次方程组 Ax = 0</h3>
      <p>解空间维数为 {m} − {rank} = {m-rank}。{free.length?'下面是一组基础解系。':'只有零解。'}</p>
      {kernel.length>0&&<MathTex block s={kernel.map(vectorTex).join(r`,\quad `)}/>}
      {inverse?<><div className="line"/><h3>逆矩阵</h3><MathTex block s={'A^{-1}='+matrixTex(inverse)}/></>:n===m?<p className="amber">行列式为零，矩阵不可逆。</p>:null}
    </div>
  </div>
}
export function Elimination({args}:{args?:string[]}){
  const init=()=>args?pasteMatrix(args[0],6):equations[0][1]
  const [grid,change]=useState(init)
  const result=useMemo(()=>{
    try{
      const A=asMatrix(grid.map(row=>row.slice(0,-1)))
      const b=asMatrix(grid.map(row=>row.slice(-1)),'b').map(row=>row[0])
      return eliminate(A,b)
    }catch(e){return (e as Error).message}
  },[grid])
  return <div className="work-matrix">
    <div className="surface pad stack">
      <div className="between"><h2>输入系数与常数项</h2><button className="text-link" onClick={()=>change(init())}><RotateCcw/>重置</button></div>
      <p className="sub">每行对应一个方程，最后一列填右端常数。只求矩阵的秩或逆时，忽略常数列即可。支持整数、有限小数与分数，如 −2/3。</p>
      <GridEditor name="A" grid={grid} change={change} augmented/>
      <div className="actions">{equations.map(([name,m])=><button className="pill" key={name} onClick={()=>change(m)}>{name}</button>)}</div>
      <p className="meta">适用于 1 至 5 行、1 至 5 个未知量。全程采用有理数精确运算。若数值较长，可横向滚动查看。</p>
    </div>
    {typeof result==='string'?<LabError>{result}</LabError>:<EquationSteps result={result} n={grid.length} m={grid[0].length-1} key={JSON.stringify(grid)}/>}
  </div>
}
function ProductResult({A,B,C}:{A:Matrix,B:Matrix,C:Matrix}){
  const [pos,focus]=useState([0,0])
  const [i,j]=pos
  const square=B[0].length===A.length
  const D=square?multiply(B,A):undefined
  const same=D&&C.length===D.length&&C.every((row,k)=>row.length===D[k].length&&row.every((v,l)=>v.minus(D[k][l]).zero))
  return <div className="surface pad stack matrix-analysis">
    <h2>乘积 AB　<span className="meta">{A.length} 行 × {B[0].length} 列</span></h2>
    <p className="sub">点选一个元素，核对 A 的第几行乘上 B 的第几列。</p>
    <div className="matrix-overflow current-matrix">
      <table aria-label="矩阵乘积"><tbody>{C.map((row,k)=><tr key={k}>{row.map((v:Rat,l)=><td key={l}>
        <button className="cell-product" aria-label={'第 '+(k+1)+' 行第 '+(l+1)+' 列的推导'} aria-pressed={i===k&&j===l} onClick={()=>focus([k,l])}><MathTex s={v.tex()}/></button>
      </td>)}</tr>)}</tbody></table>
    </div>
    <MathTex block s={'c_{'+(i+1)+(j+1)+'}='+sumTex(A,B,i,j)+'='+C[i][j].tex()}/>
    <div className="line"/><h3>交换次序</h3>
    {D?<><MathTex s={'BA='+matrixTex(D)} block/><p>{same?'对这两个矩阵，AB 恰好等于 BA。':'两种乘积都有定义，结果却不同。'}</p></>:<p>B 的列数与 A 的行数不同，不能相乘得到 BA。</p>}
    <div className="line"/><h3>转置时交换次序</h3>
    <MathTex block s={r`A^\mathsf{T}=`+matrixTex(transpose(A))+r`\quad B^\mathsf{T}=`+matrixTex(transpose(B))}/>
    <MathTex block s={r`(AB)^\mathsf{T}=B^\mathsf{T}A^\mathsf{T}=`+matrixTex(transpose(C))}/>
  </div>
}
export function Product({args}:{args?:string[]}){
  const first=()=>args?pasteMatrix(args[0]):left,second=()=>args?pasteMatrix(args[1]):right
  const [a,setA]=useState(first),[b,setB]=useState(second)
  const data=useMemo(()=>{
    try{
      const A=asMatrix(a),B=asMatrix(b,'B')
      return {A,B,C:multiply(A,B)}
    }catch(e){return (e as Error).message}
  },[a,b])
  return <div className="work-matrix">
    <div className="surface pad stack">
      <div className="between"><h2>输入两个矩阵</h2><button className="text-link" onClick={()=>{setA(first());setB(second())}}><RotateCcw/>重置</button></div>
      <p className="sub">支持 1 至 5 行和列。可输入整数、有限小数或分数。A 的列数要与 B 的行数相同。</p>
      <GridEditor name="A" grid={a} change={setA}/>
      <GridEditor name="B" grid={b} change={setB}/>
      <div className="actions">
        <button className="pill" onClick={()=>{setA(b);setB(a)}}>交换 A 与 B</button>
        <button className="pill" onClick={()=>{setA([['1','1'],['0','1']]);setB([['1','0'],['2','1']])}}>二阶矩阵</button>
        <button className="pill" onClick={()=>setB(a[0].map((_,k)=>a.map(row=>row[k])))}>令 B = Aᵀ</button>
      </div>
      <Explanation plain label="先看形状" text={r`如果 $A$ 是 $m\times n$ 矩阵，$B$ 是 $n\times p$ 矩阵，那么 $AB$ 是 $m\times p$ 矩阵。即使 $AB$ 存在，也无法直接推出 $BA$ 存在。`}/>
    </div>
    {typeof data==='string'?<LabError>{data}</LabError>:<ProductResult key={JSON.stringify([a,b])} {...data}/>}
  </div>
}
