import {termKey} from './term-key'

// These references address rows in the course tables. A zero means that
// the table has no such entry. Never interpret an unrecognised expression,
// drop signs, or turn a definite integral into an indefinite integral.
type Row=readonly [sheet:string,index:number]
const tableNames:Record<string,string>={
  求导公式表:'derivatives',导数公式表:'derivatives',基本求导公式:'derivatives',常用导数表:'derivatives',
  常用求导公式表:'derivatives',初等函数求导公式表:'derivatives',基本导数表:'derivatives',导数表:'derivatives',求导表:'derivatives',
  积分公式表:'antiderivative',不定积分公式表:'antiderivative',原函数公式表:'antiderivative',不定积分表:'antiderivative',
  积分表:'antiderivative',原函数表:'antiderivative',基本积分表:'antiderivative',常用积分表:'antiderivative',
  泰勒公式表:'taylor',常用泰勒展开:'taylor',泰勒展开表:'taylor',麦克劳林公式表:'taylor',
  等价无穷小表:'limits',常用等价无穷小表:'limits',等价无穷小公式表:'limits',等价代换表:'limits',
  三角公式表:'trig',三角函数公式表:'trig',三角恒等式表:'trig'
}
const names=['derivatives','antiderivative','taylor'] as const
const base:[string,number,number,number][]=[
  ['x^n x^a x^α 幂函数',1,1,0],
  ['1/x x^-1 倒数函数',1,2,0],
  ['e^x exp(x) expx 自然指数 自然指数函数 e的x次方 e的x次幂',2,3,1],
  ['a^x 指数函数',2,3,0],
  ['lnx ln(x) 自然对数 自然对数函数',3,0,0],
  ['ln∣x∣ loga(x) 对数函数',3,0,0],
  ['sinx 正弦 正弦函数',4,4,3],
  ['cosx 余弦 余弦函数',4,4,4],
  ['tanx 正切 正切函数',5,5,5],
  ['cotx cot(x) 余切 余切函数',5,5,0],
  ['secx sec(x) 正割 正割函数',6,7,0],
  ['cscx csc(x) 余割 余割函数',6,8,0],
  ['arcsinx 反正弦 反正弦函数',7,0,7],
  ['arccosx 反余弦 反余弦函数',7,0,0],
  ['arctanx 反正切 反正切函数',8,0,6],
  ['sec^2x csc^2x (secx)^2 (cscx)^2',0,6,0],
  ['1/(1+x^2) 1/(x^2+1) 1/(a^2+x^2) 1/(x^2+a^2)',0,9,0],
  ['1/(x^2-1) 1/(x^2-a^2)',0,10,0],
  ['1/√(1-x^2) 1/sqrt(1-x^2) 1/√(a^2-x^2)',0,11,0],
  ['ln(1+x)',0,0,2],['1/(1-x)',0,0,8],['√(1+x) sqrt(1+x)',0,0,9],
  ['(1+x)^a (1+x)^α',0,0,10]
]
const rows=new Map<string,number[]>()
for(const [aliases,...ids] of base)for(const word of aliases.split(' '))rows.set(word,ids)
const operations=[
  /(?:的)?(?:求导|导数|求导公式|导数公式|怎么求导|如何求导|求导数|一阶导数|['′])$/,
  /(?:的)?(?:不定积分|积分|原函数|求积分|求原函数|怎么积分|积分公式)$/,
  /(?:的)?(?:泰勒展开式?|泰勒公式|麦克劳林展开式?|麦克劳林公式|零点展开|展开式)$/
]
export function functionRows(search:string):Row[]{
  if(!search||search.length>120)return []
  let key=termKey(search).replace(/^求(?=.+(?:导数|积分|原函数)$)/,'')
  if(Object.hasOwn(tableNames,key))return [[tableNames[key],0]]
  let op=operations.findIndex(r=>r.test(key))
  if(op>=0)key=key.replace(operations[op],'')
  else if(/^(?:∫|int).+(?:mathrm)?dx$/.test(key)){
    op=1
    key=key.replace(/^(?:∫|int)/,'').replace(/(?:mathrm)?dx$/,'')
  }else if(/^(?:∫|int)\(?dx\)?\/x$/.test(key))return [['antiderivative',2]]
  key=key.replace(/^\(1\)\//,'1/').replace(/^1\/\(x\)$/,'1/x')
  if(key.startsWith('(')&&key.endsWith(')')&&rows.has(key.slice(1,-1)))key=key.slice(1,-1)
  if(op===1&&['lnx','ln(x)','自然对数','自然对数函数'].includes(key))return [['methods',8]]
  // Route a single, explicitly requested power to the general rule.
  // The exceptional exponent -1 always uses the logarithmic integral.
  if(op===0||op===1){
    if(/^(?:x\^-1|x\^\(-1\)|1\/x\^1|x分之一)$/.test(key))key='1/x'
    else if(/^(?:x\^-?[1-9]\d{0,2}|1\/x\^[1-9]\d{0,2}|x的?(?:平方|立方|[二三四五六七八九十]次方)|√x|sqrtx|sqrt\(x\)|√\(x\))$/.test(key))key='x^n'
  }
  const ids=rows.get(key)
  if(!ids||op<0&&/^[一-鿿]+$/.test(key))return []
  return names.flatMap<Row>((name,i)=>ids[i]&&(op===i||op===-1)?[[name,ids[i]]]:[])
}
