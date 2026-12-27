import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import katex from 'katex'
import {arc} from '../../src/labs/common'
import {project} from '../../src/labs/space/scene'
import * as areas from '../../src/ui/demos/Areas'
import * as polar from '../../src/ui/demos/Polar'
import {arcSplit,capAt,logSlice,mixedAt,raceAt,raceLegs,ringSlice,shiftedAt,splitAreas} from '../../src/ui/demos/quantities'
import {onPlane,planeNormals,spanResidual,cylinderPoint,ellipsePoint,firstSolids,obliqueCone,revolving,stationaryValue,washerArea} from '../../src/ui/demos/solids'
import {sketches} from '../../src/ui/demos/sketches'
import {SketchPlot} from '../../src/ui/demos/Sketch'
import {hasDrawing,solvedKeys} from '../../src/ui/demos/SolvedDiagram'

const pi=Math.PI
function integral(f:(x:number)=>number,a=0,b=1,n=16000){
  const h=(b-a)/n
  let s=0
  for(let i=0;i<n;i++)s+=f(a+(i+.5)*h)
  return h*s
}
function formula(s:string){
  const parts=s.split('$')
  expect(parts.length%2).toBe(1)
  for(let j=1;j<parts.length;j+=2)katex.renderToString(parts[j],{throwOnError:true,trust:false,strict:'ignore'})
}

describe('逐题图解与分段面积',()=>{
  it('每幅图有相符的讲解题号，键名不决定用户权限',()=>{
    const known=new Set(['1','2','3'].flatMap(t=>Object.keys(JSON.parse(readFileSync('.generated/coaching-'+t+'.json','utf8')))))
    for(const key of solvedKeys)expect(known.has(key),key).toBe(true)
    expect(hasDrawing('constructor')).toBe(false)
    for(const id of Object.keys(firstSolids))expect(hasDrawing(id),id).toBe(true)
    for(const id of Object.keys(sketches))expect(hasDrawing(id),id).toBe(true)
  })
  it('速度始终为正，曲线有符号面积和相遇时刻与数据一致',()=>{
    for(const l of raceLegs){
      const delta=integral(t=>raceAt(t).v1-raceAt(t).v2,l.a,l.b)
      expect(delta).toBeCloseTo(l.delta,6)
      expect(raceAt(l.a).gap).toBeCloseTo(l.start,9)
    }
    for(const t of arc(0,30,300)){
      const {v1,v2,gap}=raceAt(t)
      expect(Math.min(v1,v2)).toBeGreaterThan(0)
      if(t!==25)expect(gap).toBeGreaterThan(0)
    }
    expect(raceAt(30).gap).toBeCloseTo(3,10)
  })
  it('单调曲线阴影面积由原定义数值积分反算',()=>{
    for(const sine of [false,true]){
      for(const u of [0,.1,.45,.5,.91,1]){
        const {f,h,b,left,right,total,t}=splitAreas(sine,u)
        expect(left).toBeCloseTo(integral(x=>h-f(x),0,t),8)
        expect(right).toBeCloseTo(integral(x=>f(x)-h,t,b),8)
        expect(total+1e-9).toBeGreaterThan(splitAreas(sine,.5).total)
      }
      expect(splitAreas(sine,1).total<splitAreas(sine,0).total).toBe(sine)
    }
    for(const k of [0,.3,1]){
      const {f,below,above,chord}=arcSplit(k)
      expect(integral(f)).toBeCloseTo(below,8)
      expect(integral(x=>x*(2+2*k-4*k*x))).toBeCloseTo(above,8)
      expect(integral(x=>f(x)-(1+2*x))).toBeCloseTo(chord,8)
    }
    const dx=Math.E**2-1
    expect(integral(t=>logSlice(t).ring)*dx).toBeCloseTo(2*pi*dx/3,6)
    expect(integral(t=>logSlice(t).outer-logSlice(t).inner)*dx).toBeCloseTo(2,6)
    for(const t of arc(0,1,80)){
      const {outer,inner,tangent}=logSlice(t)
      expect(tangent+1e-12>=outer&&outer+1e-12>=inner).toBe(true)
    }
  })
  it('混合边界、替换分界和扇环偏导数',()=>{
    expect(integral(x=>mixedAt(false,x).limit**2/2,0,pi)).toBeCloseTo(.5+pi/4,7)
    expect(integral(x=>mixedAt(true,x).density,0,pi)).toBeCloseTo(2*pi-2,6)
    expect(integral(x=>shiftedAt(x).r**2/2,-pi/2,pi/2)).toBeCloseTo(pi,8)
    const part=integral(x=>{
      const {r,part:a}=shiftedAt(x)
      const F=(y:number)=>y**3/3-y**2/2
      return F(r)-2*F(a)
    },-pi/2,pi/2)
    expect(part).toBeCloseTo(3*Math.sqrt(3)-(pi+32)/9,7)
    for(const u of [1.1,1.8,3])for(const v of [.1,.4,pi/2]){
      for(const h of [.4,.15,.02]){
        const r=ringSlice(u,v,h)
        expect(r.area).toBeCloseTo(integral(t=>v*t,u,u+h),9)
        expect(r.increase).toBeCloseTo(integral(t=>v*t**2,u,u+h),9)
        expect(r.rate).toBeCloseTo(v*u**2,10)
      }
    }
  })
  it('逐处核对导数与标注的性质，断点单独处理',()=>{
    for(const [id,g] of Object.entries(sketches)){
      for(const m of g.marks){
        if(m.type==='stationary')expect(g.slope(m.x),id).toBeCloseTo(0,9)
        if(m.type==='bend'){
          expect(g.change(m.x),id).toBeCloseTo(0,9)
          expect(g.change(m.x-.001)*g.change(m.x+.001),id).toBeLessThan(0)
        }
        if(m.type==='intercept'&&m.x!==.5)expect(g.f(m.x),id).toBeCloseTo(0,9)
      }
      for(const x of arc(g.range[0],g.range[1],20)){
        if(g.pole!==undefined&&Math.abs(x-g.pole)<.55)continue
        expect((g.f(x+.00001)-g.f(x-.00001))/.00002,id).toBeCloseTo(g.slope(x),4)
        expect((g.slope(x+.00001)-g.slope(x-.00001))/.00002,id).toBeCloseTo(g.change(x),4)
      }
    }
  })
  it('默认图解渲染没有缺失坐标、公式错误或无效数值',()=>{
    for(const [key,view] of Object.entries({...polar,...areas,SketchPlot})){
      const html=renderToStaticMarkup(createElement(view,{id:'p2-1994-17'}))
      expect(html,key).toContain('demo-drawing')
      expect(html,key).not.toMatch(/NaN|Infinity|undefined|katex-error/)
    }
  })
})

describe('可旋转的真题曲面',()=>{
  it('端点和中间场景的坐标、投影和公式均可用',()=>{
    for(const study of new Set(Object.values(firstSolids))){
      const base=study.build(...study.initial)
      for(const m of (study.labels??['']).keys()){
        for(const t of new Set([base.min??0,study.initial[0],base.max])){
          const {s,math,text}=study.build(t,m)
          formula(math);formula(text)
          const all=[...s.wires.flatMap(w=>w.path),...s.surfaces.flatMap(g=>g.grid.flat()),...s.pins.map(p=>p.point),...s.extent]
          const point=project(s,study.angle,330,235)
          expect(all.length,study.title).toBeGreaterThan(0)
          expect(all.every(p=>point(p).every(Number.isFinite)),study.title).toBeTruthy()
        }
      }
    }
  })
  it('倾斜截圆、空间圆锥、变半径球冠和驻点',()=>{
    for(const theta of arc(-pi,pi,36)){
      const [x,y,z]=ellipsePoint(theta)
      expect((x-1)**2+y*y+z*z).toBeCloseTo(1,10)
      expect(2*x-z).toBeCloseTo(1,10)
      expect(5*(x-.6)**2+y*y).toBeCloseTo(4/5,10)
      const [a,b,c]=obliqueCone(1,theta)
      expect(a+b+c).toBeCloseTo(1,10)
      expect(a*a+b*b+c*c).toBeCloseTo(1,10)
    }
    expect(capAt(4/3).area).toBeCloseTo(32*pi/27,10)
    for(const r of arc(0,2,100)){
      const {edge,area}=capAt(r)
      expect(edge*edge+(1-r*r/2)**2).toBeCloseTo(1,10)
      expect(area).toBeLessThanOrEqual(capAt(4/3).area)
    }
    for(const t of arc(0,2*pi,30)){
      const dx=Math.cos(t),dy=Math.sin(t)
      expect(stationaryValue(false,-2+dx,dy)).toBeLessThan(8/Math.E**2)
      expect(stationaryValue(true,.55*dx,-1+.55*dy)).toBeLessThan(Math.E)
    }
    expect(stationaryValue(false,0,.15)*stationaryValue(false,.15,0)).toBeLessThan(0)
  })
  it('平面上各点满足相应方程，转轴前后的点代入题设二次型恒为负一',()=>{
    for(const k of [0,1])for(const x of arc(-12,12,10))for(const y of arc(-6.5,6.5,10)){
      const [a,b,c]=onPlane(k,x,y)
      const [u,v,w]=planeNormals[k]
      expect(a*u+b*v+c*w).toBeCloseTo(0,10)
    }
    expect([0,1,2,3].map(m=>spanResidual(m,1))).toEqual([[0,16],[-8,0],[0,-8],[0,0]])
    for(const t of arc(-1,1,8))for(const a of arc(0,2*pi,40)){
      const [x,y,z]=cylinderPoint(t,a),[u,v,w]=cylinderPoint(t,a,1/Math.sqrt(6),true)
      expect(-4*(x*x+y*y+z*z)+4*(x*y+x*z+y*z)).toBeCloseTo(-1,10)
      expect(-6*(u*u+v*v)).toBeCloseTo(-1,10)
      expect((x+y+z)/Math.sqrt(3)).toBeCloseTo(w,10)
    }
    const total=integral(x=>((1+x-x*x)**3-(1+x-Math.sqrt(x))**3)/3)
    expect(total).toBeCloseTo(71/210,6)
  })
  it('轮廓积分核对原题体积和形心',()=>{
    const expected:Record<string,number>={
      'p2-1993-17':pi*(pi/2-2/3),'p2-1994-20':448*pi/15,'p2-2016-20':18*pi/35,'p3-1988-17':pi/30,
      'p1-2013-19':10*pi/3,'p1-2027-19':pi,'p1-1987-15':2*pi,'p1-2018-17':2*pi/9,'p2-1987-09':pi*(3*pi/2+4)
    }
    for(const [id,target] of Object.entries(expected)){
      const m=revolving[id],[a,b]=m.edges
      const v=(b-a)*integral(t=>washerArea(m,t).area,0,1,32000)
      expect(v,id).toBeCloseTo(target,5)
      if(m.center)expect((b-a)*integral(t=>washerArea(m,t).area*washerArea(m,t).z)/v,id).toBeCloseTo(m.center,6)
    }
  })
})
