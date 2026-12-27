import {scene,range,modes,f,r,Steps,plane,Chart,green,gold,blue,Stroke,Area,Key,type Collection} from '../model'

import {Bell,normalCDF,normalQuantile,fisherCDF,chiCDF,chiDensity,fisherDensity,chiQuantile,fisherQuantile,pdf,probability,twoSide} from '../probability'
export const examples={
  'test-errors':scene('把拒绝线右移，哪一种错误会变多',[range('拒绝阈值 c',0,3,1.5,.05),range('备择下的均值 δ',.5,3,2,.1)],(c,d)=>{
    const p=plane(-3.5,6.5,0,.46),shifted=(x:number)=>pdf(x-d)
    const a=normalCDF(-c),b=normalCDF(c-d)
    return {
      desc:'统计量超过阈值才拒绝。原假设曲线右侧的阴影是误拒，备择曲线左侧的阴影是漏检。',
      plot:<Chart p={p} x={[-3,-2,-1,0,1,2,3,4,5,6]} names={['z','密度']}>
        <Area p={p} top={pdf} a={c} b={6.5} color={green} opacity={.38}/>
        <Area p={p} top={shifted} a={-3.5} b={c} color={blue} opacity={.33}/>
        <Stroke pts={p.graph(pdf,-3.5,6.5,200)}/><Stroke pts={p.graph(shifted,-3.5,6.5,200)} color={blue} dash/>
        <Stroke pts={[p.at(c,0),p.at(c,.45)]} color={gold}/>
      </Chart>,
      point:p.readX,
      legend:<><Key>误拒 α</Key><Key color={blue} dash>漏检 β</Key><Key color={gold}>阈值</Key></>,
      caption:r`$\alpha\approx ${f(a,5)}$，$\beta\approx ${f(b,5)}$`,
      note:r`只在 $Z>c$ 时拒绝。实线下 $Z\sim N(0,1)$，看右尾。虚线下 $Z\sim N(${f(d)},1)$，看左尾。检验功效 $1-\beta\approx ${f(1-b,5)}$，两块阴影取自不同分布。`
    }
  }),
  'test-mean':scene('同一个样本，左尾和双尾的结论可能不同',[range('观测统计量 z',-3.5,3.5,-1.8,.05),modes('事先确定的备择',['少装','多装','偏离'])],(z,i)=>{
    const q=normalQuantile(i===2?.975:.95),v=[normalCDF(z),normalCDF(-z),twoSide(z)][i]
    const shade:[number,number][]=i===0?[[-4,-q]]:i===1?[[q,4]]:[[-4,-q],[q,4]]
    return {
      desc:'原假设成立时的标准正态密度，阴影表示百分之五的拒绝域，实线标出观测值。',
      plot:<Bell marks={[z,...(i===0?[-q]:i===1?[q]:[-q,q])]} shade={shade}/>,
      caption:r`$p\approx ${f(v,6)}$，${v<.05?'拒绝':'不拒绝'}原假设`,
      note:r`正态总体、标准差已知，原假设为均值等于标称值。显著性水平 5%，阴影是拒绝域 $${['Z<-','Z>','|Z|>'][i]}${f(q,5)}$。实线是观测值。先选方向再抽样，不能看完结果再选尾。`
    }
  }),
  'test-two':scene('检验均值差时，先扣掉题设的基准',[range('观测均值差 d',-2,5,2,.1),range('原假设差值 δ₀',-1,2,1,.1)],(x,b)=>{
    const se=Math.sqrt(4/16+9/25),z=(x-b)/se,v=normalCDF(-z)
    return {
      board:<Steps lines={[
        ['第一组',r`$m=16,\ \sigma_X=2$`],
        ['第二组',r`$n=25,\ \sigma_Y=3$`],
        ['标准误',r`$\sqrt{4/16+9/25}\approx ${f(se,5)}$`],
        ['扣掉基准',r`$d-\delta_0=${f(x-b)}$`],
        ['标准化',r`$z\approx ${f(z,5)}$`]
      ]} active={3}/>,
      caption:r`右尾概率${v<.0000005||v>=.9999995?'':'约为 '}${probability(v,6)}，${v<.05?'拒绝':'不拒绝'}原假设`,
      note:r`两组独立正态样本，已知总体方差。$H_0:\mu_X-\mu_Y=\delta_0$，$H_1:\mu_X-\mu_Y>\delta_0$。当 $d$ 超过约 $${f(b+se*normalQuantile(.95),5)}$ 时，才进入 5% 拒绝域。`
    }
  }),
  'test-variance':scene('方差检验的两端为什么不对称',[range('观测比值 R',.05,5,2.2,.05),modes('正态样本',['一组 χ²','两组 F'])],(s,i)=>{
    const q=(a:number)=>i?fisherQuantile(a,9,14):chiQuantile(a,9)
    const a=q(.025),b=q(.975),x=i?s:9*s,u=i?5.25:47
    const tail=(upper:boolean)=>i?fisherCDF(x,9,14,upper):chiCDF(x,9,upper)
    const v=2*Math.min(tail(true),tail(false))
    const fn=i?(z:number)=>fisherDensity(z,9,14):(z:number)=>chiDensity(z,9)
    return {
      desc:'正态样本的双侧等尾方差检验。阴影面积两边各百分之二点五，实线是观测统计量。',
      plot:<Bell density={fn} a={0} b={u} cap={i?.85:.12} marks={[x,a,b]} shade={[[0,a],[b,u]]} ticks={i?[0,1,2,3,4,5]:[0,10,20,30,40]}/>,
      caption:r`$${i?'F':'\\chi^2'}=${f(x)}$，${v<.05?'拒绝':'不拒绝'}原假设`,
      note:(i?r`两个独立样本量为 10 和 15，检验方差相等。$R=S_1^2/S_2^2$，用 $F(9,14)$。`:r`样本量 10，检验方差等于 $\sigma_0^2$。$R=S^2/\sigma_0^2$，用 $9R\sim\chi^2(9)$。`)+r`均值未知。临界值约为 $${f(a,4)}$ 和 $${f(b,4)}$，双侧等尾检验的 p 值${v<.0000005||v>=.9999995?'':'约为 '}${probability(v,6)}。`
    }
  }),
} satisfies Collection
