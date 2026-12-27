export interface Mark {
  x:number
  type:'stationary'|'bend'|'intercept'|'hole'|'edge'
  label:string
  dx:number
  dy:number
  align?:'middle'|'start'|'end'
  y?:number
}
export interface Sketch {
  title:string
  formula:string
  range:[number,number,number,number]
  f:(x:number)=>number
  slope:(x:number)=>number
  change:(x:number)=>number
  init:number
  pole?:number
  asymptote?:[number,number]
  marks:Mark[]
  notes:[string,string,string,string]
  axis?:string
}

const peak:Sketch={
  title:'先找对称轴，再画左右两侧',
  formula:'y=6/[(x-1)^2+3]',range:[-4,6,-.18,2.5],init:1,
  f:x=>6/((x-1)**2+3),slope:x=>-12*(x-1)/((x-1)**2+3)**2,change:x=>36*((x-1)**2-1)/((x-1)**2+3)**3,
  asymptote:[0,0],
  marks:[{x:1,type:'stationary',label:'(1, 2)',dx:0,dy:-12},
    {x:0,type:'bend',label:'(0, 3/2)',dx:-8,dy:-8,align:'end'},{x:2,type:'bend',label:'(2, 3/2)',dx:8,dy:-8,align:'start'}],
  notes:['两端都从上方靠近横轴。分母配方后可知关于 $x=1$ 对称。','当 $x=1$ 时分母最小。过峰顶作水平切线，两侧先升后降。','二阶导数在零和二处变号，中间向下弯，外侧向上弯。','沿曲线移动，观察两个拐点处的斜率。']
}
const reciprocal:Sketch={
  title:'放大横轴附近，区分拐点和谷底',
  formula:'y=(x+1)/x^2',range:[-6,5,-.44,1.5],init:-2,
  f:x=>(x+1)/x**2,slope:x=>-(x+2)/x**3,change:x=>2*(x+3)/x**4,
  pole:0,asymptote:[0,0],
  marks:[{x:-2,type:'stationary',label:'谷底',dx:12,dy:11,align:'start'},
    {x:-3,type:'bend',label:'拐点',dx:-9,dy:12,align:'end'},
    {x:-1,type:'intercept',label:'−1',dx:-5,dy:-10,align:'end'}],
  notes:['在原点处断开，两个分支靠近纵轴时都向上。远处都靠近横轴。','左支在 $x=-2$ 处最低，函数值为 $-1/4$。右支持续下降。','拐点在 $(-3,-2/9)$，和谷底很近。左支还会穿过 $(-1,0)$。','滑过 $x=0$ 时注意两侧分支各自向上伸出画框。']
}
const revenue:Sketch={
  title:'在可行销量内画出总收益',axis:'R',
  formula:'R=10xe^{-x/2}',range:[0,6,0,9.1],init:2,
  f:x=>10*x*Math.exp(-x/2),slope:x=>5*(2-x)*Math.exp(-x/2),change:x=>2.5*(x-4)*Math.exp(-x/2),
  marks:[{x:0,type:'edge',label:'0',dx:1,dy:16},{x:6,type:'edge',label:'6',dx:0,dy:17},
    {x:2,type:'stationary',label:'(2, 20/e)',dx:0,dy:-11},{x:4,type:'bend',label:'拐点',dx:10,dy:-9,align:'start'}],
  notes:['销量从零到六。先标起点和销量上限对应的收益，不能任意向右延长。','边际收益在二处变号，总收益先升后降。最高点有水平切线。','销量达到四时，边际收益由减转增，总收益依然在下降。','移动销量，读出切线斜率。上升时边际收益为正，下降时为负。']
}
const quotient:Sketch={
  title:'水平渐近线也能被曲线穿过',
  formula:'y=2x^2/(1-x)^2',range:[-3,5,-.7,5.7],init:.5,
  f:x=>2*x*x/(1-x)**2,slope:x=>4*x/(1-x)**3,change:x=>4*(1+2*x)/(1-x)**4,
  asymptote:[0,2],pole:1,
  marks:[{x:0,type:'stationary',label:'O',dx:5,dy:17},
    {x:-.5,type:'bend',label:'拐点',dx:-12,dy:-16,align:'end'},
    {x:.5,type:'intercept',label:'(1/2, 2)',dx:-9,dy:-10,align:'end'}],
  notes:['先画 $x=1$ 与 $y=2$。竖线处断开，两侧都趋向正无穷。','原点是唯一极小点。左支先减后增，右支始终递减。','左侧在 $x=-1/2$ 处改变弯曲方向。到了 $x=1/2$，曲线穿过水平渐近线。','查看 $x=1/2$ 的切线，有限处的相交不影响远处的极限。']
}
const exponential:Sketch={
  title:'同一处断点，两侧趋向不同',
  formula:'y=(x+6)e^{1/x}',range:[-10,10,-5,20],init:3,
  f:x=>(x+6)*Math.exp(1/x),slope:x=>Math.exp(1/x)*(x-3)*(x+2)/(x*x),change:x=>Math.exp(1/x)*(13*x+6)/x**4,
  pole:0,asymptote:[1,7],
  marks:[{x:0,y:0,type:'hole',label:'',dx:0,dy:0},
    {x:-6,type:'intercept',label:'−6',dx:-1,dy:17},
    {x:-2,type:'stationary',label:'极大',dx:-7,dy:-13,align:'end'},
    {x:3,type:'stationary',label:'极小',dx:8,dy:20,align:'start'},
    {x:-6/13,type:'bend',label:'拐点',dx:-21,dy:24,align:'end'}],
  notes:['画斜线 $y=x+7$。左支趋于原点但取不到，右支趋于正无穷，故 $x=0$ 为竖直渐近线。','极大点在 $x=-2$，极小点在 $x=3$。两个极值不在同一连续区间。','在 $x=-6/13$ 处二阶导数变号。左支穿过 $(-6,0)$，原点画空心点。','比较零两侧。只有一侧趋于无穷，也能形成铅直渐近线。']
}
const slanted:Sketch={
  title:'两支曲线都在斜渐近线上方',
  formula:'y=x+4/x^2',range:[-6,7,-5.6,9],init:2,
  f:x=>x+4/x**2,slope:x=>1-8/x**3,change:x=>24/x**4,
  pole:0,asymptote:[1,0],
  marks:[{x:2,type:'stationary',label:'(2, 3)',dx:7,dy:17,align:'start'},
    {x:-Math.cbrt(4),type:'intercept',label:'−∛4',dx:-6,dy:-13,align:'end'}],
  notes:['斜渐近线为 $y=x$。因为 $4/x^2>0$，两支始终在它上方。竖直渐近线为 $x=0$。','右支在 $(2,3)$ 处先减后增。左支持续上升，在 $(-\\sqrt[3]4,0)$ 穿过横轴。','两支的二阶导数都是正数，向上弯曲。断点不属于图像，也不能充当拐点。','观察极小值只在右支局部成立，左支可下降到任意低的位置。']
}
export const sketches:Record<string,Sketch>={
  'p2-1988-14':peak,'p2-1989-22':reciprocal,'p3-1989-14':revenue,
  'p3-1989-37':quotient,'p3-1993-34':exponential,'p2-1994-17':slanted
}
