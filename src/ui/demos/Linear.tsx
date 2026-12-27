import {useState} from 'react'
import {Rich} from '../Math'
import {Notebook} from './Notebook'
import {Slide,Tabs} from './Diagram'
import {columns,eigenCases,entryExpression,factors,matPow,matrixText,multiply,rankCoords,rankTwo,recurrence,repeatedRoot,shift4,type Mat} from './algebra'
import {Matrix} from './Matrix'

type Product={a:Mat,b:Mat,left:string,right:string,name:string}
function Multiply({product,firstLine=0,firstCol=0}:{product:Product,firstLine?:number,firstCol?:number}){
  const {a,b,left,right,name}=product
  const [entry,select]=useState([firstLine,firstCol])
  const i=Math.min(entry[0],a.length-1),j=Math.min(entry[1],b[0].length-1)
  const result=multiply(a,b)
  return <div className="multiply">
    <div className="mat-pair">
      <Matrix name={left} data={a} row={i}/>
      <span aria-hidden="true">×</span>
      <Matrix name={right} data={b} col={j}/>
      <span className="mat-eq" aria-hidden="true">=</span>
      <Matrix name={name} data={result} row={i} col={j} pick={(x,y)=>select([x,y])}/>
    </div>
    <div className="entry-value">
      <span>点结果矩阵中的数，核对<span className="mint">第 {i+1} 行</span>与<span className="blue-text">第 {j+1} 列</span>相乘</span>
      <div aria-live="polite"><Rich s={'$'+entryExpression(a,b,i,j)+'$'}/></div>
    </div>
  </div>
}

export function FactorPower(){
  const [n,set]=useState(10)
  const [m,choose]=useState(1)
  const [key,reset]=useState(0)
  const {G,H}=factors
  const middle=matPow(multiply(H,G),n-1)
  const products:Product[]=[
    {a:G,b:H,left:'G',right:'H',name:'A'},
    {a:H,b:G,left:'H',right:'G',name:'HG'},
    {a:G,b:middle,left:'G',right:'(HG)^{'+(n-1)+'}',name:'B'},
    {a:multiply(G,middle),b:H,left:'B',right:'H',name:'A^{'+n+'}'}
  ]
  return <Notebook title="调换结合顺序，中间只算二阶矩阵" reset={()=>{set(10);choose(1);reset(key+1)}}
    controls={<><Tabs label="按连乘顺序检查" value={m} options={['看 GH','算 HG','左乘 G','右乘 H']} set={choose}/>
      {m>=2&&<Slide min={1} max={12} value={n} label="幂次 n" set={set}/>}</>}
    caption={['$A=GH$','$HG=I+N,\\quad N^2=O$','$B=G(HG)^{'+(n-1)+'}$','$A^{'+n+'}=G(HG)^{'+(n-1)+'}H$'][m]}
    note={['前两列作基，右边每一列是原矩阵相应列的两个坐标。','交换两个矩阵的位置，四阶变成二阶。第一行第二列为负一，其余位置和单位矩阵完全一样。','在 '+n+' 个 GH 之间有 '+(n-1)+' 个 HG。中间幂的右上角等于 '+(1-n)+'。','检查第一列是否固定，第三列是否仍为第二列减第一列。将幂次改成一，看看能否还原 A。'][m]}>
      <Multiply key={key+'-'+m} product={products[m]} firstCol={m===0?2:1}/>
  </Notebook>
}
export function TwoColumns(){
  const [version,reset]=useState(0)
  return <Notebook title="用两列基向量重建全部五列" controls={<span className="meta">取 a = 1 后的列关系</span>} reset={()=>reset(version+1)}
    caption="$A=GH$" note="蓝色高亮列给出目标向量在这组基下的两个坐标。把前两列分别乘上它们，再按分量相加，恰好重建目标列。">
    <Multiply key={version} product={{a:rankTwo,b:rankCoords,left:'G',right:'H',name:'A'}} firstLine={2} firstCol={2}/>
  </Notebook>
}

export function Spectrum({id}:{id:string}){
  const {A,basis,roots,note}=eigenCases[id]
  const [i,set]=useState(0)
  const [key,reset]=useState(0)
  const b=columns([basis[i]]),q=i+1
  const name='v_'+q,T=id.includes('2024')?'(BA)':'A'
  return <Notebook title="把每个候选方向乘回原矩阵" reset={()=>{set(0);reset(key+1)}}
    controls={<Tabs label="选择候选向量" options={['第一列','第二列','第三列']} value={i} set={set}/>}
    caption={'$'+T+name+'='+roots[i]+name+'$　$\\|'+name+'\\|=\\sqrt{'+basis[i].reduce((s,x)=>s+x*x,0)+'}$'}
    note={note+' 这里展示未单位化的向量。'}>
    <Multiply key={key} product={{a:A,b,left:T,right:name,name:T+name}}/>
  </Notebook>
}

export function Repeated(){
  const [a,set]=useState(0)
  const [choice,pick]=useState(0)
  const b=choice?3:1
  const {B,rank}=repeatedRoot(a,b)
  return <Notebook title="改变最后一行，重根有几个独立方向" reset={()=>{set(0);pick(0)}}
    controls={<><Tabs label="选择二重特征值" options={['b = 1','b = 3']} value={choice} set={pick}/>
      <Slide label="参数 a" value={a} set={set} min={-3} max={3}/></>}
    caption={'$r(A-'+(b===1?'':3)+'I)='+rank+'$　特征空间维数 $'+(3-rank)+'$'}
    note={rank===1?'最后一行和第一行成比例，只有一条有效约束，重根能贡献两个独立方向。':'最后一行提供了第二条约束，重根只贡献一个方向。试着把两行调成比例。'}>
    <div className="mat-pair"><Matrix name={b===1?'A-I':'A-3I'} data={B} row={2}/></div>
  </Notebook>
}

export function Cycle(){
  const [n,set]=useState(1)
  const [i,choose]=useState(0)
  const [key,reset]=useState(0)
  const v=i?[2,2,2,2]:[1,2,3,4]
  return <Notebook title="四次循环后，每个坐标都回到原位" reset={()=>{set(1);choose(0);reset(key+1)}}
    controls={<><Tabs label="比较输入向量" options={['四个不同分量','四个相同分量']} value={i} set={choose}/>
      <Slide label="循环次数 k" value={n} max={8} set={set}/></>}
    caption={'$A^{'+n+'}v='+matrixText([multiply(matPow(shift4,n),columns([v])).flat()])+'^T$'}
    note={i?'不论移动几次，结果都不变。只要四个分量相同就满足要求。':'每次把最后一个坐标移到开头。返回原位一次与每一次都不变是两个条件。'}>
    <Multiply key={key} product={{a:matPow(shift4,n),b:columns([v]),left:'A^{'+n+'}',right:'v',name:'A^{'+n+'}v'}}/>
  </Notebook>
}

export function Recurrence(){
  const [n,set]=useState(3)
  const [key,reset]=useState(0)
  const a=matPow(recurrence,n)
  return <Notebook title="切换项数，逐行核对递推结果" reset={()=>{set(3);reset(key+1)}}
    controls={<Slide min={1} max={6} label="项数 n" value={n} set={set}/>}
    caption={'$x_n='+String(8+(-2)**n)+',\\ y_n='+String(-8+(-2)**(n+1))+',\\ z_n=12$'}
    note="结果矩阵由逐次相乘算出，下面一行由通项公式算出。留意第三个分量从第一步起就不再改变。">
    <Multiply key={key} product={{a,b:[[-1],[0],[2]],left:'A^{'+n+'}',right:'\\alpha_0',name:'\\alpha_{'+n+'}'}} firstLine={2}/>
  </Notebook>
}
