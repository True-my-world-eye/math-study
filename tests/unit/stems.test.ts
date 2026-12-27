import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {applyStemLine} from '../../scripts/stems'
import {qText} from '../../src/core/library'
import {figureOptions,type ByTrack,type Coaching,type StemCrop} from '../../src/core/teaching'
import {tracks,type Question,type Track} from '../../src/core/model'

const sig1='b'.repeat(24),sig2='a'.repeat(24)
const key='1.01:'+sig1+' 2.02:'+sig2
const label='取值范围§请选择满足条件的区间。#甲#乙#丙#丁'
const validate=()=>{}
function blank(){
  const guide={cue:'提示',title:'题解标题',steps:[],setup:'',verify:'核对'} as Coaching
  const attach=(version:string)=>({version,guide,kind:'choice',topic:'limit',points:5,answer:'B'})
  return {1:{'p1-2026-01':attach(sig1)},2:{'p2-2026-02':attach(sig2)},3:{}} as Record<Track,ByTrack>
}
describe('重排题面与资料原图',()=>{
  it('同解的两卷允许各自重排，排版不改变原始判题对象',()=>{
    const refs=blank(),a=refs[1]['p1-2026-01'],b=refs[2]['p2-2026-02']
    expect(a.guide).toBe(b.guide)
    applyStemLine(key+'\t'+label,'2026',refs,validate)
    expect(a.guide.stem?.paragraphs).toHaveLength(2)
    expect(a.guide.stem?.options).toEqual(['甲','乙','丙','丁'])
    expect(a.guide).not.toBe(b.guide)
    expect(a.guide.stem).not.toBe(b.guide.stem)
    expect(a.answer).toBe('B')
    const q={id:'p1-2026-01',topic:'limit',chapter:'c01',prompt:'',teaching:a.guide} as Question
    expect(qText(q)).toContain('取值范围')
    expect(qText(q)).not.toMatch(/题解标题|提示|核对/)
  })
  it('拒绝缺失、重复、串版或提前泄露的选项',()=>{
    for(const line of ['1.01:'+sig2+'\t'+label,key+'\t甲#乙',key+'\t甲#乙#丙#丁#乙',
      key+'\t故选B。#甲#乙#丙#丁',key+'\t#甲#乙#丙#丁']){
      expect(()=>applyStemLine(line,'2026',blank(),validate)).toThrow()
    }
    const refs=blank()
    refs[2]['p2-2026-02'].answer='C'
    expect(()=>applyStemLine(key+'\t'+label,'2026',refs,validate)).toThrow()
  })
  it('图像选择题保留题干图，末四张按原顺序对应选项',()=>{
    const options=['图 A','图 B','图 C','图 D'],paragraphs=['题目']
    const crops:StemCrop[]=[0,1,2,3,4].map(i=>[i,0,0,1200,240])
    expect(figureOptions({options,paragraphs,crops})).toEqual(crops.slice(1))
    expect(figureOptions({options,paragraphs,crops:crops.slice(2)})).toBeUndefined()
    expect(figureOptions({options:[...options].reverse(),paragraphs,crops})).toBeUndefined()
  })
  it('图示和分问分开，缺少私有重排库时仍能独立构建',()=>{
    const refs=blank()
    applyStemLine(key+'\t问题§第二问§图#甲#乙#丙#丁','2026',refs,validate)
    const stem=refs[1]['p1-2026-01'].guide.stem!
    expect(stem.paragraphs).toEqual(['问题','第二问'])
    expect(stem.illustration).toBe(true)
    let all=0,present=0
    for(const n of tracks){
      const data=JSON.parse(readFileSync('.generated/coaching-'+n+'.json','utf8')) as ByTrack
      for(const [id,row] of Object.entries(data)){
        all++
        const text=row.guide.stem
        if(!text)continue
        present++
        expect(text.paragraphs.length,id).toBeGreaterThan(0)
        expect(text.options?.length??0,id).toBe(row.kind==='choice'?4:0)
        expect(Object.keys(text).every(k=>['paragraphs','options','illustration','crops'].includes(k)),id).toBe(true)
      }
    }
    expect([0,all]).toContain(present)
  })
})
