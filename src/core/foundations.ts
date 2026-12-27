export const foundationGroups=['逻辑与证明','代数式变形','三角与换元','不等式','数列与求和','平面几何','建模与计数']
export const foundations:[string,string,number][]=[
  ['pre-logic','充分、必要与反例',0],
  ['pre-all','量词、否定与反证法',0],
  ['pre-ind','数学归纳法',0],
  ['pre-poly','多项式展开与因式分解',1],
  ['pre-rat','分式约分与根式变形',1],
  ['pre-abs','绝对值与三角不等式',1],
  ['pre-log','指数、对数与换底',1],
  ['pre-trig','单位圆与诱导公式',2],
  ['pre-angle','和差、倍角与积化和差',2],
  ['pre-pair','换元、配对与函数方程',2],
  ['pre-mean','均值不等式与取等条件',3],
  ['pre-cs','柯西不等式与平方配凑',3],
  ['pre-seq','等差、等比与通项',4],
  ['pre-sum','裂项、错位相减与求和',4],
  ['pre-axis','平面坐标、参数与极坐标',5],
  ['pre-conic','圆锥曲线与截面',5],
  ['pre-rate','变化率、单位与建模',6],
  ['pre-count','加法乘法原理与排列组合',6]
]
export const foundationTitles=new Map(foundations.map(([id,name])=>[id,name]))
export const foundationUrl=(id:string)=>'/study/basics/'+id
export type Foundation=import('./teaching').Probe&{
  intro:string,guide:string,formula:string,body:string[],trap:string,
  example:string,steps:import('./teaching').Step[],links:string[]
}
