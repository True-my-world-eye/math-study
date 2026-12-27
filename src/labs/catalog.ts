import {topicIndex} from '../core/library'
import {inTrack,type Track,type Subject,type Topic} from '../core/model'

type LabType='space'|'graph'|'work'|'calc'
const space=[
  ['solid','旋转体的三段截面','转动立体，拖动转轴和切片，找出圆环变圆盘、最远端换边的两个分点。','volume section shell area'],
  ['volume-slice','二重积分的立体切片','从底面到顶面，在两种积分次序下核对同一体积。','double order cartesian area section triple'],
  ['plane-local','切平面与鞍点','在曲面上换一个点，比较两条切线和切平面的变化。','partial total hessian mixed gradient tangent-plane taylor-two'],
  ['planes','从三个平面看方程组的解','改变一个系数和一个常数项，判断交点个数并核对两个秩。','parameter-system system-rank null-basis plane line-relations'],
  ['quadric','圆锥与单双叶双曲面','升降水平切面，观察圆周缩成一点和消失的过程。','surface-types quadrics projection triple cylindrical'],
  ['density-slice','联合密度的条件截面','用切片的面积读出边缘密度，移动阈值计算条件概率。','conditional-dist marginal-density joint-moments variable-independence density']
]
const graph=[
  ['tangent','从割线到切线','缩短两点距离，看割线斜率怎样接近导数。','derivative tangent differentiable differential'],
  ['riemann','矩形逼近曲边面积','改变切分数，比较右端点和与精确积分的差。','riemann newton area mean-integral integral-bound'],
  ['linear','矩阵怎样改变面积','改变两根基向量，观察方向、面积与秩。','det-row mat-multiply independent rank det-product'],
  ['approach','等价代换与抵消','让 x 趋近零，比较同阶比值与相减后的下一阶。','equivalent small-order trig-limit hospital taylor-limit limit-def'],
  ['series-plot','泰勒多项式逼近','把正弦、指数或对数截到不同阶，比较局部误差。','taylor-limit taylor-bound coefficient higher maclaurin taylor-series'],
  ['mean','拉格朗日中值点','移动区间端点，寻找平行于弦的切线。','lagrange rolle fermat cauchy inequality'],
  ['order','交换积分次序','在抛物线与直线之间分别作水平、竖直切片。','order cartesian double area'],
  ['polar','极坐标的面积元','调整半径和角度，观察扇环与局部矩形的差别。','polar double-sym double polar-area'],
  ['multi-limit','沿不同路径取极限','改变直线斜率，检验二元函数在原点是否有极限。','multi-limit partial total continuity multi-domain'],
  ['slope','微分方程方向场','从不同初值沿切向前进，比较欧拉折线与精确解。','linear-ode separate ode-model economic-ode'],
  ['sums','级数的部分和','改变公比或项数，比较振荡、发散与收敛。','geometric series ratio-root power-sum radius function-series'],
  ['projection','向量投影与正交化','拖动向量分量，把它拆成平行和垂直两部分。','schmidt inner-product orthogonal span dot-space'],
  ['quad','二次型的等高线','旋转主轴，观察椭圆、双曲线和退化情形。','quadratic-matrix orth-form positive spectral eigen quadratic-extrema'],
  ['normal','正态分布区间概率','调整均值、标准差与区间，观察阴影面积。','normal density cdf clt laplace-clt quantile'],
  ['convolution','卷积中的重叠区间','平移两个均匀密度的支撑区间，观察和的密度。','convolution uniform-dist joint-cdf variable-independence marginal-density'],
  ['supply','收益、成本与最优产量','调整需求与成本，找出利润峰值和边界。','marginal elasticity surplus'],
  ['slice','球体的水平截面','移动切面，比较截面法、柱坐标与球坐标。','triple cylindrical quadrics surface-one surface-types'],
  ['fourier','方波的傅里叶逼近','增加奇次谐波，查看跳跃处的收敛和过冲。','fourier dirichlet'],
  ['bayes','从报警结果反推缺陷率','用频数树比较先验、总概率与后验。','bayes conditional independent-event']
]
const work=[
  ['matrix','矩阵消元','输入矩阵，逐步做行变换，求秩、行列式、逆和线性方程组的解。','rank system-rank inverse elementary det-row parameter-system null-basis particular-system equivalent-group'],
  ['integral','定积分估算','输入函数和区间，用复化辛普森公式估算并检查误差。','newton riemann symmetry def-change area integral-parts primitive integral-bound variable-limit substitute substitute-two rational trig-integral radical'],
  ['function','函数绘图与求导','输入初等函数，查看函数图像、取值和局部斜率。','domain compose derivative chain log-diff inverse-derivative tangent asymptote elementary-function parity period derivative-rules sketch'],
  ['limit','左右极限表','从两侧逐步靠近同一点，比较函数值与数值误差。','limit-sides discontinuity continuity rationalize power-limit limit-rules join-diff'],
  ['bisection','二分法求根','找出变号区间，逐步收缩区间并检查残差。','ivt roots monotone'],
  ['product','矩阵乘积与转置','核对行列数，自行输入两矩阵，检查逐项乘积。','mat-multiply symmetric block orthogonal rank-product rank-one'],
  ['data','样本统计量','输入一组观测，核对均值、方差和顺序统计量。','sample sampling empirical estimator mom-estimate'],
  ['scalar','数学表达式计算','计算根式、分数、指数、对数、三角函数与常数。','domain integral-table']
]
const calc=[
  ['fixed','线性递推数列','计算递推值、不动点和收敛条件。','recurrence squeeze'],
  ['diff','微分与实际增量','比较幂函数的一阶近似与实际增量。','differential derivative'],
  ['curve','抛物线的曲率','计算指定点的曲率、曲率半径和曲率中心。','curvature parametric'],
  ['stationary','三次函数极值','解导函数的方程，区分极值和水平拐点。','extrema monotone concavity sketch'],
  ['box','剪角折盒的体积','由纸张长宽求剪角的最优尺寸，核对端点。','optimization closed-region'],
  ['parts','分部积分递推','按阶数求零到一上的多项式与指数的乘积积分。','parts integral-parts cyclic-parts'],
  ['powers','反常积分的 p 判别','比较零点附近与无穷远处的收敛门槛。','improper singular comparison-integral'],
  ['washer','圆盘与圆环法','幂曲线绕轴旋转，计算圆环截面积的积分。','volume shell section'],
  ['length','圆弧与旋转曲面','比较圆弧长度、球带面积和角度范围。','arc surface-area'],
  ['spring','变力做功','根据弹簧伸长区间计算力的功和势能差。','work'],
  ['ode','二阶常系数齐次方程','按特征根分类并代入两个初值，写出特解。','characteristic superposition particular nth-order'],
  ['hessian','驻点与二阶判别式','找二元二次函数的驻点，用 Hessian 矩阵分类。','hessian partial mixed total gradient taylor-two'],
  ['ellipse','椭圆上的条件极值','比较两个拉格朗日候选点处的线性函数值。','lagrange-mult'],
  ['triangle','三角形上的二重积分','输入三个顶点，求面积和线性函数积分。','double cartesian centroid double-mean'],
  ['radius','幂级数的收敛区间与收敛域','用比值法找半径，再逐个判断端点。','radius series-compare alternating'],
  ['plane','过三点的平面','求叉积、单位法向量和点面距离。','plane cross distance dot-space'],
  ['green','格林公式与方向','沿椭圆积分线性场，核对区域面积与正负号。','green line-two potential stokes oriented'],
  ['gauss','球面通量','用散度定理求线性场穿过球面的通量。','gauss flux field oriented'],
  ['demand','需求价格弹性','从线性需求计算点弹性和边际收益。','elasticity marginal'],
  ['difference','一阶差分方程','求逐期数值与长期均衡，分辨振荡或发散。','difference difference-force'],
  ['det3','三阶行列式展开','逐项计算代数余子式，展开并求和。','cofactor det-sign adjoint det-linear'],
  ['vandermonde','范德蒙德行列式','输入节点，检查两两差值的乘积与符号。','vandermonde'],
  ['det-factor','行变换倍数跟踪','组合交换、倍乘与整体数乘，核对行列式倍数。','det-row det-product'],
  ['adj','伴随矩阵的秩','根据阶数和秩判断伴随矩阵的秩与行列式。','adjoint rank'],
  ['power','二阶矩阵幂','用连续平方计算非负整数次幂。','mat-power eigen-power diagonalize'],
  ['nullity','解空间维数','从未知量数和两个秩判断解的结构。','null-basis system-rank max-independent independent common-solutions system-from-solutions'],
  ['cramer','克拉默法则','用二阶行列式逐个替换列，比较唯一解条件。','cramer parameter-system'],
  ['eigen','二阶矩阵特征值','根据迹与行列式求根，判断实相似对角化。','eigen trace similarity diagonalize'],
  ['trace','特征值的多项式变换','由已知特征值求多项式矩阵的迹与行列式。','eigen-transform trace'],
  ['sylvester','正定性与顺序主子式','输入实对称三阶矩阵，逐阶验证正定条件。','positive gram'],
  ['square','二元二次型配方','比较配方前后的系数和正负惯性指数。','complete-square congruence'],
  ['basis','换基与坐标','输入平面内两个基向量，求给定向量的新坐标。','transition vector-space'],
  ['choose','排列与组合','比较放回、有序和无序的计数。','classical event event-count'],
  ['event','事件关系','由两事件与交集求并、差、条件概率及独立性。','event conditional independent-event'],
  ['binomial','二项分布','计算点概率、累计概率、均值与方差。','binomial expectation variance pmf'],
  ['hyper','超几何分布','在不放回抽样中计算命中概率，检查取值上下限。','hypergeom classical'],
  ['wait','几何分布','求首次成功的次数分布与尾概率。','geometric-dist'],
  ['poisson','泊松分布','核对给定时长内的计数概率和累计概率。','poisson'],
  ['exp','指数分布','计算等待时间的生存概率与条件概率。','exponential transform-dist'],
  ['joint','二维离散分布','由四格权重求边缘、条件、协方差与独立性。','joint-cdf conditional-dist variable-independence joint-table joint-moments'],
  ['cov','线性组合的方差','用标准差和相关系数求协方差及组合方差。','covariance correlation bivariate-normal moments'],
  ['markov','切比雪夫界','计算偏差概率的上界，比较样本量的影响。','chebyshev lln'],
  ['clt','样本均值的正态近似','按样本量标准化均值，估计双侧区间概率。','clt sampling'],
  ['laplace','二项分布的正态近似','加入连续性修正，与精确概率作比较。','laplace-clt binomial'],
  ['df','抽样分布与自由度','从两组样本的大小推导卡方、t 和 F 的自由度。','chi-square student-t f-dist ci-difference test-two'],
  ['mle','均匀分布的矩估计与极大似然','分别用样本均值和最大值估计未知上限。','mle mle-boundary mom-estimate'],
  ['ci','均值的置信区间','已知总体标准差，计算双侧区间与区间长度。','ci-mean'],
  ['ztest','总体均值的双侧检验','已知方差时计算统计量、p 值并作决策。','test-mean test-errors'],
  ['variance-ci','方差的区间估计与检验','计算卡方分位点，核对区间端点与拒绝域。','ci-variance test-variance']
]
export type Lab={id:string,title:string,sub:string,topics:string[],first:Topic,type:LabType,subject:Subject}
function make(items:string[][],type:LabType):Lab[]{
  return items.map(([id,title,sub,related])=>{
    const topics=related.split(' '),first=topicIndex.get(topics[0])!
    return {id,title,sub,topics,first,subject:first.chapter[0] as Subject,type}
  })
}
export const labs=[...make(space,'space'),...make(graph,'graph'),...make(work,'work'),...make(calc,'calc')]
export const labTitle={space:'空间实验',graph:'图解实验',work:'计算工作台',calc:'计算器'}
export const inLabs=(n:Track)=>labs.filter(x=>inTrack(x.first,n))
export const relatedLabs=(n:Track,id:string)=>inLabs(n).filter(x=>x.topics.includes(id))
