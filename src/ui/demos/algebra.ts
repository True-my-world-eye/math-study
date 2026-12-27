export type Mat=number[][]
export const columns=(a:Mat)=>a[0].map((_,i)=>a.map(row=>row[i]))
export const dot=(a:number[],b:number[])=>a.reduce((sum,x,i)=>sum+x*b[i],0)
export const multiply=(a:Mat,b:Mat)=>{
  if(a[0].length!==b.length)throw Error('矩阵乘法的中间维数不相等')
  const cols=columns(b)
  return a.map(row=>cols.map(col=>dot(row,col)))
}
export function matPow(a:Mat,n:number){
  let result:Mat=a.map((r,i)=>r.map((_,j)=>Number(i===j)))
  for(let i=0;i<n;i++)result=multiply(result,a)
  return result
}

export const factors={
  G:[[1,1],[0,-1],[-1,0],[-1,-2]],
  H:[[1,0,-1,1],[0,1,1,-1]]
}
export const recurrence=[[-2,0,2],[0,-2,-2],[-6,-3,3]]
export const shift4=[[0,0,0,1],[1,0,0,0],[0,1,0,0],[0,0,1,0]]
export const eigenCases:Record<string,{A:Mat,basis:Mat,roots:number[],note:string}>={
  'p2-2025-22':{A:[[4,1,-2],[1,1,1],[-2,1,4]],basis:[[1,1,1],[1,0,-1],[1,-2,1]],roots:[3,6,0],
    note:'取 $a=4$。这些方向彼此垂直，除以各自长度后才能作为正交矩阵的列。'},
  'p2-2024-22':{A:[[1,1,2],[1,1,2],[2,2,4]],basis:[[1,1,2],[1,-1,0],[1,1,-1]],roots:[6,0,0],
    note:'这是 $BA$。两个方向与第一列垂直，都被送到原点，零特征空间是一个平面。'},
  'p2-2023-22':{A:[[1,1,1],[2,-1,1],[0,1,-1]],basis:[[-1,0,2],[0,1,-1],[4,3,1]],roots:[-1,-2,2],
    note:'负特征值让向量反向。三个特征值不同，只需按顺序把特征向量排成可逆矩阵。'},
  'p2-2022-22':{A:[[3,0,1],[0,4,0],[1,0,3]],basis:[[1,0,-1],[0,1,0],[1,0,1]],roots:[2,4,4],
    note:'后两条方向共享特征值四。沿第一条方向取非零向量，二次型与长度平方的比值最小。'},
  'p2-2027-22':{A:[[2,0,-2],[0,0,0],[-2,0,2]],basis:[[1,0,-1],[0,1,0],[1,0,1]],roots:[4,0,0],
    note:'取 $a=0$。有两个独立的零特征向量，因此标准形中有两个零系数。'}
}
for(const y of [2022,2023,2027])eigenCases['p3-'+y+'-21']=eigenCases['p2-'+y+'-22']
export const rankTwo=[[1,-1],[-1,0],[1,1]]
export const rankCoords=[[1,0,2,1,1],[0,1,-1,1,2]]
export const matrixText=(m:Mat)=>'\\begin{pmatrix}'+m.map(row=>row.join('&')).join('\\\\')+'\\end{pmatrix}'
export function entryExpression(a:Mat,b:Mat,i:number,j:number){
  const col=b.map(row=>row[j])
  const product=a[i].map((v,k)=>[v,col[k]].map(s=>s<0?'('+s+')':String(s)).join('\\cdot ')).join('+')
  return product+'='+dot(a[i],col)
}

export function repeatedRoot(a:number,b:number){
  const aGood=b===1?1:-1
  const A=[[2,1,0],[1,2,0],[1,a,b]]
  const rank=a===aGood?1:2
  const B=A.map((r,i)=>r.map((v,j)=>v-(i===j?b:0)))
  return {A,B,rank,aGood}
}
