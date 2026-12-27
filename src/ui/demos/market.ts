export type Market={
  title:string
  variable:string
  label:string
  range:[number,number,number]
  presets:[number,string][]
  init:number
  f:(x:number)=>number
  rate:(x:number)=>number|null
  compare:(x:number)=>string
}
const d=(v:number,k=2)=>String(+v.toFixed(k))
export const markets:Record<string,Market>={
  'p3-2027-14':{
    title:'价格提高时，利润一直在增加吗',variable:'p',label:'利润',range:[0,247.5,.5],init:120,
    presets:[[80,'较低价格'],[124,'最优价格'],[200,'较高价格']],
    f:p=>(p-.5)*(990-4*p)-1000,rate:p=>992-8*p,
    compare:p=>'需求量为 '+d(990-4*p)+'。'+(p===124?'单价每提高一点，销量减少造成的损失刚好抵消单价增加带来的好处。':'价格升高、销量下降。峰值处两种效应正好平衡。')
  },
  'p3-2024-14':{
    title:'两套定价在分段点接上，左右斜率却不同',variable:'Q',label:'利润（万元）',range:[0,32,.25],init:20,
    presets:[[19,'左侧'],[20,'分段点'],[21,'右侧']],
    f:q=>q<=20?50-(q-20)**2/2:30*q-q*q-150,rate:q=>q===20?null:q<20?20-q:30-2*q,
    compare:q=>q===20?'此处左导数为零，右导数为负十，利润在这里最大。右半段公式的顶点落在其适用范围之外。':'当前单价为 '+d(q<=20?25-q/4:35-.75*q,4)+' 万元。图中只展示交界处附近的产量。'
  },
  'p3-2022-18':{
    title:'按最省成本的投入比安排生产',variable:'Q',label:'利润',range:[0,720,2],init:384,
    presets:[[192,'减半'],[384,'最优产量'],[576,'继续增产']],
    f:q=>1160*q-1.5*q*q-32*(q/24)**1.5,rate:q=>1160-3*q-2*Math.sqrt(q/24),
    compare:q=>'固定产量后，最低成本时 $x=4y$。此时 $x\\approx '+d(4*(q/24)**1.5)+',y\\approx '+d((q/24)**1.5)+'$。按这个比例调整投入，才能沿着图上的曲线移动。'
  },
  'p3-2020-11':{
    title:'反解单价以后，利润怎样随产量变化',variable:'Q',label:'利润',range:[0,32,.25],init:8,
    presets:[[2,'少量生产'],[8,'最优产量'],[15,'继续增产']],
    f:q=>800*q/(q+2)-16*q-100,rate:q=>1600/(q+2)**2-16,
    compare:q=>'相应单价约为 '+d(800/(q+2)-3)+'。图取产量零到三十二。此后的边际利润仍然为负，不会再出现更高的峰。'
  },
  'p3-2019-12':{
    title:'固定另一种商品价格，移动本品价格',variable:'P_A',label:'本品需求量',range:[0,26,.1],init:10,
    presets:[[9,'降价'],[10,'原题价格'],[10.1,'提价 1%']],
    f:p=>1300-p*p-20*p,rate:p=>-2*p-20,
    compare:p=>'另一种商品价格固定为二十。当前需求的正值弹性约为 '+d(p*(2*p+20)/(1300-p*p-20*p),4)+'，要把斜率乘以价格再除以需求量并取反号。'
  },
  'p3-2018-04':{
    title:'让边际成本与平均成本相遇',variable:'Q',label:'平均成本',range:[1,10,.1],init:3,
    presets:[[2,'产量二'],[3,'最低点'],[6,'产量六']],
    f:q=>q+9/q+2,rate:q=>1-9/q**2,
    compare:q=>'用 $C(Q)=Q^2+2Q+9$ 举例。当前边际成本为 '+d(2*q+2)+'。它低于平均成本时，继续增加产量会拉低平均值。'
  },
  'p3-2017-11':{
    title:'总成本曲线上读边际成本',variable:'Q',label:'总成本',range:[.1,5,.05],init:1,
    presets:[[.5,'半单位'],[1,'一单位'],[2,'两单位']],
    f:q=>q*(1+Math.exp(-q)),rate:q=>1+(1-q)*Math.exp(-q),
    compare:q=>'当前平均成本为 '+d(1+Math.exp(-q),4)+'，对应原点与曲线点之间的割线斜率。切线斜率才是边际成本。'
  },
  'p3-2016-16':{
    title:'多卖一件，收入会增加多少',variable:'Q',label:'收入（万元）',range:[0,1200,1],init:200,
    presets:[[200,'原题销量'],[600,'收入最大'],[900,'越过峰顶']],
    f:q=>120*q-q*q/10,rate:q=>120-q/5,
    compare:q=>'对应价格为 '+d(120-q/10)+' 万元。'+(q<1200?'若再多卖一件，实际收入改变 '+d(119.9-q/5)+' 万元，与边际收入差 0.1 万元。':'已经达到最大需求量。')
  },
  'p3-2015-17':{
    title:'利润最高的方案仍可能亏损',variable:'Q',label:'利润',range:[0,40,.25],init:10,
    presets:[[0,'零产量'],[10,'亏损最小'],[20,'收入最大']],
    f:q=>40*q-2*q*q-1600,rate:q=>40-4*q,
    compare:q=>'此时单价为 '+d(40-q)+'，边际收入 '+d(40-2*q)+'，边际成本 '+d(2*q)+'。固定成本很高，峰顶对应最小亏损。'
  },
  'p3-2014-09':{
    title:'同一条收入曲线上比较单价与边际收入',variable:'Q',label:'收入',range:[0,40,.25],init:15,
    presets:[[10,'较少销量'],[20,'单位弹性'],[30,'较多销量']],
    f:q=>q*(20-q/2),rate:q=>20-q,
    compare:q=>'对应单价为 '+d(20-q/2)+'。沿需求曲线多卖一件还会影响所有已有商品的售价，边际收入因此要扣除 '+d(q/2)+'。'
  },
  'p3-2013-18':{
    title:'销量、定价与边际利润',variable:'Q',label:'利润（元）',range:[0,40000,100],init:10000,
    presets:[[10000,'定价 50'],[20000,'定价 40'],[30000,'定价 30']],
    f:q=>40*q-q*q/1000-60000,rate:q=>40-q/500,
    compare:q=>'相应售价为 '+d(60-q/1000)+' 元。多卖一件的精确利润变化为 '+d(40-q/500-.001,3)+' 元，边际利润给出线性近似。'
  },
  'p3-2012-17':{
    title:'总量固定，哪边应该多生产一件',variable:'x',label:'成本（万元）',range:[0,50,1],init:24,
    presets:[[15,'甲少一些'],[24,'最省成本'],[31,'甲多一些']],
    f:x=>10000+20*x+x*x/4+6*(50-x)+(50-x)**2/2,rate:x=>1.5*x-36,
    compare:x=>'乙生产 '+(50-x)+' 件。甲的边际成本为 '+d(20+x/2)+'，乙为 '+(56-x)+'。横向移动意味着甲增乙减，斜率对应两者之差。'
  },
  'p3-2007-05':priceSensitivity(80,2),
  'p3-2004-18':priceSensitivity(20,5),
  'p3-1998-13':{
    title:'连续复利折现抵消增值',variable:'t',label:'现值 / 初值',range:[0,30,1/9],init:100/9,
    presets:[[11,'第 11 年'],[100/9,'连续最优'],[12,'第 12 年']],
    f:t=>Math.exp(.4*Math.sqrt(t)-.06*t),rate:t=>t?Math.exp(.4*Math.sqrt(t)-.06*t)*(.2/Math.sqrt(t)-.06):null,
    compare:t=>t?'取年利率 6%。现值增长率约 '+d((.2/Math.sqrt(t)-.06)*100,4)+'%。按整年比较时，要分别代入相邻两年。':'零时刻右侧的相对增长率没有有限极限。'
  },
  'p3-1989-36':{
    title:'边际收入和成本相遇后，利润反而下降',variable:'x',label:'利润',range:[0,2,.01],init:1,
    presets:[[.5,'0.5'],[1,'最优产量'],[1.5,'1.5']],
    f:x=>18*x-3*x*x-4*x**3,rate:x=>18-6*x-12*x*x,
    compare:x=>'边际收入约 '+d(26-4*x-12*x*x)+'，边际成本 '+d(8+2*x)+'。利润的极值需要检查两者之差是否变号。'
  },
  'p3-1987-18':{
    title:'价格弹性随价格变化',variable:'p',label:'需求量（万件）',range:[0,2,.01],init:1,
    presets:[[0,'零价格'],[.69,'接近单位弹性'],[1,'价格为一']],
    f:p=>Math.exp(-(p**3)),rate:p=>-3*p*p*Math.exp(-(p**3)),
    compare:p=>'按题意保留符号，需求弹性为 $-3p^3\\approx '+d(-3*p**3,4)+'$。单看曲线的斜率还没有换算成相对变化。'
  },
  'p3-1987-41':{
    title:'总收入减去成本，再求斜率',variable:'x',label:'利润',range:[.25,24,.25],init:4,
    presets:[[4,'产量四'],[12,'产量十二'],[20,'产量二十']],
    f:x=>100*Math.sqrt(x)-400-3*x-x*x/2,rate:x=>50/Math.sqrt(x)-3-x,
    compare:x=>'边际收益为 '+d(50/Math.sqrt(x))+'，边际成本为 '+d(3+x)+'。若问价格弹性，需要把自变量换成价格。'
  }
}
function priceSensitivity(limit:number,k:number):Market{
  return {title:'单位弹性把收入曲线分成两侧',variable:'p',label:'收入',range:[limit/100,limit*.99,limit/100],init:limit*.6,
    presets:[[limit*.25,'低价区'],[limit/2,'单位弹性'],[limit*.75,'高价区']],
    f:p=>p*k*(limit-p),rate:p=>k*(limit-2*p),
    compare:p=>'当前销量约为 '+d(k*(limit-p))+'，需求弹性绝对值为 '+d(p/(limit-p),3)+'。高价区降价增加收入，低价区降价反而减少收入。'}
}
export function purchaseMix(k:number){
  // Cumulative units q=5+t+k(t²−t). Price p=2+2t. Every mix buys one new unit.
  return {price:(t:number)=>2+2*t,rate:(t:number)=>1+k*(2*t-1),average:3+k/3}
}
