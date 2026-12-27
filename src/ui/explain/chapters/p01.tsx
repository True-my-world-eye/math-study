import {scene,range,plane,Chart,region,Guideline,green,blue,Key,pct,r,seq,modes,Label,Table,gold,muted,type Collection} from '../model'

export const examples={
  'geometric-prob':scene('愿意多等几分钟，能多遇见多少次',[range('甲愿等的分钟数',0,60,15),range('乙愿等的分钟数',0,60,15)],(a,b)=>{
    const p=plane(0,60,0,60,true),at=p.at,missA=(60-a)**2/7200,missB=(60-b)**2/7200
    return {
      desc:'横纵坐标是甲乙各自到达的分钟数。对角线上方是甲先到，下方是乙先到，着色部分是见面事件。',
      plot:<Chart p={p} x={[0,30,60]} y={[0,30,60]} names={['甲','乙']}>
        <path d={region([at(0,0),at(0,a),at(60-a,60),at(60,60)])} fill={green} fillOpacity=".33" stroke={green}/>
        <path d={region([at(0,0),at(b,0),at(60,60-b),at(60,60)])} fill={blue} fillOpacity=".3" stroke={blue}/>
        <Guideline pts={[at(0,0),at(60,60)]}/>
      </Chart>,
      legend:<><Key>甲等乙</Key><Key color={blue}>乙等甲</Key></>,
      caption:'见面概率约为 '+pct(1-missA-missB,2),
      note:r`甲先到却没等到乙的区域是左上角三角形，边长 $${60-a}$。乙先到却没等到甲是右下角，边长 $${60-b}$。在总面积 $60^2$ 中扣掉这两块即可。`
    }
  }),
  event:scene('两项都参加的同学，数了几遍',range('两项都会的人数',0,17,8),n=>{
    const x=22-n,y=17-n,z=40-x-y-n
    return {
      desc:'班上四十名同学按只会游泳、两项都会、只会骑车、两项都不会分组。',
      plot:<>
        {seq(40).map(k=><circle key={k} cx={42+28*(k%10)} cy={29+28*Math.floor(k/10)} r={8.6} fill={k<x?green:k<22?gold:k<22+y?blue:muted} opacity={k<22+y?1:.42}/>)}
        <Label at={[86,156]} color={green}>只会游泳 {x}</Label><Label at={[242,156]} color={blue}>只会骑车 {y}</Label>
        <Label at={[86,184]} color={gold}>两项都会 {n}</Label><Label at={[242,184]}>都不会 {z}</Label>
      </>,
      caption:r`至少会一项 $22+17-${n}=${39-n}$ 人`,
      note:'游泳和骑车各自人数不变。每多一人重叠，并集里就少一人，补集里多一人。现在恰好只会一项的有 '+(x+y)+' 人。'
    }
  }),
  'event-count':scene('发生三件事时，两两相交数了几次',range('实际发生的件数 N',0,3,3),n=>{
    const pairs=n*(n-1)/2,triple=Number(n===3)
    return {
      board:<Table columns={['统计对象','可能的记录','这次贡献']} rows={[
        ['单事件','A、B、C',n],['两两交集','AB、AC、BC',pairs],['三重交集','ABC',triple]
      ]} active={1}/>,
      caption:r`恰两件的指示量 $${pairs}-3\cdot${triple}=${pairs-3*triple}$`,
      note:r`恰两件发生时，两两交集中只有一项为真。全发生时却命中三项，所以要把三重交集扣三次。取期望就有 $P(N=2)=S_2-3S_3$。`
    }
  }),
  classical:scene('先数等可能的有序结果',modes('要求几个正面',['零个','一个','两个'],1),n=>{
    const data=['反反','反正','正反','正正'],hit=(s:string)=>s.split('正').length-1===n
    return {
      desc:'两枚硬币的四种等可能结果逐一列出，标记满足正面个数的结果。',
      plot:<>{data.map((s,j)=>{
        const x=44+j*82
        return <g key={s}>
          <rect x={x-34} y={23} width={68} height={151} rx={10} fill={hit(s)?green:muted} opacity={hit(s)?.19:.07}/>
          {[...s].map((t,k)=><g key={k}>
            <circle cx={x} cy={58+k*54} r={20} fill={t==='正'?gold:blue} opacity=".28" stroke={t==='正'?gold:blue}/>
            <Label at={[x,63+k*54]}>{t}</Label>
          </g>)}
          <Label at={[x,161]} color={hit(s)?green:muted}>{hit(s)?'计入':'排除'}</Label>
        </g>
      })}</>,
      caption:r`$P(X=${n})=${data.filter(hit).length}/4$`,
      note:'四列对应等可能的有序结果。只看正面个数有三种情形，其中恰好一个正面有两列，所以三种情形不能平分概率。'
    }
  }),
  conditional:scene('知道花色后，分母还剩多少张',modes('已知条件',['全副牌','红桃','红色牌','只剩人头牌'],1),i=>{
    const names=['黑桃','红桃','梅花','方块'],kept=(k:number,j:number)=>[true,k===1,k%2===1,j>=10][i],good=[4,1,2,0][i],n=[52,13,26,12][i]
    return {
      desc:'四种花色各十三张，按已知条件筛去不可能的牌。保留下来的 A 另作标记。',
      plot:<>
        {['A','2','3','4','5','6','7','8','9','10','J','Q','K'].map((t,j)=><text key={t} x={62+21*j} y={28} textAnchor="middle">{t}</text>)}
        {names.map((name,k)=><g key={k}>
          <Label at={[23,58+36*k]}>{name}</Label>
          {seq(13).map(j=><rect key={j} x={54+21*j} y={42+k*36} width={16} height={24} rx={3} fill={j===0?gold:green} opacity={kept(k,j)?j===0?1:.6:.075}/>)}
        </g>)}
      </>,
      legend:<><Key color={gold}>保留的 A</Key><Key>其余可取牌</Key></>,
      caption:r`$P(\text{抽到 A}\mid B)=${good}/${n}$`,
      note:r`没有大小王的 52 张牌，条件 B 把可能结果限制为 ${n} 张。其中 A 有 ${good} 张。`+(i===3?'这里人头牌只指 J、Q、K。':'概率之比没有改变，是因为各花色里 A 的比例相同。')
    }
  }),
  bayes:scene('已知是次品，来自哪条生产线',range('一线供货比例',0,100,80,1,v=>v+'%'),p=>{
    const a=p,b=(100-p)*4,h=a+b
    return {
      board:<Table columns={['来源','供货量','次品率','次品期望数']} rows={[
        ['一线',100*p,'1%',a],['二线',100*(100-p),'4%',b],['合计',10000,pct(h/10000,2),h]
      ]} em={3}/>,
      caption:'次品来自二线的概率约为 '+pct(b/h,3),
      note:r`先按一万件算出两条生产线的次品量。接到“它是次品”这条消息后，在 ${h} 份次品权重中看二线占多少。`+(a===b?'一线的供货量正好抵消了二线的高次品率。':'试把一线的供货比例设为 80%。')
    }
  }),
  'independent-event':scene('互斥和独立，掷一颗骰子就能分清',modes('已知事件 B',['点数为 1','不超过 4','至少 3','点数为偶数']),i=>{
    const values=seq(6,1).filter(n=>[n===1,n<=4,n>=3,n%2===0][i]),hits=values.filter(n=>n%2===0).length
    const ind=hits*2===values.length
    return {
      desc:'公平六面骰的六个结果，只保留满足条件的点数，高亮其中的偶数。',
      plot:<>
        {seq(6,1).map(n=>{
          const x=82+86*((n-1)%3),y=n<4?55:144
          const active=values.includes(n),layout=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n]
          return <g key={n} opacity={active?1:.17}>
            <rect x={x-35} y={y-35} width={70} height={70} rx={10} fill={n%2?blue:green} fillOpacity=".14" stroke={n%2?blue:green} strokeWidth={1.7}/>
            {layout.map(k=><circle key={k} cx={x+(k%3-1)*18} cy={y+(Math.floor(k/3)-1)*18} fill={n%2?blue:green} r={5.4}/>)}
          </g>
        })}
      </>,
      legend:<><Key>偶数</Key><Key color={blue}>奇数</Key></>,
      caption:r`$P(A\mid B)=${hits}/${values.length}$，${ind?'独立':'不独立'}`,
      note:'A 是掷到偶数，原概率为 1/2。'+(ind?'缩小样本空间后，偶数所占的比例仍是 1/2。':i===0?'只可能掷到 1，两个事件互斥，知道条件后 A 已不可能发生。':'已知条件让偶数成为必然，它显然改变了原概率。')
    }
  }),
} satisfies Collection
