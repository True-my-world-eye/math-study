import calculus from '../../content/reading/c.json'
import algebra from '../../content/reading/l.json'
import probability from '../../content/reading/p.json'
import starts from '../../content/reading/openings.json'
import type {Data} from './library'

export const providers:Record<string,string>={
  p:'Paul’s Math Notes',mit1:'MIT · 单变量微积分',mit2:'MIT · 多变量微积分',mitL:'MIT · 线性代数',
  gt:'Georgia Tech · 交互线性代数',ecoen:'LibreTexts · 商务微积分',ecoQ:'QuantEcon · 数量经济学',
  se:'Random Services · 概率统计',intro:'StatLect · 概率论',prob:'StatLect · 概率分布',maths:'StatLect · 数理统计'
}
export const further=[...calculus,...algebra,...probability]
export type Reading=(typeof further)[number]
const byTopic=new Map(further.flatMap(row=>row.topics.map(id=>[id,row] as const)))
export const readingFor=(topic:string)=>byTopic.get(topic)!
export function readingsFor(c:string,data:Pick<Data,'topicsMap'>){
  return further.filter(r=>r.chapter===c&&r.topics.some(id=>data.topicsMap.has(id)))
    .map(r=>({...r,topics:r.topics.filter(id=>data.topicsMap.has(id))}))
}
export type Opening=(typeof starts)[keyof typeof starts]
export const openings:Record<string,Opening>=starts
export const resourcesLink=(chapter:string,topic?:string)=>'/resources?chapter='+chapter+(topic?'&topic='+topic:'')
export const openingOf=(chapter:string)=>openings[chapter]
export const chineseCourses={
  a:['同济大学 · 高等数学（一）','https://www.icourse163.org/course/TONGJI-53004'],
  b:['同济大学 · 高等数学（二）','https://www.icourse163.org/course/TONGJI-217012'],
  c:['同济大学 · 高等数学（三）','https://www.icourse163.org/course/TONGJI-284001'],
  d:['同济大学 · 高等数学（四）','https://www.icourse163.org/course/TONGJI-1001569002'],
  e:['洛阳理工学院 · 经济数学（上）','https://www.icourse163.org/course/LIT-1206688847'],
  f:['洛阳理工学院 · 经济数学（下）','https://www.icourse163.org/course/LIT-1207107828'],
  l:['武汉大学 · 线性代数','https://www.icourse163.org/course/WHU-1205721810'],
  p:['浙江大学 · 概率论与数理统计','https://www.icourse163.org/course/ZJU-232005']
} as const
const chapters:Record<string,[keyof typeof chineseCourses,string]>={
  c01:['a','函数的极限、两个重要极限与连续性'],c02:['a','导数的定义、求导法与微分'],c03:['a','微分中值定理与导数的应用'],
  c04:['b','不定积分的换元和分部积分'],c05:['b','定积分的定义与计算'],c06:['b','定积分的几何与物理应用'],
  c07:['b','一阶方程和常系数线性方程'],c08:['c','偏导数、全微分与极值'],c09:['d','二重积分的计算与换序'],
  c10:['d','常数项级数与幂级数'],c11:['c','空间直线、平面和曲面'],c12:['d','曲线积分、曲面积分与积分公式'],
  c13:['e','导数的经济意义与边际分析'],
  l01:['l','行列式的性质与计算'],l02:['l','矩阵求逆与秩'],l03:['l','向量组和线性相关性'],l04:['l','线性方程组与消元'],
  l05:['l','矩阵的特征值和特征向量'],l06:['l','二次型与标准形'],
  p01:['p','随机事件和条件概率'],p02:['p','一维随机变量及分布'],p03:['p','多维随机变量及分布'],p04:['p','随机变量的数字特征'],
  p05:['p','大数定律与中心极限定理'],p06:['p','统计量与抽样分布'],p07:['p','参数的点估计'],p08:['p','参数的假设检验']
}
export function courseRefs(chapter:string){
  const rows=[chapters[chapter]]
  if(chapter==='c13')rows.push(['f','微分方程、差分方程与经济模型'])
  return rows.map(([course,hint])=>({title:chineseCourses[course][0],url:chineseCourses[course][1],hint}))
}
