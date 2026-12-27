import {describe,expect,it} from 'vitest'
import {readFileSync} from 'node:fs'
import {audit,reproduce} from '../../scripts/replays'
import {independent} from '../../src/core/library'
import type {Replay} from '../../src/core/model'
import {compileFunction,numberValue} from '../../src/core/numeric'
import {workDefs} from '../../src/labs/FunctionLab'
import {eliminate} from '../../src/labs/matrix'

const active:Record<string,Replay>=JSON.parse(readFileSync('.generated/annual-params.json','utf8'))
for(const q of independent.questions)if(q.replay)active[q.id]=q.replay
for(const t of independent.topics)if(t.walk?.replay)active['walk:'+t.id]=t.walk.replay
const value=(k:string,i=0)=>+reproduce(active[k])[i]
const cases=(lab:string)=>Object.entries(active).filter(([,v])=>v.lab===lab)
const close=(x:number,y:number,k:string,p=1e-7)=>expect(Math.abs(x-y),k).toBeLessThan(p*Math.max(1,Math.abs(y)))

describe('从题目与讲义带入实验',()=>{
  it('所有入口均在对应卷种，输入范围、维数及引擎输出有效',()=>{
    const stats=audit()
    expect(stats.original).toBeGreaterThanOrEqual(494)
    expect(stats.walk).toBeGreaterThanOrEqual(213)
    expect(stats.annual).toBeGreaterThanOrEqual(227)
    expect(stats.tools).toBeGreaterThanOrEqual(65)
  })
  it('填空答案与算式、积分结果逐题核对，单独处理初值、归一化及根的个数',()=>{
    const list=independent.questions.filter(q=>q.kind==='fill'&&q.replay&&['bisection','integral','scalar'].includes(q.replay.lab))
    expect(list.length).toBeGreaterThanOrEqual(76)
    for(const q of list){
      let x=value(q.id)
      if(q.id==='primitive-f')x+=4
      if(['density-f','marginal-density-f','uniform-region-f'].includes(q.id))x=1/x
      if(q.id==='ivt-f'){
        close(x**3+x,1,q.id)
        x=1
      }
      close(x,numberValue(q.answer!)!,q.id)
    }
  })
  it('二百余个有限积分独立以复合中点公式复算，包括反向、换元和绝对值',()=>{
    const list=cases('integral')
    expect(list.length).toBeGreaterThanOrEqual(230)
    for(const [k,{args:[s,a,b]}] of list){
      const f=compileFunction(s)!,l=numberValue(a)!,h=(numberValue(b)!-l)/8192
      let sum=0
      for(let j=0;j<8192;j++)sum+=f(l+(j+.5)*h)
      close(value(k),sum*h,k,1e-5)
    }
  })
  it('根据不同题意核对例题和历年题的封闭形式',()=>{
    const {PI:p,sqrt,exp,log,cos,sin,atan}=Math
    const ref:Record<string,number>={
      'walk:arc':8,'walk:section':16/3,'walk:double':1/6,'walk:volume':10*p/3,'walk:order':sin(1)/3,'walk:symmetry':1/3,
      'walk:cyclic-parts':(exp(2*p)+1)/5,'walk:trig-integral':p/(3*sqrt(3)),'walk:radical':5-6*log(2),
      'walk:cylindrical':16*p*(1-1/sqrt(2))/3,'walk:triple':64*p/3,'walk:flux':-p,
      'walk:potential':Math.E+3+sin(2),'walk:line-one':sqrt(5)*(2*p+2*p**2),'walk:riemann':log(2),
      'walk:pressure':1/6,'walk:centroid':1/4,'walk:joint-moments':1/4,'walk:expectation':4*(.75**6),
      'p2-2027-11':1-log(2),'p2-2027-12':.25,'p2-2027-17':3/8,'p2-2027-18':5/96,
      'p2-2026-15':3*log(2)-1,'p2-2026-17':4*sin(sqrt(2))-2*sqrt(2),'p2-2026-20':p*(p/6-sqrt(3)/8),
      'p2-2025-17':.3*log(2)+p/10,'p2-2025-13':-.25,'p2-2025-20':12*p-112/3,
      'p2-2024-15':2.5,'p2-2024-17':8*log(3)/3,'p2-2024-19':p*(log(2)/16+3/64),
      'p2-2023-12':sqrt(3)+4*p/3,'p2-2023-19':p*(1-p/4),'p2-2023-20':log(2)*p/(8*sqrt(3)),
      'p2-2022-02':2/3,'p2-2022-13':8*p/(3*sqrt(3)),'p2-2022-15':p/12,
      'p2-2021-11':1/log(3),'p2-2021-14':p/2*cos(2/p),'p2-2021-21':1/48,
      'p2-2020-03':p**2/4,'p2-2020-10':2*(2*sqrt(2)-1)/9,'p2-2020-19':.75*(sqrt(2)+log(1+sqrt(2))),
      'p2-2019-12':log(3)/2,'p2-2019-13':(cos(1)-1)/4,'p2-2018-06':7/3,'p2-2018-11':log(2)/2,
      'p1-2027-03':p,'p1-2027-11':1,'p1-2026-16':4,'p1-2025-14':4/3-2*sin(1),'p1-2023-16':1/3,
      'p3-2026-11':0,'p3-2024-08':0,'p3-2024-12':log(3)/2-atan(1)/2,'p3-2024-19':log(2)/16+3/64
    }
    const bad=[]
    for(const [key,x] of Object.entries(ref)){const y=value(key);if(!(Math.abs(y-x)<1e-7*Math.max(1,Math.abs(x))))bad.push({key,x,y})}
    expect(bad).toEqual([])
  })
  it('多条极限路径、切线斜率与二阶导数',()=>{
    const cases:Record<string,number>={'walk:trig-limit':1.5,'walk:power-limit':Math.exp(-.5),'walk:rationalize':-2,'p2-2026-12':.5,'p2-2027-02':-1,'p2-2019-09':4*Math.E**2,'p3-2026-12':1,'p3-2027-11':-12,'p1-2024-11':6}
    for(const [k,x] of Object.entries(cases)){
      const y=workDefs.limit.solve(...active[k].args).table!.rows.at(-2)![2]
      close(+y,x,k,1e-5)
    }
    close(value('walk:tangent',1),1/Math.E,'过原点的切线')
    close(value('p2-2026-21'),.5,'初值')
    close(value('p2-2026-21',1),-9,'初值导数')
    close(value('p3-2027-14',1),0,'极大点',1e-6)
  })
  it('矩阵题保留有理数精度与自由变量数，不能把最后一个系数当作常数',()=>{
    const matrix=(k:string)=>reproduce(active[k])[0] as ReturnType<typeof eliminate>
    expect(matrix('p2-2026-22').rank).toBe(2)
    expect(matrix('p2-2026-09').consistent).toBe(true)
    expect(matrix('p3-2025-21').kernel).toHaveLength(3)
    expect(matrix('p3-2027-07').particular?.map(v=>v.text())).toEqual(['-1','-1','-1'])
    expect(matrix('walk:span').particular?.map(v=>v.text())).toEqual(['2','1'])
  })
})
