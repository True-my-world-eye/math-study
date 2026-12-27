import { readFileSync,existsSync } from 'node:fs'
import { describe,expect,test } from 'vitest'
import { dataFor,independent,indexById } from '../../src/core/library'
import { tracks,type Question } from '../../src/core/model'
import { asEntry,makeRun,reduceRun,type Run } from '../../src/core/run'
import { checkBackup,paperCode,parseCode,verifyPaper } from '../../src/core/exchange'
import { freshProfile,keyOf,type Note,type Resource } from '../../src/core/history'

const qs=independent.questions.filter(q=>q.scope==='123').slice(0,3)
const entries=qs.map(asEntry), byId=indexById(qs)
const run=()=>makeRun(2,'custom','私人卷名',entries,47)
const valid=()=>({format:'kaoyan-math-1',exported:Date.now(),runs:[run()],notes:[] as Note[],profiles:[freshProfile(2)]})
const backupWith=(r:Run)=>checkBackup({...valid(),runs:[r]})
describe('空白同卷校验',()=>{
  test('独立计时，不含用户信息；模式、题序、分值、题面、选项分别检查',()=>{
    const r=run(), code=paperCode(r), parsed=parseCode(code)
    expect(code).toMatch(/^m2\.2\.custom\.47\./)
    expect(parsed.items).toEqual(entries)
    expect(parsed.minutes).toBe(47)
    expect(parsed.stamp).toHaveLength(8)
    const other=run()
    other.items[0].response='私人作答'
    other.items[1].flag=true
    expect(paperCode(other)).toEqual(code)
    expect(()=>verifyPaper(parsed,byId,[])).not.toThrow()
    for(const change of ['46','7','0','049'])expect(()=>parseCode(code.replace('.47.','.'+change+'.'))).toThrow()
    expect(()=>parseCode(code.replace('custom','practice'))).toThrow()
    expect(()=>parseCode(code.replace('~5','~9'))).toThrow()
    expect(()=>parseCode(code.replace(qs[0].id,qs[2].id))).toThrow()
    for(const patch of [{options:qs[0].options!.slice().reverse()},{kind:'fill' as const},{prompt:qs[0].prompt+'甲'}]){
      expect(()=>verifyPaper(parsed,indexById([{...qs[0],...patch},...qs.slice(1)]),[])).toThrow(/版本不一致/)
    }
    expect(()=>verifyPaper(parsed,indexById(qs.slice(1)),[])).toThrow(/资料库/)
  })
  test('兼容旧卷，拒绝无效卷种、题号、分值、计时和超长输入',()=>{
    const legacy='m1.2.custom.10.p2-2026-22~12'
    expect(parseCode(legacy).stamp).toBeUndefined()
    for(const bad of [legacy.replace('.2.','.02.'),legacy.replace('22~','23~'),legacy.replace('2026','2028'),
      legacy.replace('~12','~0'),legacy.replace('~12','~151'),legacy.replace('.10.','.721.'),legacy+'.p2-2026-22~3',
      legacy.replace('custom','paper'),legacy.replace('m1','m3'),legacy+'#','x'.repeat(12000)])
      expect(()=>parseCode(bad)).toThrow(/同卷码/)
  })
  for(const n of tracks)test.skipIf(!existsSync('.local/site/papers/'+n+'.json'))('数'+n+' 全年按实际题数检查，题面改版阻止开始',()=>{
    const qs:Question[]=JSON.parse(readFileSync('.local/site/papers/'+n+'.json','utf8'))
    const data=dataFor(n,qs,[],[])
    for(const [year,questions] of data.paperMap){
      expect(questions.every(q=>q.paper?.stemVersion?.length===24)).toBe(true)
      const code=paperCode(makeRun(n,'paper','',questions.map(asEntry),180,year),data.byId)
      const parsed=parseCode(code)
      expect(()=>verifyPaper(parsed,data.byId,[])).not.toThrow()
      expect(()=>verifyPaper(parsed,data.byId,[year])).toThrow(/保留/)
      const changed=new Map(data.byId), first=questions[0]
      changed.set(first.id,{...first,paper:{...first.paper!,stemVersion:'another-edition'}})
      expect(()=>verifyPaper(parsed,changed,[])).toThrow(/版本不一致/)
      expect(()=>parseCode('m1.'+n+'.custom.0.p'+n+'-'+year+'-'+(questions.length+1)+'~1')).toThrow()
    }
  })
})
describe('备份的状态与资源一致性',()=>{
  test('可导入真实生成的开始、待评、评分结束和超时状态',()=>{
    let r=run()
    backupWith(r)
    r=reduceRun(r,{type:'answer',value:'A',index:0},byId)
    r=reduceRun(r,{type:'paperWork',index:2},byId)
    backupWith(r)
    r=reduceRun(r,{type:'submit'},byId)
    expect(r.state).toBe('grading')
    backupWith(r)
    expect(()=>reduceRun(r,{type:'grade',index:2,value:7,rubric:[3,4]},byId)).toThrow(/分步/)
    r=reduceRun(r,{type:'grade',index:2,value:7,rubric:[3,4,0]},byId)
    expect(backupWith(r).runs[0].items[2].rubric).toEqual([3,4,0])
    expect(r.state).toBe('done')
    backupWith(r)
    const timed=run()
    backupWith(reduceRun(timed,{type:'expire'},byId,timed.deadline))
  })
  test('拒绝跨卷、残缺状态和矛盾分数',()=>{
    const item=run().items[0]
    for(const patch of [{expired:true},{finished:Date.now()},{handed:Date.now()},{year:2025},{mode:'paper'},{state:'done'},
      {items:[{...item,earned:0}]},{items:[{...item,mark:'self'}]},{items:[{...item,openedAt:Date.now()}]},
      {items:[{...item,earned:2,mark:'self',gradedAt:123,openedAt:120,rubric:[3]}]}])
      expect(()=>checkBackup({...valid(),runs:[{...run(),...patch}]})).toThrow()
  })
  test('检查教材、手册、题号与实验范围，可迁移至不含个人资料的版本',()=>{
    const withNote=(kind:Resource,id:string)=>{
      const b=valid()
      b.notes.push({key:keyOf(2,kind,id),track:2,kind,id,star:true,updated:1})
      return checkBackup(b)
    }
    for(const [kind,good,bad] of [
      ['page','wu27-235','wu27-236'],['page','zc-586','zc-587'],['page','z2a-400','z2a-401'],
      ['workbook','z2q-bc07-5','z2q-bc07-6'],['workbook','z2q-t01-22','z3q-t01-22'],['drill','460','461'],['topic','volume','bayes'],
      ['question','p2-1988-18','p2-1988-19'],['lab','order','normal'],['formula','equivalent','missing']
    ] as const){
      expect(()=>withNote(kind,good)).not.toThrow()
      expect(()=>withNote(kind,bad)).toThrow()
    }
  })
  test('拒绝同一卷重复保留、越界页码和游离题目权重',()=>{
    for(const change of [{reserved:[2026,2026]},{bookPages:{select:116}},{draft:{title:'',minutes:3,weights:{missing:3}}}]){
      const b=valid()
      Object.assign(b.profiles[0],change)
      expect(()=>checkBackup(b)).toThrow()
    }
  })
})
