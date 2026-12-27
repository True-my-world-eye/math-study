import {independent,paperNumber,topicIndex} from './library'
import {principle} from './principles'
import {further} from './readings'
import {inTrack,names,subjects,type Subject,type Topic,type Track} from './model'
import {termKey} from './term-key'
import {formulaTargets} from './reference'
export {termKey} from './term-key'

type Intent='concept'|'example'|'pitfall'|'diagram'|'why'|'tasks'|''
type Hit={topic:Topic,weight:number,intent:Intent,cue?:string}
const index=new Map<string,Map<string,Hit>>()
for(const topic of independent.topics){
  function register(s:string,weight:number){
    const key=termKey(s)
    if(!key)return
    const group=index.get(key)??new Map<string,Hit>()
    if(!group.has(topic.id))group.set(topic.id,{topic,weight,intent:''})
    index.set(key,group)
  }
  register(topic.title,64)
  for(const word of principle(topic.id).terms)register(word,58)
}
// Reading titles can be clearer than chapter titles. Offer their linked
// lectures for exact title queries only, below explicit vocabulary.
const readingTitles=new Map(further.map(r=>[termKey(r.title),r]))
const suffixes:[RegExp,Intent][]=[
  [/(?:的)?(?:反例|易错点|误区|什么时候不能用|不能用的情况)$/,'pitfall'],
  [/(?:的)?(?:典型例题|经典例题|例题解析|例题|例子|举例)$/,'example'],
  [/(?:的)?(?:适用条件|成立条件|使用条件|判定条件|应用条件|原则|充分必要条件|充要条件|条件|严格定义|定义|概念|适用范围|使用范围|应用范围|是什么|怎么用|何时用|什么时候用|什么时候可以用|有什么用|用途)$/,'concept'],
  [/(?:的)?(?:图解|图示)$/,'diagram'],
  [/(?:的)?推导$/,'why'],
  [/(?:的)?(?:练习题|随堂练习)$/,'tasks']
]
const hits=(key:string)=>Array.from(index.get(key)?.values()??[])
// A comparison must be a documented pair or have one shared entry.
// Never treat two unrelated nouns as two independent positive matches.
function comparison(key:string):Hit[]{
  const pair=/^(一元函数|二元函数|多元函数)?([一-鿿]{2,13}?)(?:与|和|跟|及|、|vs)([一-鿿]{2,13}?)(?:有何区别|有什么区别|区别与联系|区别|关系|联系|差别|比较)?$/.exec(key)
  if(!pair)return []
  const [,scope,a,b]=pair
  const matrixRelations=new Map([
    ['相似',['similarity','相似 · 对同一线性变换换基，特征值不变']],
    ['合同',['congruence','合同 · 对二次型换元，特征值可以变']],
    ['等价',['elementary','等价 · 同型矩阵的秩相同']]
  ])
  const pairNames=[a,b].map(s=>s.replace(/^矩阵|矩阵$/g,''))
  if(!scope&&pairNames[0]!==pairNames[1]&&pairNames.every(s=>matrixRelations.has(s))){
    return pairNames.map((name,i)=>{
      const [id,cue]=matrixRelations.get(name)!
      return {topic:topicIndex.get(id)!,weight:58-i,intent:'concept',cue}
    })
  }
  const derivativePair=[a,b].map(s=>s.replace(/^(可微|可导)性$/,'$1')).sort().join('/')
  if(derivativePair==='可导/可微'){
    const found:Hit[]=[]
    if(!scope||scope==='一元函数')found.push({topic:topicIndex.get('differentiable')!,weight:58,intent:'concept',cue:'一元函数 · 内点可导与可微等价'})
    if(scope!=='一元函数')found.push({topic:topicIndex.get('total')!,weight:57,intent:'concept',cue:'多元函数 · 偏导都存在未必可微'})
    return found
  }
  if(scope){
    if(scope==='一元函数')return []
    if([a,b].some(x=>/^偏导(?:数)?(?:存在|连续)?$/.test(x))&&[a,b].some(x=>/^可微性?$/.test(x)))return hits('全微分')
    return []
  }
  for(const name of [a+'与'+b,b+'与'+a,a+'与'+b+'关系',b+'与'+a+'关系']){
    const found=hits(name)
    if(found.length)return found
  }
  const right=index.get(b)
  return right?hits(a).filter(h=>right.has(h.topic.id)):[]
}
function related(key:string):Hit[]{
  if(!/^[一-鿿]{3,30}$/.test(key))return []
  const topic=key.replace(/^(?:求解|计算|求|判断|如何求|怎么求|怎样求|怎么计算|如何计算|如何判断|怎么判断)(?=[一-鿿]{2})/,'')
  const variants:string[]=[]
  const test=topic.replace(/(?:的)?(?:判敛法|审敛法|敛散性怎么判断|收敛性判别法|敛散性判别法|判敛方法|收敛判别法)$/,'')
  if(test!==topic)variants.push(test+'判别法',test+'审敛法',test+'敛散性')
  if(topic!==key&&key.includes('判断'))variants.push(topic+'判别',topic+'判定',topic+'判别法')
  if(topic!==key)variants.push(topic)
  const base=topic.replace(/(?:基本性质|主要性质|常用性质|性质|计算方法|计算公式|计算|求法|求解方法|怎么算|如何计算|怎么求|如何求|怎样求|如何判断|怎么判断|判定方法|判定|判断方法|法则)$/,'')
  if(base!==topic)variants.push(base)
  for(const word of variants){
    if(word.length<2)continue
    const found=hits(word)
    if(found.length)return found.map(h=>({...h,weight:43,intent:'concept',cue:'相关讲义 · '+word}))
  }
  return []
}
export function directTerms(query:string):Hit[]{
  if(!query||query.length>160)return []
  const key=termKey(query)
  if(/^(?:可微性?|可微性?定义|什么叫可微)$/.test(key))return [
    {topic:topicIndex.get('differential')!,weight:58,intent:'concept',cue:'一元函数 · 一阶增量与微分'},
    {topic:topicIndex.get('total')!,weight:57,intent:'concept',cue:'多元函数 · 全增量与全微分'}
  ]
  if(/^(?:二元|二元函数|多元函数|二重)极限存在(?:的)?(?:充要条件|充分必要条件|条件)$/.test(key))return [
    {topic:topicIndex.get('multi-limit')!,weight:58,intent:'concept',cue:'二元极限 · 沿所有直线相同仍不够'}
  ]
  if(/^(?:一元函数|函数|双侧)?极限存在(?:的)?(?:充要条件|充分必要条件|条件)$/.test(key))return [
    {topic:topicIndex.get('limit-sides')!,weight:58,intent:'concept',cue:'一元函数 · 同一点左右极限存在且相等'}
  ]
  if(/^(?:无穷小量?)?(?:同阶(?:无穷小量?)?(?:与|和|跟|、|vs)等价|等价(?:无穷小量?)?(?:与|和|跟|、|vs)同阶)(?:无穷小量?)?(?:有何区别|有什么区别|区别|关系|比较)?$/.test(key))return [
    {topic:topicIndex.get('small-order')!,weight:58,intent:'concept',cue:'比较无穷小 · 同阶未必等价'}
  ]
  const exact=hits(key)
  const compared=comparison(key)
  if(compared.some(v=>v.cue))return compared
  if(exact.length)return exact
  if(compared.length)return compared.map(h=>({...h,intent:'concept',cue:'对照阅读 · '+h.topic.title}))
  for(const [pattern,intent] of suffixes){
    const stem=key.replace(pattern,'')
    if(stem===key||!stem)continue
    const found=hits(stem)
    if(found.length)return found.map(h=>({...h,intent}))
  }
  // An explicit dictionary entry (e.g. 全概率公式) always wins. Only accept
  // a formula suffix after a known, nontrivial mathematics term.
  if(/^[一-鿿]{2,}公式$/.test(key)){
    const found=hits(key.slice(0,-2))
    if(found.length)return found
  }
  const reading=readingTitles.get(key)
  if(reading)return reading.topics.map((id,i)=>({topic:topicIndex.get(id)!,weight:46-i,intent:'concept',cue:'关联讲义 · '+reading.title}))
  const matches=related(key)
  if(matches.length)return matches
  const topics=new Set(formulaTargets(query).map(v=>(v.row??v.sheet.rows[0]).topic))
  return topics.size?independent.topics.filter(t=>topics.has(t.id)).map(topic=>({topic,weight:49,intent:'concept'})):[]
}

export const subjectTerms:Record<Subject,string[]>={
  c:['高等数学','高数','微积分'],
  l:['线性代数','线代','线性代数基础'],
  p:['概率论与数理统计','概率论和数理统计','概率统计','概率论','数理统计','概率','概统']
}
const courseSubjects=new Map((Object.keys(subjectTerms) as Subject[]).flatMap(s=>subjectTerms[s].map(word=>[word,s] as const)))
export const subjectFor=(input:string)=>courseSubjects.get(termKey(input).replace(/(?:章节|考点|公式)?目录$/,''))
export function outsideCourse(text:string,t:Track,group:string){
  if(group==='全部'||group==='真题'){
    const ref=paperNumber(text)
    if(ref?.track&&ref.track!==t){
      // The hint comes from the query alone. Never look up another track's bank here.
      const paperQuery=ref.year+'-'+ref.no
      return {title:names[ref.track]+' '+paperQuery,scope:String(ref.track),path:'/',paperQuery}
    }
  }
  if(!['全部','考点','公式'].includes(group))return
  const formulas=group==='公式'
  if(t===2&&subjectFor(text)==='p')return {title:subjects.p,scope:'13',path:(formulas?'/formulas':'/study')+'?subject=p'}
  const known=directTerms(text)
  if(!known.length||known.some(v=>inTrack(v.topic,t)))return
  const hit=known[0]
  return {title:hit.topic.title,scope:hit.topic.scope,path:formulas?'/formula/'+hit.topic.id:readingHit(hit)}
}
export function readingHit(hit:Hit){
  return '/topic/'+hit.topic.id+(hit.intent?'?section='+hit.intent:'')
}
export const termDetail=(intent:Intent)=>({
  concept:'适用条件与用途',pitfall:'辨误示例',example:'例题解析',why:'推导与追问',diagram:'互动图解',tasks:'随堂练习','':''
})[intent]
