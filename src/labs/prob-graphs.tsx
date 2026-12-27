import {Plane,Spot,blue,gold,mint} from './Graphs'
import {format as fmt,tex as r,arc,PI,percent} from './common'
import {Curve,Line,Poly,type Diagram} from './draw'
import {normalRange} from './stat'
export const probGraphs:Record<string,Diagram>={
  normal:{
    formula:r`P(a\le X\le b)=\Phi\left(\frac{b-\mu}{\sigma}\right)-\Phi\left(\frac{a-\mu}{\sigma}\right)`,
    task:'在标准正态分布中比较一个和两个标准差内的概率。保持端点不变，改变标准差。',
    inputs:[['\\mu','均值',-2,2,.1,0],['\\sigma','标准差',.5,2,.05,1],['a','左端点',-5,5,.1,-1],['b','右端点',-5,5,.1,1]],
    presets:[['一个标准差',[0,1,-1,1]],['两个标准差',[0,1,-2,2]],['右移且变宽',[1,1.5,-1,1]]],
    scrub:(u,_,v)=>{const x=-5.5+11*u;return [[Math.abs(x-v[2])<Math.abs(x-v[3])?2:3,x]]},
    render:(mu,s,a,b)=>{
      const f=(x:number)=>Math.exp(-.5*((x-mu)/s)**2)/(s*Math.sqrt(2*PI))
      const l=Math.min(a,b),h=Math.max(a,b),p=normalRange((l-mu)/s,(h-mu)/s)
      return {
        picture:<Plane height={276} xrange={[-5.5,5.5]} yrange={[-.11,.97]} xt={1} yt={.2} axisNames={['x','f']} label="正态密度曲线，阴影面积是区间概率">{w=><>
          <Poly w={w} points={[[l,0],...arc(l,h,160).map(x=>[x,f(x)]),[h,0]]} color={gold} fill width={1.2}/>
          <Line w={w} a={[mu,0]} b={[mu,f(mu)]} dash color={blue}/>
          <Curve w={w} lo={-5.5} hi={5.5} f={f} steps={300}/>
          {[l,h].map((x,i)=><Spot key={i} w={w} u={x} v={f(x)} color={gold}/>)}
        </>}</Plane>,
        values:[['区间概率',percent(p),gold],['标准化左端点',(l-mu)/s],['标准化右端点',(h-mu)/s],['密度峰值',f(mu),mint]],
        why:r`先把端点减去均值，再除以标准差。$\Phi$ 是标准正态分布函数。求区间面积用右边累积概率减去左边累积概率。图中某一点的纵坐标是密度，连续型变量取单个指定值的概率为 0。`,
        note:a>b?'已按从小到大排列所选的两个端点。':undefined
      }
    }
  },
  convolution:{
    formula:r`X\sim U(0,1),\quad Y\sim U(0,b),\quad f_{X+Y}(s)=\int f_X(x) f_Y(s-x)\,dx`,
    task:'假设 X、Y 相互独立，拖动 s。比较上方两段区间的重叠长度和下方金色密度的高度。',
    inputs:[['b','第二个区间的长度',.5,2,.1,1],['s','和的取值',-.5,3.5,.05,.7]],
    presets:[['刚开始重叠',[1,.25]],['三角形峰顶',[1,1]],['梯形平台',[1.8,1.4]],['完全分开',[1,2.3]]],
    scrub:u=>[[1,-2.7+6.5*u]],
    render:(b,s)=>{
      const left=Math.max(0,s-b),right=Math.min(1,s)
      const length=(v:number)=>Math.max(0,Math.min(v,1)-Math.max(0,v-b))
      const density=(v:number)=>length(v)/b
      const interval=right>left?'['+fmt(left)+', '+fmt(right)+']':'长度为 0'
      return {
        picture:<Plane height={285} xrange={[-2.7,3.8]} yrange={[-.3,2.28]} xt={1} yt={.5} label="两个支撑区间的交集及和的密度函数">{w=><>
          <Line w={w} a={[0,1.95]} b={[1,1.95]} color={mint} width={5}/>
          <Line w={w} a={[s-b,1.56]} b={[s,1.56]} color={blue} width={5}/>
          {right>left&&<rect x={w.x(left)} y={w.y(2.06)} width={w.x(right)-w.x(left)} height={w.y(1.44)-w.y(2.06)} fill={gold} opacity=".27"/>}
          <text x={w.x(-1.52)} y={w.y(1.94)+4} fill={mint}>[0, 1]</text><text x={w.x(-2.47)} y={w.y(1.2)} fill={blue}>[s − b, s]</text>
          <Poly w={w} points={[[-.5,0],[0,0],[Math.min(b,1),density(Math.min(b,1))],[Math.max(b,1),density(Math.max(b,1))],[b+1,0],[3.6,0]]} color={gold}/>
          <Line w={w} a={[s,0]} b={[s,density(s)]} dash/><Spot w={w} u={s} v={density(s)} color={gold}/>
        </>}</Plane>,
        values:[['重叠区间',interval],['重叠长度',length(s),mint],['和的密度',density(s),gold]],
        why:r`在给定和 $s$ 时，要求 $0<x<1$ 且 $0<s-x<b$。因此积分区间的下限取 $\max(0,s-b)$，上限取 $\min(1,s)$。若没有正长度的交集，密度为零。在交集里被积函数恒等于 $1/b$，故密度等于重叠长度除以 $b$。`
      }
    }
  },
  bayes:{
    formula:r`P(A\mid +)=\frac{P(+\mid A)P(A)}{P(+\mid A)P(A)+P(+\mid \bar A)P(\bar A)}`,
    task:'设 A 表示零件有缺陷，+ 表示检测报警。降低缺陷率，同时保持检测表现不变。报警后真正有缺陷的比例会怎样变？',
    inputs:[['p','缺陷率（%）',.1,50,.1,1],['a','有缺陷时报警（%）',50,100,.5,95],['b','合格时误报（%）',0,30,.1,5]],
    presets:[['低缺陷率',[.2,95,5]],['降低误报',[1,95,.5]],['没有误报',[1,95,0]]],
    render:(p,a,b)=>{
      const hit=p*a,falseHit=(100-p)*b,all=hit+falseHit,ratio=hit/all
      const nodes:[number,number,string,string,string][]=[
        [76,138,'共检测','10 000 件','var(--bright)'],[215,72,'有缺陷',fmt(p*100),mint],[215,202,'合格',fmt(10000-p*100),blue],
        [372,40,'正确报警',fmt(hit),mint],[372,106,'漏报',fmt(p*(100-a)),'var(--muted)'],[372,170,'误报',fmt(falseHit),gold],[372,236,'正确放行',fmt((100-p)*(100-b)),'var(--muted)']]
      return {
        picture:<svg className="plot" viewBox="0 0 450 278" role="img" aria-label="一万件零件按真实情况和检测结果分组">
          {[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]].map(([i,j])=><path key={j} d={'M'+(nodes[i][0]+48)+' '+nodes[i][1]+' L'+(nodes[j][0]-48)+' '+nodes[j][1]} fill="none" stroke={nodes[j][4]} opacity=".8" strokeWidth="1.8"/>)}
          {nodes.map(([x,y,title,n,c])=><g key={title}>
            <rect x={x-48} y={y-26} width="96" height="52" rx="7" stroke={c} strokeOpacity=".6" fill={c} fillOpacity=".06"/>
            <text x={x} y={y-5} textAnchor="middle" fill="var(--sub)" fontSize="13">{title}</text>
            <text x={x} y={y+15} textAnchor="middle" fill={c} fontSize="16" fontWeight="600">{n}</text>
          </g>)}
        </svg>,
        values:[['先验概率',percent(p/100)],['报警概率',percent(all/10000),gold],['报警后缺陷率',percent(ratio),mint]],
        why:'以 10 000 件为基数，预计 '+fmt(hit)+' 件正确报警，'+fmt(falseHit)+' 件误报。题目已经给出报警这个条件，分母就只计 '+fmt(all)+' 件报警品。分子只计有缺陷且报警的部分。表中的件数是理论期望，可以有小数。'
      }
    }
  }
}
