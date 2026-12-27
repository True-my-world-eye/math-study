import type {Chapter,Question,Topic,Subject,Track} from './model'
import {historyOf,type History} from './history'
import {complete,scored,type Run} from './run'
import {chapterById} from './chapters'
import {inTrack} from './model'
import {independent,type Data} from './library'
import {hasHidden} from './select'

export type Checkpoint='short'|'all'|Subject
type Step={needs:string[],keys:string[],goal:string,check:string,short:boolean}
const step=(needs:string,keys:string,goal:string,check:string,short=false):Step=>({
  needs:needs?needs.split(' '):[],keys:keys.split(' '),goal,check,short
})
export const pathMap:Record<string,Step>={
  c01:step('','equivalent continuity trig-limit taylor-limit','区分函数值和极限，知道相减时该展开到哪一阶。','遇到两个等价小量相减，试写出下一阶。再检查左右极限是否一致。',true),
  c02:step('c01','chain derivative implicit higher','把求导过程拆成外层、内层和自变量三步。','独立算一遍差商。遇到隐函数时，把含未知导数的项移到同一侧。',true),
  c03:step('c02','monotone extrema lagrange asymptote','从导数的符号画出增减表，再讨论极值或根的个数。','把不可导点、区间端点一并列出，并解释每个候选点能否取到。'),
  c04:step('c02','substitute parts integral-table primitive','从被积式找微分因子，决定先换元还是分部。','把得到的原函数求导。对数的绝对值和积分常数是否处理完整？'),
  c05:step('c04','variable-limit symmetry riemann improper','从一元积分中识别变限、对称区间和反常端点。','换元后核对上下限。碰到无穷区间或奇点，先写出相应极限。',true),
  c06:step('c05','volume area shell polar-area','先画出封闭区域，再选竖切、横切或极角。','能说清楚微元的宽度和高度。旋转时能指出半径从哪条轴量起。'),
  c07:step('c04','linear-ode characteristic separate particular','区分可分离变量、一阶线性和常系数方程。','将常数代回初值，最后把解和导数代回原方程，并检查除法有没有漏解。',true),
  c08:step('c02 c03','multi-chain hessian partial implicit-multi','用依赖图追踪每个变量，再判断驻点类型。','遮住答案写出求导路径。二阶判别式恰好为零时，能返回原函数继续判断。',true),
  c09:step('c05 c08','order polar cartesian double-sym','画出投影区间，决定按哪一个方向切开区域。','换序后用一个内部点检验上下限。改极坐标时检查面积因子和角度范围。',true),
  c10:step('c01 c05','radius geometric alternating power-sum','先查通项是否趋零，再在正项、交错和幂级数中选择判别法。','幂级数单独验两个端点。把首项代回和函数，核对移位与起始下标。',true),
  c11:step('c08','plane dot-space cross distance','用法向量、方向向量和一个已知点写出几何条件。','分别用数量积和向量积检验垂直与平行，检查所求方向是否需要单位化。'),
  c12:step('c09 c11','green gauss cylindrical line-two','明确积分对象、取向和边界，判断能否补成闭路或闭面。','同一道题先按参数积分，再用积分定理验算。补入的边或面要扣回。',true),
  c13:step('c03 c07','elasticity difference marginal surplus','把价格、需求量、总收益和总成本放在同一自变量下。','反求一个最优价格并检查可行区间。做差分题时用初值和下一期试算。',true),
  l01:step('','det-row det-linear cofactor det-product','利用行列性质制造零，追踪符号和倍数。','自己选一阶展开，换一行再算。整体倍数和单行倍数对行列式的作用不同。'),
  l02:step('l01','rank inverse adjoint mat-multiply','从尺寸和秩出发，选择乘法、消元或求逆。','用原矩阵乘所求逆矩阵核对。行变换前后，列之间的线性关系应保持。',true),
  l03:step('l02','independent span max-independent schmidt','把线性表示写成方程，选出极大无关组。','在最简形里找主元，再回到原列取向量。至少挑一个其余向量做表示。'),
  l04:step('l02 l03','system-rank null-basis parameter-system particular-system','先看方程是否相容，再算自由变量个数。','检查特解是否满足非齐次方程，每个自由方向是否满足齐次方程。',true),
  l05:step('l04','eigen diagonalize trace eigen-power','把求特征向量转化为求一组齐次方程的非零解。','核对迹和行列式。若有重根，逐一检查对应特征空间的维数。',true),
  l06:step('l05','positive quadratic-matrix complete-square orth-form','写出对称矩阵，区分配方法和正交变换保留的量。','还原二次型的交叉项，检查系数是否减半。再对照正、负惯性指数。'),
  p01:step('','conditional independent-event bayes event','固定样本空间，把事件拆成互不相交的部分。','在树状图上标注每一步的条件。把各条完整路径的概率相加，检查总和。',true),
  p02:step('p01 c05','density binomial normal transform-dist','从变量的取值范围出发，写出分布函数或密度。','离散变量查跳跃，连续变量查归一化，再单独核对支撑边界。'),
  p03:step('p02 c09','joint-table marginal-density conditional-dist convolution','把二维分布放回表格或平面区域。','固定一个坐标求截长，边缘密度再积一次应为 1。分母为零时不能直接相除。',true),
  p04:step('p02 p03','variance covariance expectation correlation','辨认原点矩、中心矩和线性组合的方差。','展开平方，标明每一个交叉项。取消独立条件，再判断哪一步会改变。'),
  p05:step('p04','clt lln chebyshev laplace-clt','分清依概率收敛与依分布收敛，辨认和与均值的尺度。','对同一个概率事件，分别用和与均值写标准化，确认上下限一致。'),
  p06:step('p02 p04','sample sampling student-t chi-square','确定总体分布和样本量，再构造统计量。','画出标准化的分子分母，注明独立性和损失的自由度。'),
  p07:step('p06','mle mom-estimate mle-boundary','根据支撑集列出参数范围，再写矩方程或似然函数。','在驻点和边界之间比较，检查估计结果是否与样本取值相容。',true),
  p08:step('p07','test-mean test-errors test-variance test-two','写出备择假设方向，再确定检验统计量和拒绝域。','明确单尾或双尾，查对分位点的下标约定。用题目语境解释未拒绝的含义。')
}

export function diagnosticChapters(t:Track,scope:Checkpoint){
  return [...chapterById.values()].filter(c=>inTrack(c,t)&&(scope==='all'||scope==='short'&&pathMap[c.id].short||scope===c.subject))
}
export function chooseDiagnostic(t:Track,scope:Checkpoint,h:History,holds?:Data['holds']){
  const selected=diagnosticChapters(t,scope)
  const occupied=new Set(h.recent.flatMap(r=>r.state==='active'?r.items.map(i=>i.qid):[]))
  return selected.map((c,index)=>{
    const keys=pathMap[c.id].keys
    const rank=(q:Question)=>{
      const trial=h.reviews.get(q.id)?.history
      const i=keys.indexOf(q.topic)
      const difficulty=(i<0?keys.length:i)*2+Number(q.kind!==(index%2?'fill':'choice'))
      return [Number(occupied.has(q.id)),trial?.length??0,trial?.[0]?.time??0,difficulty]
    }
    const questions=independent.questions.filter(q=>!holds?.has(q.id)&&q.chapter===c.id&&inTrack(q,t)&&(q.kind==='choice'||q.kind==='fill')&&q.answer)
    const first=questions.sort((a,b)=>{
      const x=rank(a),y=rank(b)
      return x.map((v,i)=>v-y[i]).find(k=>k!==0)??0
    })[0]
    if(!first)throw Error('本章的基础自测题暂时不可用，请先完成进行中的试卷。')
    return first
  })
}
export function validDiagnostic(items:{qid:string,points:number}[],byId:Map<string,Question>){
  const seen=new Set<string>()
  return items.length>0&&items.every(i=>{
    const q=byId.get(i.qid)
    if(!q||q.paper||!(q.kind==='choice'||q.kind==='fill')||!q.answer||q.points!==i.points||seen.has(q.chapter))return false
    seen.add(q.chapter)
    return true
  })
}

export type Concern={topic:string,id:string,reason:string,points:number,flag:boolean,runId:string,index:number}
export type PathRow={chapter:Chapter,needs:Chapter[],topics:Topic[],tried:Set<string>,read:number,problems:Concern[],marked:boolean,
  state:'fix'|'new'|'practice'|'check',start:Topic,step:Step,attempts:number,written:boolean}
const trouble=(i:Run['items'][number],runId:string,index:number,topic:string):Concern=>({id:i.qid,runId,index,topic,reason:i.reason??(i.response.trim()||i.paperWork?'':'未作答'),points:i.points-(i.earned??0),flag:i.flag})
export function pathRows(data:Data,h:History,run?:Run):PathRow[]{
  const byId=data.byId
  const visible=(r:Run)=>r.track===data.track&&!hasHidden(r,data.reserved)&&r.items.every(i=>byId.has(i.qid)&&!data.holds.has(i.qid))
  if(run&&(run.state!=='done'||!visible(run)))return []
  const recent=h.recent.filter(visible)
  const progress=recent.length===h.recent.length?h:historyOf(recent,[...h.marks.values()])
  const tested=new Set(run?.items.map(i=>byId.get(i.qid)?.chapter))
  const errors=run?run.items.flatMap((i,j)=>scored(i)&&(!complete(i)||i.flag)?[trouble(i,run.id,j,byId.get(i.qid)!.topic)]:[]):
    progress.mistakes.map(m=>{const {i,r,index}=m.trigger!;return trouble(i,r.id,index,byId.get(i.qid)!.topic)})
  return data.chapters.filter(c=>!run||tested.has(c.id)).map(c=>{
    const step=pathMap[c.id]
    const topics=data.topics.filter(v=>v.chapter===c.id)
    const readTopics=topics.filter(v=>h.marks.get(data.track+':topic:'+v.id)?.read)
    const chapterTrials=progress.trials.filter(v=>byId.get(v.i.qid)?.chapter===c.id)
    const tried=new Set(chapterTrials.map(v=>v.i.qid))
    const written=chapterTrials.some(v=>byId.get(v.i.qid)?.kind==='written'&&complete(v.i)&&!v.i.flag)
    const problems=errors.filter(v=>byId.get(v.id)?.chapter===c.id).sort((a,b)=>b.points-a.points)
    const marked=problems.some(v=>v.flag)
    const needs=step.needs.map(id=>chapterById.get(id)!).filter(v=>inTrack(v,data.track))
    const focus=problems[0]?.topic??run?.items.map(i=>byId.get(i.qid)).find(q=>q?.chapter===c.id)?.topic
    const start=topics.find(tp=>tp.id===focus)??topics.find(tp=>!readTopics.includes(tp))??topics.find(tp=>tp.id===step.keys[0])??topics[0]
    const state=problems.length?'fix':tried.size===0?'new':tried.size<3||!written?'practice':'check'
    return {chapter:c,topics,needs,read:readTopics.length,tried,attempts:chapterTrials.length,written,problems,marked,step,start,state}
  })
}
export function recommend(rows:PathRow[]){
  return rows.find(v=>v.problems.some(p=>p.points>0))??rows.find(v=>v.problems.length)??rows.find(v=>!v.tried.size)??rows.find(v=>v.state==='practice')??rows[0]
}
