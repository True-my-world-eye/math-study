import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it,describe} from 'vitest'
import {arc} from '../../src/labs/common'
import {Damped,Weighted} from '../../src/ui/demos/Waves'
import {Accumulation,Inflect,signCharts,SignWalk} from '../../src/ui/demos/Signs'
import {Horizontal,Lens} from '../../src/ui/demos/Angles'
import {hasDrawing} from '../../src/ui/demos/SolvedDiagram'
import {damped,accumulated,crossbar,decay,firstLobe,lensRay,semis,stepped,planeIntersections,type LensWeight} from '../../src/ui/demos/compareValues'

const pi=Math.PI
function area(f:(t:number)=>number,a:number,b:number,n=20000){
  let s=0
  for(let j=0;j<n;j++)s+=f(a+(j+.5)*(b-a)/n)
  return s*(b-a)/n
}

describe('对照真题图解',()=>{
  it('先沿极径对原函数采样，再由角密度复算两个半区与整块积分',()=>{
    const functions:Record<LensWeight,(x:number,y:number)=>number>={
      linear:x=>x,square:(x,y)=>(x-y)**2,unit:()=>1,angular:(x,y)=>(x*y/(x*x+y*y))**3
    }
    for(const R of [1,2])for(const mode of Object.keys(functions) as LensWeight[]){
      const {first,second,full}=lensRay(R,pi/4,mode)
      for(const a of arc(.01,pi/2-.01,25)){
        const {strip,limit,onX,onY}=lensRay(R,a,mode)
        expect((onX*Math.cos(a)-R)**2+(onX*Math.sin(a))**2).toBeCloseTo(R*R,10)
        expect((onY*Math.sin(a)-R)**2+(onY*Math.cos(a))**2).toBeCloseTo(R*R,10)
        const actual=area(t=>t*functions[mode](t*Math.cos(a),t*Math.sin(a)),0,limit,3000)
        expect(actual).toBeCloseTo(strip,5)
      }
      const integrate=(a:number,b:number)=>area(t=>lensRay(R,t,mode).strip,a,b)
      expect(integrate(0,pi/4)).toBeCloseTo(first,7)
      expect(integrate(pi/4,pi/2)).toBeCloseTo(second,7)
      expect(full).toBeCloseTo(first+second,12)
      expect(first>second).toBe(mode==='linear')
    }
  })
  it('换序只改变切片，横条总长的积分必须给回竖切面积',()=>{
    expect(crossbar('parabola',3)).toEqual([[-2,-1],[1,2]])
    for(const mode of ['parabola','sine','other-sine'] as const){
      const h=mode==='parabola'?4:1
      const sum=area(y=>crossbar(mode,y).reduce((s,[a,b])=>s+b-a,0),mode==='sine'?.5:0,h)
      const expected=mode==='parabola'?area(x=>x**2,-2,2):mode==='sine'?area(x=>1-Math.sin(x),pi/6,pi/2):area(x=>1-Math.sin(x),pi/2,pi)
      expect(sum).toBeCloseTo(expected,5)
    }
  })
  it('有向积分与绝对面积按不同公比逐段核验，尾项保留符号',()=>{
    expect(damped(1,true).partial).toBeCloseTo(firstLobe,12)
    for(const sign of [false,true])for(let n=1;n<6;n++){
      const get=(x:number)=>Math.exp(-x)*(sign?Math.sin(x):Math.abs(Math.sin(x)))
      const {full,partial,rest,last}=damped(n,sign)
      expect(partial).toBeCloseTo(area(get,0,n*pi,60000),7)
      expect(full).toBeCloseTo(sign?.5:firstLobe/(1-decay),12)
      expect((full-partial)/full).toBeCloseTo((sign?-decay:decay)**n,12)
      expect(last).toBeCloseTo(area(get,(n-1)*pi,n*pi),8)
      expect(partial+rest).toBeCloseTo(full,12)
    }
  })
  it('累计函数在跳跃点连续，开段上的数值导数还原示例图',()=>{
    const h=1e-6
    expect(accumulated(true,2)).toBeCloseTo(pi/2,12)
    expect(accumulated(true,-3)).toBeCloseTo(3*pi/8,12)
    for(const round of [false,true]){
      const F=(x:number)=>accumulated(round,x)
      const f=round?semis:stepped
      for(const x of arc(round?-2.99:-.99,2.99,270)){
        expect(Number.isFinite(F(x))).toBe(true)
        if(Math.abs(x-Math.round(x))<.01)continue
        expect((F(x+h)-F(x-h))/(2*h)).toBeCloseTo(f(x),5)
      }
      for(const t of [0,1,2])expect(F(t+h)).toBeCloseTo(F(t-h),5)
      expect(F(0)).toBeCloseTo(0,10)
    }
  })
  it('三个平面的交线始终竖直，平移到零时三条线才重合',()=>{
    for(const c of [-1,-.5,0,.45,1]){
      const xy=planeIntersections(c)
      expect(xy.length).toBe(c===0?1:3)
      for(const [x,y] of xy){
        const planes=[x,y,x+y-c].filter(v=>v===0)
        expect(planes.length).toBe(c===0?3:2)
      }
    }
  })
  it('逐区间检查极值与拐点，图解在服务端初次渲染无无效标记',()=>{
    const changes=(a:number[])=>a.slice(1).filter((v,j)=>a[j]!==v).length
    expect(changes(signCharts['2016'].sign)).toBe(2)
    expect(changes(signCharts['2016'].slope!)).toBe(3)
    expect(changes(signCharts['2015'].sign)).toBe(2)
    expect(changes(signCharts['2003'].sign)).toBe(4)
    for(const row of Object.values(signCharts)){
      expect(row.segments.length).toBe(row.sign.length)
      expect(row.points.length).toBe(row.sign.length+1)
      expect(row.clues.length).toBe(row.sign.length-1)
    }
    for(const [plot,ids] of [
      [Lens,['p2-2025-20','p3-2015-03','p2-2027-18']],
      [Horizontal,['p2-2024-06','p2-2025-05','p3-2007-04']],
      [Damped,['p1-2019-17','p2-2019-19','p3-2019-18']],
      [Weighted,['p1-2012-04','p2-2012-04']],
      [Accumulation,['p3-2007-03','p1-2009-03']],
      [SignWalk,['p1-2001-06','p2-2003-10','p2-2016-04','p1-2015-01']],
      [Inflect,['p2-2019-02','p3-2019-10']]
    ] as const){
      for(const id of ids){
        expect(hasDrawing(id),id).toBe(true)
        const html=renderToStaticMarkup(createElement<{id:string}>(plot,{id}))
        expect(html).toContain('demo-drawing')
        expect(html).not.toMatch(/NaN|Infinity|katex-error|undefined/)
      }
    }
  })
})
