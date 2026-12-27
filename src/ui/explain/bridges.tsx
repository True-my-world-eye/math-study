import {scene,range,modes,plane,Stroke,Chart,Point,blue,gold,green,muted,Guideline,Key,f,r,par,pi,Arrow,seq,Table,Steps,Label,binom,type Collection} from './model'

export const bridgeScenes={
  'pre-logic':scene('找一行能推翻箭头的例子',[modes('推理方向',['可导推连续','连续推可导']),modes('在零点检验',['平方函数','绝对值','跳跃函数'],1)],(reverse,i)=>{
    const rows=[['$x^2$','是','是'],['$|x|$','否','是'],[r`$\mathbf1_{x>0}$`,'否','否']]
    const [,left,right]=rows[i]
    const [a,b]=reverse?[right,left]:[left,right]
    return {
      board:<Table columns={['函数','可导','连续']} rows={rows} active={i} em={reverse?2:1}/>,
      caption:a==='否'?'所选函数不满足前提':b==='否'?'前提成立，结论失败':'所选函数满足前提和结论',
      note:a==='否'?'前提不成立的样本不能推翻这个方向。试试另一个函数，或调换方向。':b==='否'?'绝对值在零点两侧的斜率分别为 −1 和 1，这是逆命题的反例。':'这支持当前个例。证明一般命题还需要解释为什么所有满足前提的对象都符合结论。'
    }
  }),
  'pre-all':scene('换一下选数的先后顺序',[modes('先后顺序',['先给正数 x','先定正数 y']),range('先选的正数',.1,3,1,.1)],(mode,v)=>{
    const x=mode?v/2:v,y=mode?v:v/2
    return {
      board:<Steps lines={mode?[['声称',r`$y=${f(y)}$ 小于每个正的 $x$`],['取反例',r`$x=y/2=${f(x)}$`],['比较',r`$y=${f(y)}>${f(x)}=x$`]]:[['任给',r`$x=${f(x)}$`],['作选择',r`$y=x/2=${f(y)}$`],['比较',r`$0<${f(y)}<${f(x)}$`]]} active={2}/>,
      caption:mode?r`$\exists y>0,\ \forall x>0,\ y<x$ 不成立`:r`$\forall x>0,\ \exists y>0,\ y<x$ 成立`,
      note:mode?'把滑块移到最左端，依然能构造一个更小的正数。':'第二次选择依赖第一次给出的数。对任何正数都能用同一个办法选出更小的数。'
    }
  }),
  'pre-ind':scene('从哪些起点可以一路推出去',[modes('递推步长',['前进一步','前进两步'],1),modes('已验证的起点',['只验 1','验证 1 和 2'])],(skip,both)=>{
    const at=(i:number)=>[42+52*((i-1)%6),i<7?54:132] as [number,number]
    const reached=(i:number)=>!skip||both||i%2
    return {
      desc:'第一行数字一到六，第二行七到十二。绿色表示能从给定起点按当前步长推出的项。',
      plot:<>{seq(12,1).map(i=>{
        const [x,y]=at(i),yes=reached(i),init=i<=both+1
        return <g key={i}><circle cx={x} cy={y} r="17" stroke={yes?green:muted} strokeWidth={init?3:1.4} strokeDasharray={yes?'':'3 3'} fill={yes?green:'none'} fillOpacity={init?.27:.1}/>
          <Label at={[x,y+5]} color={yes?green:muted}>{i}</Label>
          <Label at={[x,y+40]} color={yes?green:muted}>{init?'起点':yes?'✓':'?'}</Label>
        </g>
      })}</>,
      caption:skip&&!both?'只覆盖了奇数':'每个正整数都能覆盖',
      note:skip&&!both?'空心虚线项仍待证明。再补一个偶数起点，看看原来的空缺。':skip?'两个相邻起点分别接管奇数和偶数。':'从 1 就可以逐个递推，第二个起点可以由第一步得到。'
    }
  }),
  'pre-poly':scene('把目标次数拆成两部分',range('目标次数',0,6,3),k=>{
    const coeff=(n:number)=>binom(4,n)*(-2)**n
    const amount=coeff(k)+coeff(k-2)
    return {
      board:<Table columns={['右侧取','左侧取','系数贡献']} rows={[0,2].map(j=>[j?'$x^2$':'$1$',k-j>=0&&k-j<=4?r`$x^{${k-j}}$`:'无此项',coeff(k-j)])} em={2}/>,
      caption:r`$(1-2x)^4(1+x^2)$ 的 ${k?r`$x^{${k}}$ 项`:'常数项'}系数为 $${amount}$`,
      note:'右边只能取常数或二次项。试试 0 次和 6 次，看看有几种配对能留下来。'
    }
  }),
  'pre-rat':scene('根号里的平方该怎样提出',range('代入 x',-15,15,-4),x=>{
    const u=Math.sqrt(x*x+1),diff=x<0?1/(u-x):u+x
    return {
      board:<Steps lines={[['先判断',r`$\sqrt{x^2}=|${x}|=${Math.abs(x)}$`],['原式',r`$\sqrt{${x*x+1}}+${par(x)}\approx ${f(diff,5)}$`],['共轭',r`$\dfrac1{\sqrt{${x*x+1}}-${par(x)}}\approx ${f(diff,5)}$`]]}/>,
      caption:x<0?'负半轴上两项互相抵消':x>0?'正半轴上两项相加':'原式与共轭后的值均为 1',
      note:x<0?'向左移动，分母越来越大，原式趋于 0。':'向右移动，原式越来越大。在正半轴上改写成共轭分式反而会让分母出现抵消。'
    }
  }),
  'pre-abs':scene('数轴上走多少路',range('中途停靠点 x',-3,4,1,.25),x=>{
    const p=plane(-3.3,4.3,-1,3),a=p.at
    const first=Math.abs(x+1),next=Math.abs(x-2)
    return {
      desc:'两条水平箭头表示从负一到停靠点，再从停靠点到二。移出区间后会有折返。',point:p.readX,
      plot:<Chart p={p} x={[-3,-1,0,2,4]} names={['','']} axes={false}>
        <Stroke pts={[a(-3.3,0),a(4.3,0)]} color={muted} width={1.4}/>
        <Stroke pts={[a(-1,0),a(2,0)]} width={5} color={gold}/>
        <Guideline pts={[a(-1,0),a(-1,2.3)]}/><Guideline pts={[a(2,0),a(2,1.1)]}/>
        <Arrow a={a(-1,2.3)} b={a(x,2.3)}/><Guideline pts={[a(x,2.3),a(x,0)]} color={green}/>
        <Arrow a={a(x,1.1)} b={a(2,1.1)} color={blue}/><Point xy={a(x,0)}/>
        <Label at={a((x-1)/2,2.58)}>{f(first)}</Label><Label at={a((x+2)/2,1.4)}>{f(next)}</Label>
      </Chart>,
      caption:r`$${f(first)}+${f(next)}=${f(first+next)}$`,
      note:first+next>3?'多走了 '+f(first+next-3)+' 个单位，恰好是停靠点到区间最近端点距离的两倍。':'在两端之间移动，第一段增加多少，第二段就减少多少。'
    }
  }),
  'pre-log':scene('同一高度在两条对数曲线上的位置',[modes('底数',['2','1/2'],1),range('目标高度',-2,2,-1,.25)],(half,h)=>{
    const p=plane(-.4,4.6,-2.6,2.6),a=p.at
    const x=2**(half?-h:h)
    return {
      desc:'水平线与对数曲线的交点给出等号位置，横轴上的粗线表示达到目标高度或更高的输入。',
      plot:<Chart p={p} x={[1,2,3,4]} y={[-2,0,2]}>
        <Stroke pts={p.graph(u=>Math.log2(u)*(half?-1:1),.12,4.6)}/>
        <Guideline pts={[a(0,h),a(4.6,h)]} color={blue}/>
        <Guideline pts={[a(x,h),a(x,0)]}/>
        <Stroke pts={[a(half?0:x,0),a(half?x:4.6,0)]} color={gold} width={4}/>
        <Point xy={a(x,h)}/><Point xy={a(x,0)} color={gold}/>{!!half&&<Point xy={a(0,0)} color={gold} open/>}
      </Chart>,
      caption:r`$\log_{${half?'1/2':'2'}}x\ge ${f(h)}\iff ${half?'0<x\\le':'x\\ge'}${half?'(1/2)':'2'}^{${f(h)}}$`,
      note:'分界点约为 '+f(x)+'。'+(half?'递减函数在交点左边更高。注意原点不可取。':'递增函数在交点右边更高。')
    }
  }),
  'pre-trig':scene('把单位圆转四分之一圈',[range('原角（度）',0,360,30,5),modes('操作',['加 90°','取相反角','变为补角','加 180°'])],(degrees,k)=>{
    const t=degrees*pi/180,u=[pi/2+t,-t,pi-t,pi+t][k]
    const p=plane(-1.45,1.45,-1.2,1.2,true),a=p.at,xy=(s:number)=>a(Math.cos(s),Math.sin(s))
    const tag=(s:number)=>r`$(${f(Math.cos(s))},${f(Math.sin(s))})$`
    return {
      desc:'单位圆上的蓝色半径指向原角，绿色半径指向变换后的角。虚线向坐标轴作投影。',
      plot:<Chart p={p} x={[-1,0,1]} y={[-1,1]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(1)-p.X(0)} fill="none" stroke={muted} strokeWidth="1.6"/>
        <Guideline pts={[a(Math.cos(u),0),xy(u),a(0,Math.sin(u))]}/>
        <Arrow a={a(0,0)} b={xy(t)} color={blue}/><Arrow a={a(0,0)} b={xy(u)}/>
        <Point xy={xy(t)} color={blue} r={3}/><Point xy={xy(u)} r={3}/>
      </Chart>,
      legend:<><Key color={blue}>原角</Key><Key>变换后</Key></>,
      caption:tag(t)+' → '+tag(u),
      note:['旧纵坐标变号后成为新横坐标，旧横坐标成为新纵坐标。','关于横轴翻转，纵坐标变号。','关于纵轴翻转，横坐标变号。','绕原点转半圈，两个坐标都变号。'][k]+'图中用度数选角，计算时先换算成弧度。'
    }
  }),
  'pre-angle':scene('围绕中点向两边移动',[range('中点 A（度）',0,180,45,5),range('半差 B（度）',0,60,25,5)],(m,h)=>{
    const p=plane(-65,245,-1.15,1.15),a=p.at,rad=(x:number)=>x*pi/180,s=(x:number)=>Math.sin(rad(x))
    const lower=s(m-h),upper=s(m+h)
    return {
      desc:'正弦曲线上两个输入与中点距离相等。中点处的橙色线段表示两个正弦值之差的绝对值。',
      plot:<Chart p={p} x={[-60,0,90,180,240]} y={[-1,1]} names={['°','']}>
        <Stroke pts={p.graph(s)}/>
        <Guideline pts={[a(m,-1.15),a(m,1.15)]}/>
        <Guideline pts={[a(m-h,0),a(m-h,lower),a(m,lower)]}/>
        <Guideline pts={[a(m+h,0),a(m+h,upper),a(m,upper)]}/>
        <Stroke pts={[a(m,lower),a(m,upper)]} color={gold} width={4}/>
        <Point xy={a(m-h,lower)} color={blue}/><Point xy={a(m+h,upper)}/>
      </Chart>,
      caption:r`$2\cos A\sin B\approx ${f(upper-lower)}$`,
      note:h===0?'半差为零，左右取的是同一个点。':m===90?'中点在波峰。两侧的高度完全一样，哪怕两个输入相距很远。':'固定半差，把中点移过 90°。比较右边减左边的符号，看看哪个因子变号。'
    }
  }),
  'pre-pair':scene('自变量配对后，方程还独立吗',[range('输入 x',0,1,.25,.05),modes('方程组',['两式独立','只知道和'])],(x,k)=>({
    board:<Steps lines={k?[
      ['原式',r`$f(${f(x)})+f(${f(1-x)})=4$`],['交换',r`$f(${f(1-x)})+f(${f(x)})=4$`],
      ['能求出',x===.5?'$f(0.5)=2$':'两项的和为 4']
    ]:[
      ['原式',r`$2f(${f(x)})+f(${f(1-x)})=${f(x)}$`],
      ['交换',r`$2f(${f(1-x)})+f(${f(x)})=${f(1-x)}$`],
      ['解出',r`$f(${f(x)})\approx ${f(x-1/3)}$`]
    ]} active={2}/>,
    caption:x===.5?'中点处两项指向同一个函数值':k?'两式给出了相同信息':'消去交换后的那一项',
    note:x===.5?'这时未知量只有一个，直接合并同类项。':k?'试把输入移到 0.5，虽然两个方程仍然相同，但两个未知量会变成一个。':'把第一式加倍再减第二式，配对的函数值就消掉了。'
  })),
  'pre-mean':scene('周长固定时，怎样围出最大面积',range('长 a',.5,7.5,2,.25),x=>{
    const y=8-x,s=20,h=s*y,w=s*x
    return {
      desc:'实线长方形和虚线正方形的周长都是十六。移动边长时，比较两个图形的面积。',
      plot:<>
        <rect x={132} y={100} width={80} height={80} fill="none" stroke={blue} strokeWidth="2" strokeDasharray="5 4"/>
        <rect x={172-w/2} y={180-h} width={w} height={h} stroke={green} fill={green} fillOpacity=".14" strokeWidth="2.2"/>
        <Label at={[172,171-h]}>{f(x)}</Label><Label at={[182+w/2,186-h/2]} anchor="start">{f(y)}</Label>
      </>,legend:<><Key>边长之和为 8</Key><Key color={blue} dash>面积 16</Key></>,
      caption:r`$ab=${f(x)}\times${f(y)}=${f(x*y,4)}$`,
      note:x===4?'两图重合，取到上界。':r`与最大面积还差 $(a-b)^2/4=${f((x-y)**2/4,4)}$，把两条边调得更接近试试。`
    }
  }),
  'pre-cs':scene('长度固定，转动一个向量',range('变量向量方向（度）',-180,180,25,1),degrees=>{
    const t=degrees*pi/180,x=2*Math.cos(t),y=2*Math.sin(t),dot=3*x-4*y
    const p=plane(-2.7,2.7,-2.5,2.5,true),a=p.at,u=a(3*dot/25,-4*dot/25)
    return {
      desc:'绿色向量长度为二，在半径为二的圆上转动。蓝色箭头表示系数方向，橙色线段表示投影。',
      plot:<Chart p={p} x={[-2,0,2]} y={[-2,2]}>
        <circle cx={p.X(0)} cy={p.Y(0)} r={p.X(2)-p.X(0)} fill="none" stroke={muted}/>
        <Guideline pts={[a(-1.8,2.4),a(1.8,-2.4)]} color={blue}/>
        <Guideline pts={[a(x,y),u]}/>
        <Arrow a={a(0,0)} b={a(1.48,-1.48*4/3)} color={blue}/>
        <Stroke pts={[a(0,0),u]} color={gold} width={4}/>
        <Arrow a={a(0,0)} b={a(x,y)}/><Point xy={u} color={gold} r={3}/>
      </Chart>,legend:<><Key>变量</Key><Key color={blue}>系数方向</Key><Key color={gold}>投影</Key></>,
      caption:r`$3x-4y\approx ${f(dot,5)}$`,
      note:'把角度移到 −53° 或 127° 附近，看两个方向。滑块每格一度，精确取等点用向量比例求。'
    }
  }),
  'pre-seq':scene('固定增量与按比例增长',range('经过多少期',0,12,5),n=>{
    const p=plane(0,12.4,96,185),a=p.at,m=(k:number)=>100+5*k,g=(k:number)=>100*1.05**k
    return {
      desc:'横轴为期数，纵轴为金额。蓝色折线每期加五，绿色折线每期增百分之五。',point:p.readX,
      plot:<Chart p={p} x={[0,3,6,9,12]} y={[100,120,140,160,180]} names={['n','']}>
        <Stroke pts={seq(13).map(i=>a(i,m(i)))} color={blue}/>
        <Stroke pts={seq(13).map(i=>a(i,g(i)))}/>
        <Guideline pts={[a(n,96),a(n,185)]}/>
        <Point xy={a(n,m(n))} color={blue}/><Point xy={a(n,g(n))} r={3}/>
      </Chart>,
      legend:<><Key color={blue}>每期加 5</Key><Key>每期乘 1.05</Key></>,
      caption:'等差 '+m(n)+' 元，等比约 '+f(g(n),2)+' 元',
      note:n<2?'前两项碰巧一样。继续往后，下一步增加的量就不同了。':'每期增加固定金额，或按上期余额增长。从第零期开始，这里一共更新了 '+n+' 次。'
    }
  }),
  'pre-sum':scene('裂开以后，抵消到哪一步',[range('相加项数 n',2,7,4),modes('两因子间距',['相隔 1','相隔 2'])],(n,sel)=>{
    const k=sel+1,s=sel?(1+1/2-1/(n+1)-1/(n+2))/2:1-1/(n+1)
    return {
      board:<Table columns={['分母','正项','负项','结余']} rows={seq(n+k,1).map(i=>[i,i<=n?'1':'',i>k?'−1':'',i<=k?'1':i>n?'−1':'0'])} em={3}/>,
      caption:r`$\sum_{j=1}^{${n}}\dfrac1{j(j+${k})}\approx${f(s,5)}$`,
      note:r`表中是 $1/i$ 的系数，尚未除以公因子 $${k}$。分别看开头和结尾的 ${k} 行，哪些项没有消去？`
    }
  }),
  'pre-axis':scene('固定方向，量出圆盘的半径上限',range('射线方向（度）',-120,120,40,5),degrees=>{
    const t=degrees*pi/180,x=Math.cos(t),y=Math.sin(t),rmax=Math.abs(degrees)>=90?0:2*x
    const p=plane(-1.2,2.6,-1.4,1.4,true),a=p.at
    return {
      desc:'圆盘与纵轴相切，从原点出发的射线在圆内留下绿色线段。指向左半平面时，只碰到原点。',
      plot:<Chart p={p} x={[-1,0,1,2]} y={[-1,1]}>
        <circle cx={p.X(1)} cy={p.Y(0)} r={p.X(1)-p.X(0)} fill={blue} fillOpacity=".14" stroke={blue} strokeWidth="1.7"/>
        <Point xy={a(1,0)} r={2.5} color={blue}/>
        <Arrow a={a(0,0)} b={a(1.35*x,1.35*y)} color={muted} dash/>
        <Stroke pts={[a(0,0),a(rmax*x,rmax*y)]} width={4}/>
        <Point xy={a(0,0)} r={3}/><Point xy={a(rmax*x,rmax*y)} color={gold}/>
      </Chart>,
      caption:rmax?r`$0\le r\le 2\cos\theta\approx${f(rmax)}$`:'只有原点满足条件',
      note:rmax?'绿色部分就是固定该角度后的径向区间，圆心只是圆盘的位置参考。':'半径不能为负。转向右半平面后，射线才有正长度的部分落在圆内。'
    }
  }),
  'pre-conic':scene('横向截线的左右端点',range('固定纵坐标 y',-2,1,-.75,.05),y=>{
    const p=plane(-.4,4.6,-2.32,1.36,true),a=p.at
    const line=seq(81).map(i=>i/20-2.5)
    const curve=seq(81).map(i=>3*i/80-2)
    return {
      desc:'蓝色直线与绿色抛物线围成阴影区域，橙色截线在两个交点处缩为零。',point:(_,v)=>p.readY(v),
      plot:<Chart p={p} x={[0,1,2,3,4]} y={[-2,-1,0,1]}>
        <Stroke pts={curve.map(t=>a(t*t,t))} width={0} fill={green}/>
        <Stroke pts={line.map(t=>a(t*t,t))}/>
        <Stroke pts={line.map(t=>a(2-t,t))} color={blue}/>
        <Stroke pts={[a(y*y,y),a(2-y,y)]} width={4} color={gold}/>
        <Point xy={a(y*y,y)}/><Point xy={a(2-y,y)} color={blue}/>
      </Chart>,
      caption:r`$x$ 从 $${f(y*y,4)}$ 到 $${f(2-y,4)}$`,
      note:r`截线长 $2-y-y^2=${f(2-y-y*y,4)}$。拖至上下两个端点，核对交点处的长度。`
    }
  }),
  'pre-rate':scene('流量相同，哪只水箱升得更快',[range('半径（米）',1,3,2,.1),range('注水时间（分）',1,15,10)],(x,t)=>{
    const h=.6*t/(pi*x*x),w=x*33,top=175-48*h
    return {
      desc:'空圆柱水箱注水后的纵截面示意，水平刻度表示水深。改变半径，水的体积不变时，水深会随底面积改变。',
      plot:<>
        <rect x={172-w} y={top} width={2*w} height={175-top} fill={blue} fillOpacity=".25"/>
        <Stroke pts={[[172-w,26],[172-w,175],[172+w,175],[172+w,26]]} color={muted}/>
        {seq(4).map(i=><g key={i}><Label at={[45,180-48*i]} anchor="end">{i} m</Label>
          <Guideline pts={[[54,175-48*i],[285,175-48*i]]}/></g>)}
        <Stroke pts={[[172-w,top],[172+w,top]]} color={blue}/>
        <Arrow a={[172,175]} b={[172,top]} color={green}/>
      </>,
      caption:r`$V=${f(.6*t)}\,\mathrm{m^3},\ h\approx${f(h,4)}\,\mathrm{m}$`,
      note:'净流入每分钟 0.6 立方米，当前每分钟升高约 '+f(.6/(pi*x*x),4)+' 米。试把半径从 1 改到 2，观察上升速度的比例。'
    }
  }),
  'pre-count':scene('相同的两个人算几种结果',[range('候选人数',3,6,5),modes('两人角色',['不区分','区分顺序'])],(n,ordered)=>{
    const names=Array.from('甲乙丙丁戊己').slice(0,n)
    return {
      board:<Table columns={['',...names]} rows={names.map((s,i)=>[s,...names.map((v,j)=>i===j?'—':!ordered&&j<i?'同组':s+v)])}/>,
      caption:ordered?r`$${n}\times${n-1}=${n*(n-1)}$ 种安排`:r`$\binom{${n}}2=${binom(n,2)}$ 种组合`,
      note:ordered?'行表示组长，列表示记录员。颠倒两人职务是另一种安排。':'主对角线上不能选同一个人，主对角线两侧上下对称的位置表示同一组。'
    }
  })
} satisfies Collection
export const bridgeScene=(id:string)=>(bridgeScenes as Collection)[id]
