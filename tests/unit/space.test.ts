import {describe,expect,test} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import katex from 'katex'
import {spaces} from '../../src/labs/Space'
import {labs} from '../../src/labs/catalog'
import {volumeByParts,washerAt} from '../../src/labs/space/rotation'
import {project,type Camera} from '../../src/labs/space/scene'
import {prismSection} from '../../src/labs/space/prism'
import {tangentData} from '../../src/labs/space/tangent'
import {classify} from '../../src/labs/space/quadric'
import {ranks,planeVertices} from '../../src/labs/space/planes'
import {eliminate,asMatrix,rational} from '../../src/labs/matrix'

const math=(s:string)=>katex.renderToString(s,{throwOnError:true,strict:'ignore',trust:false})
const check=(s:string)=>{
  for(const line of s.split('\n')){
    if(line.startsWith('$$'))math(line.slice(2,-2))
    else {
      const p=line.split('$')
      expect(p.length%2).toBe(1)
      for(let i=1;i<p.length;i+=2)math(p[i])
    }
  }
}
function integrate(f:(t:number)=>number,n=300){
  let sum=0
  for(let i=0;i<n;i++)sum+=(f(i/n)+4*f((i+.5)/n)+f((i+1)/n))/6
  return sum/n
}
describe('空间实验',()=>{
  test('模型和目录对应',()=>expect(Object.keys(spaces).sort()).toEqual(labs.filter(v=>v.type==='space').map(v=>v.id).sort()))
  for(const [id,study] of Object.entries(spaces))test(id+' 在不同视角、模式和边界取值下的投影与列式',()=>{
    const cases=[study.fields.map(f=>f[5]),...study.examples.map(row=>row[1]),...study.fields.reduce<number[][]>((rows,f)=>rows.flatMap(row=>[f[2],f[3]].map(v=>[...row,v])),[[]])]
    for(const [mode] of study.modes)for(const xs of cases){
      expect(xs.length).toBe(study.fields.length)
      xs.forEach((x,i)=>{
        const [,,lo,hi,step]=study.fields[i]
        expect(x).toBeGreaterThanOrEqual(lo)
        expect(x).toBeLessThanOrEqual(hi)
        expect((x-lo)/step).toBeCloseTo(Math.round((x-lo)/step),7)
      })
      const v=study.evaluate(xs,mode)
      const scene=v.scene
      for(const a of [study.angle,[0,0],[90,89],[-162,-81]] as Camera[]){
        const coords=project(scene,a,700,400)
        const points=[...scene.wires.flatMap(w=>w.path),...scene.pins.map(m=>m.point),...scene.surfaces.flatMap(s=>s.grid.flat())]
        expect(points.length).toBeGreaterThan(8)
        expect(points.every(p=>coords(p).every(Number.isFinite))).toBe(true)
      }
      expect(renderToStaticMarkup(v.trace)).not.toMatch(/NaN|undefined|Infinity/)
      for(const tex of [v.formula,v.line,...v.steps?.map(o=>o.math)??[]])math(tex)
      if(v.steps)expect(v.steps.filter(a=>a.active)).toHaveLength(1)
      check(v.reading);check(v.note??'');check(v.why)
      expect(JSON.stringify(v.values)).not.toMatch(/NaN|Infinity|null/)
    }
  })
  test('每个可选转轴下，精确分段结果与独立截面求积相等',()=>{
    for(let k=0;k<=60;k++){
      const a=k/60
      const reference=integrate(x=>{
        if(x<a)return a*a-(a-x)**2
        return Math.max((x-a)**2,a*a)
      })
      const parts=volumeByParts(a)
      expect(parts.reduce((u,v)=>u+v,0)).toBeCloseTo(reference,12)
      const model=spaces.solid.evaluate([k,k],'cut')
      expect(Number(model.values[3][1])).toBeCloseTo(reference*Math.PI,4)
      for(let j=0;j<=60;j++){
        const x=j/60,w=washerAt(x,a)
        expect(w.factor).toBeGreaterThanOrEqual(0)
        expect(w.outer).toBeGreaterThanOrEqual(w.hole)
        expect(w.hole===0).toBe(x>=a)
      }
    }
    const parts=volumeByParts(1/3)
    expect(parts.map(n=>Math.round(81*n))).toEqual([2,3,7])
    expect(spaces.solid.evaluate([35,20],'cut').line).toContain('\\frac{4}{27}')
  })
  test('交换积分次序后总体积及密度积分均保持不变',()=>{
    for(const vertical of [true,false]){
      const area=(t:number,density:boolean)=>prismSection(t,vertical,density).area
      expect(integrate(t=>area(t,false))).toBeCloseTo(.5,12)
      expect(integrate(t=>area(t,true))).toBeCloseTo(1,12)
      for(let i=1;i<100;i++)for(let j=0;j<=100;j++){
        const t=i/100,k=j/100
        const p=prismSection(t,vertical,true,k)
        const expected=vertical?Math.min(1,k/t):Math.max(0,(k*k-t*t)/(1-t*t))
        if(p.conditional===undefined||Math.abs(expected-p.conditional)>1e-12)throw Error('错误的切片 '+i+' '+j)
      }
    }
    expect(prismSection(0,true,true).conditional).toBeUndefined()
    expect(prismSection(1,false,true).conditional).toBeUndefined()
  })
  test('三个平面位置与有理数消元一致，裁剪后顶点仍在第三个平面',()=>{
    for(let i=-8;i<=8;i++)for(let j=-4;j<=4;j++){
      const t=i/4,b=j/4
      const A=asMatrix([['1','-1','0'],['0','1','-1'],['1',String(t),'-1']])
      const result=eliminate(A,['0','0',String(b)].map(rational))
      const m=ranks(t,b)
      expect(m.rank).toBe(result.rank)
      expect(m.aug).toBe(result.augmentedRank)
      if(m.at!==undefined)expect(result.particular!.every(x=>Math.abs(Number(x.p)/Number(x.q)-m.at!)<1e-10)).toBe(true)
      for(const [x,y,z] of planeVertices(t,b,1.5)){
        expect(x+t*y-z).toBeCloseTo(b,12)
        expect(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))).toBeLessThanOrEqual(1.5000001)
      }
    }
  })
  test('切平面误差为二次型，截平面恰好相切时只出现单点',()=>{
    for(const x of [-1,.1,.9])for(const y of [-.8,.2,1])for(const b of [-1,0,.5,1]){
      const m=tangentData(x,y,b)
      const z=(p:number,q:number)=>(p*p+b*q*q)/2
      expect(m.plane(x,y)).toBe(m.z)
      expect(z(x+.1,y-.03)-m.plane(x+.1,y-.03)).toBeCloseTo((.01+b*.0009)/2,12)
    }
    expect(classify(-.25,.5).locus).toBe('单点')
    expect(classify(-1,-.5).radius).toBeUndefined()
    expect(classify(-1,-1.5).radius).toBeCloseTo(Math.sqrt(1.25),12)
  })
})
