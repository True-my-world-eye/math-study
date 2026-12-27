import 'fake-indexeddb/auto'
import {describe,test,expect} from 'vitest'
import {RoomDB} from '../../src/core/store'
import {checkBackup,exportBackup,mergeBackup} from '../../src/core/exchange'
import {keyOf} from '../../src/core/history'
import {addCheck,checkProgress,checked,recordCheck,forgetChecks} from '../../src/core/checks'
import {readingOf,readingAt} from '../../src/core/classroom'
import {principle,principleText} from '../../src/core/principles'
import {independent} from '../../src/core/library'
import {compareNumber} from '../../src/core/numeric'
import historical from '../../content/checks-3.1.json'

describe('改题与书页阅读',()=>{
  test('每节有正式表述，先给条件再讲应用',()=>{
    expect(independent.topics).toHaveLength(256)
    for(const t of independent.topics){
      const p=principle(t.id)
      expect(p.body.length).toBeGreaterThanOrEqual(2)
      expect(p.body[0]).not.toMatch(/比如|例如|[?？]/)
      expect(principleText(t.id)).toContain(p.purpose)
      expect(p.boundary.trim(),t.id).not.toBe('')
      expect(p.terms.length,t.id).toBeGreaterThan(0)
    }
    const tables=independent.topics.filter(t=>principle(t.id).contrast)
    expect(tables).toHaveLength(126)
    expect(new Set(tables.map(t=>t.chapter)).size).toBe(27)
    expect(principleText('domain')).toContain('唯一')
    expect(principleText('orth-form')).toContain('单位正交特征向量')
    expect(principleText('joint-table')).toContain('不能唯一')
    expect(principleText('test-errors')).toContain('上界')
    expect(principleText('difference')).toContain('a=1')
  })
  test('基础概念写入正文，不能只用关键词替代',()=>{
    const details:Record<string,string[]>={
      'small-order':['最终非零','倒数','无界','偶数项'],separate:['最高阶','通解','特解','初值','区间'],
      'mat-multiply':['同型矩阵','数乘','a_{ji}'],curvature:['曲率圆'],differential:['一阶微分'],
      lln:['两两不相关','独立重复试验','辛钦','伯努利','切比雪夫']
    }
    for(const [id,items] of Object.entries(details))for(const s of items)expect(principle(id).body.join(' '),id).toContain(s)
  })
  test('关键随堂题保留步骤和误答诊断，解答与选项同步',()=>{
    const questions=independent.questions.filter(q=>q.kind==='choice'||q.kind==='fill')
    const checks:Record<string,string[]>={
      'trig-limit-c':['5x','2x','5/2','漏掉'],
      'alternating-f':['单调','趋于','20','上界'],
      'system-rank-f':['相容','主元','5-3=2'],
      'parameter-system-c':['不能除以','0=2','无解']
    }
    for(const [id,items] of Object.entries(checks)){
      const steps=questions.find(q=>q.id===id)!.steps
      expect(steps.length,id).toBeGreaterThan(1)
      for(const part of items)expect(steps.join(' '),id).toContain(part)
    }
    const first=questions.find(q=>q.id==='trig-limit-c')!
    expect(first.options![1]).toContain('1')
    expect(first.answer).not.toBe('B')
  })
  test('原创单选四个选项不重复，可按数值核对的各对选项互异',()=>{
    const questions=independent.questions.filter(q=>q.kind==='choice'&&!q.focus)
    expect(questions).toHaveLength(256)
    let checked=0
    for(const q of questions){
      const options=q.options!
      expect(new Set(options.map(s=>s.replace(/\s/g,''))).size,q.id).toBe(4)
      // Ordered matrix dimensions are not products of two scalars.
      if(q.id==='mat-multiply-c'){
        const shapes=options.map(s=>s.replace(/\$/g,'').split('\\times').map(Number))
        expect(shapes.filter(([m,n])=>m===4&&n===2)).toHaveLength(1)
        expect(shapes['ABCD'.indexOf(q.answer!)]).toEqual([4,2])
        continue
      }
      for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
        const equal=compareNumber(options[i],options[j])
        if(equal===undefined)continue
        expect(equal,q.id).toBe(false)
        checked++
      }
    }
    expect(checked).toBeGreaterThanOrEqual(557)
  })
  test('旧选项只能由对应版本解读，首答与间隔从新题重新计算',()=>{
    for(const [id,old] of Object.entries(historical)){
      const current=readingOf(id)!,prior=readingAt(id,old.stamp)!
      expect(current.stamp).not.toEqual(prior.stamp)
      expect(prior.ask).toEqual(old.ask)
      expect(prior.alternate).toEqual(old.alternate)
      expect(checked(prior,'basic',old.choices.findIndex(c=>c.correct))).toBe('ok')
      expect(readingAt(id,'invalid')).toBeUndefined()
      const log=addCheck(undefined,prior.stamp,'basic',1,'2026-12-21')
      expect(checkProgress(current,log)).toMatchObject({revised:true,days:[],streak:0})
      const now=addCheck(log,current.stamp,'variant',-1,'2026-12-21')
      expect(now.archive).toEqual([log])
      expect(now.days).toEqual([{day:'2026-12-21',variant:-1}])
    }
  })
  test('均匀分布换题后保留旧版对称区间的选择，不套用到新区间',()=>{
    const id='mle-boundary',old=readingAt(id,'c81ffa33460a7021')!,current=readingOf(id)!
    expect(old?.alternate?.choices[1]).toMatchObject({text:'$5$',correct:true})
    expect(current.alternate?.choices.find(c=>c.correct)?.text).toEqual('$4$')
    expect(current.stamp).not.toEqual(old.stamp)
    const day='2026-12-23'
    const past=addCheck(undefined,old.stamp,'variant',1,day)
    const next=addCheck(past,current.stamp,'variant',current.alternate!.choices.findIndex(c=>c.correct),day)
    expect(next.archive).toEqual([past])
    expect(checked(old,'variant',next.archive![0].days[0].variant)).toBe('ok')
    expect(checked(current,'variant',next.days[0].variant)).toBe('ok')
  })
  test('跨版本作答、备份、恢复和清除不覆盖其他记录',async()=>{
    const a=new RoomDB(crypto.randomUUID()),b=new RoomDB(crypto.randomUUID())
    try{
      const id='derivative',stamp=historical.derivative.stamp,key=keyOf(2,'check',id)
      const log=addCheck(undefined,stamp,'basic',0,'2026-12-20')
      await a.notes.put({key,id,kind:'check',track:2,updated:1,checks:log})
      await recordCheck(a,2,id,'basic',2,'2026-12-21',stamp)
      await recordCheck(a,2,id,'variant',0,'2026-12-21',stamp)
      const backup=await exportBackup(a)
      const current=backup.notes[0].checks!
      expect(current.archive).toEqual([log])
      expect(current.days).toEqual([{day:'2026-12-21',basic:2,variant:0}])
      await mergeBackup(b,backup)
      expect((await b.notes.get(key))?.checks).toEqual(current)
      await expect(forgetChecks(b,2,id,log)).rejects.toThrow(/更新/)
      await forgetChecks(b,2,id,current)
      expect(await b.notes.get(key)).toBeUndefined()
      expect(await a.notes.get(key)).toBeDefined()
      current.archive!.push(log)
      expect(()=>checkBackup(backup)).toThrow()
    }finally{await a.delete();await b.delete()}
  })
})
