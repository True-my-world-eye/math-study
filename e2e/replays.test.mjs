import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openBrowser,openServer,room,button,link,local,visible,noOverflow,pixels} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})
const reset=async p=>button(p,'重置').click()
const values=loc=>loc.evaluateAll(inputs=>inputs.map(x=>x.value))
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const originals=read('.generated/basics.json').concat(read('.generated/methods.json').questions)
const lecture=read('.generated/topics.json')
const annual=read('.generated/annual-params.json')
const opening=(p,id)=>visible(p.locator('.case-banner a[href="#/question/'+id+'"]'))
const ready=(p,lab)=>visible(p.locator(lab==='product'?'.cell-product':'.lab-measures').first())
const view=(p)=>p.locator('.case-banner')
test('填答后才提供参数，带入、编辑、重置、退出，保留原记录',async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width:360,height:810}})
  await go('question/volume-f')
  await p.locator('.typed-response input').fill('9pi')
  assert.equal(await p.locator('.replay-link').count(),0)
  await button(p,'提交本题').click()
  await visible(p.locator('.replay-link'))
  const run=p.url().split('#/run/')[1].split('?')[0]
  await p.locator('.replay-link').click()
  await opening(p,'volume-f')
  await ready(p,'integral')
  const inputs=p.locator('.work-field input')
  const raw=['pi*(2^2-1^2)','0','3','8']
  assert.deepEqual(await values(inputs),raw)
  assert.match(await p.locator('.lab-measures').innerText(),/28\.2743/)
  await inputs.first().fill('1/x')
  await visible(p.locator('.lab-error'))
  await reset(p)
  await ready(p,'integral')
  assert.deepEqual(await values(inputs),raw)
  await view(p).locator('summary').click()
  await visible(view(p).locator('details[open]'))
  await noOverflow(p)
  await link(p,'返回本次作答').click()
  await visible(p.locator('.grade-score strong').filter({hasText:'5 / 5'}))
  assert.ok(p.url().includes('#/run/'+run))
  await p.locator('.replay-link').click()
  await link(p,'退出带入').click()
  await p.waitForFunction(()=>!document.querySelector('.case-banner')&&document.querySelector('.work-field input')?.value==='sin(x)')
  await link(p,'选一道验算').click()
  const select=p.getByLabel('关联实验')
  await visible(select)
  assert.equal(await select.inputValue(),'integral')
  await select.selectOption('matrix')
  await p.getByLabel('题目来源').selectOption('original')
  const matrix=originals.filter(q=>q.scope.includes('2')&&q.replay?.lab==='matrix')
  await visible(p.locator('.bank-head').filter({hasText:'共 '+matrix.length+' 题'}))
  await visible(p.locator('.bank-list .ql-heading').first())
  for(const id of await p.locator('.bank-list .ql-heading').evaluateAll(a=>a.map(k=>k.hash.split('/').at(-1))))assert.ok(matrix.some(q=>q.id===id),id)
  await noOverflow(p)
})
test('讲义分步看完再验算，返回后自动展开并定位原例题',async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width:320,height:700}})
  await go('topic/order')
  await button(p,'分步看解法').click()
  assert.equal(await p.locator('.replay-link').count(),0)
  await button(p,'展开余下步骤').click()
  await p.locator('.worked-summary .replay-link').click()
  await visible(link(p,'返回例题'))
  await ready(p,'integral')
  assert.deepEqual(await values(p.locator('.work-field input')),['x^2*cos(x^3)','0','1','96'])
  await noOverflow(p)
  await link(p,'返回例题').click()
  await visible(p.locator('.worked-summary .replay-link'))
  await p.waitForFunction(()=>{const y=document.querySelector('.example-block')?.getBoundingClientRect().top;return y>=0&&y<180})
  await noOverflow(p)
  await go('topic/polar')
  await visible(button(p,'分步看解法'))
})
test('历年题干、卷种与保留范围不能被参数路径绕过',{skip:!local},async t=>{
  const {page:p,go}=await room(t,browser,server.url)
  await go('lab/integral?example=p2-2026-17')
  await opening(p,'p2-2026-17')
  await view(p).locator('summary').click()
  await pixels(p,'.case-banner img')
  assert.deepEqual(await values(p.locator('.work-field input')),['sqrt(2)*x^2*sin(x)','0','sqrt(2)','96'])
  await go('paper/2026')
  await button(p,'2026 数二 · 保留本卷').first().click()
  await button(p.getByRole('dialog'),'保留本卷').click()
  await visible(button(p,'2026 数二 · 解除保留').first())
  for(const url of ['lab/integral?example=p2-2026-17','lab/integral?example=p1-2027-03','lab/integral?example=span-w','lab/function?walk=marginal','lab/integral?example=polar-f&walk=order','lab/limit?example=__proto__']){
    await go(url)
    await visible(link(p,'打开常规实验'))
    assert.equal(await view(p).count(),0)
    assert.equal(await p.locator('.lab-measures,.work-field').count(),0)
  }
  await link(p,'打开常规实验').click()
  await ready(p,'limit')
})
test('临时自测只重填未答对的行，正确项锁定，本轮按首次核对计数',async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width:320,height:700}})
  await go('lab/plane-local')
  await button(p,'临时自测').click()
  const d=p.getByRole('dialog'),rows=d.locator('.quiz-row')
  await visible(rows.first())
  await button(d,'核对答案').click()
  const answers=(await rows.locator('.quiz-result').allInnerTexts()).map(v=>v.split('参考值').at(-1).trim())
  assert.equal(answers.length,3)
  await button(d,'只重填错项').click()
  await rows.first().locator('input').fill(answers[0])
  await button(d,'核对答案').click()
  await button(d,'只重填错项').click()
  assert.equal(await rows.first().locator('input').isEditable(),false)
  assert.equal(await rows.first().locator('input').inputValue(),answers[0])
  await rows.nth(1).locator('input').fill(answers[1])
  await rows.nth(2).locator('select').selectOption(answers[2])
  await button(d,'核对答案').click()
  await visible(d.getByText('本题全部正确'))
  assert.match(await d.innerText(),/本轮答对 0 \/ 1/)
  await noOverflow(p)
  await button(d,'再来一题').click()
  assert.equal(await rows.first().locator('input').isEditable(),true)
  assert.equal(await rows.first().locator('input').inputValue(),'')
  await button(d,'结束自测').click()
})
test('逐项回放三个卷种的题目参数，跨入口没有遗留旧值',{timeout:320000},async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width:360,height:860}})
  const checked=new Set(),tools=new Set(),fail=[]
  const full=process.env.MATH_ALL_COPIES==='1'
  for(const [n,title] of [['2','二'],['1','一'],['3','三']]){
    if(n!=='2'){await button(p.locator('header'),'数'+title).click();await p.waitForURL(/#\/$/)}
    const choose=items=>items.filter(q=>q.scope.includes(n))
    const all=[...choose(originals),...choose(lecture).map(l=>({id:l.id,replay:l.walk?.replay,walk:true})),...(local?Object.entries(annual).filter(([key])=>key[1]===n).map(([id,replay])=>({id,replay})):[])]
    for(const {id,replay,walk} of all){
      if(!replay)continue
      const {lab,args}=replay
      const key=(walk?'walk:':'')+id
      if(checked.has(key)||!full&&tools.has(lab))continue
      checked.add(key);tools.add(lab)
      try{
        await go('lab/'+lab+'?'+(walk?'walk':'example')+'='+id)
        const anchor=walk?'topic/'+id+'?section=example':'question/'+id
        await visible(p.locator('.case-banner a[href="#/'+anchor+'"]'))
        await ready(p,lab)
        await noOverflow(p)
        const r=await p.evaluate(()=>({
          text:Array.from(document.querySelectorAll('.work-field input,.work-field textarea'),x=>x.value),
          cells:Array.from(document.querySelectorAll('.matrix-input input'),x=>x.value),
          sliders:Array.from(document.querySelectorAll('.lab-detail input[type="range"]'),x=>Number(x.value)),
          error:document.querySelector('.lab-error')?.textContent
        }))
        assert.equal(r.error,undefined,id)
        if(r.text.length)assert.deepEqual(r.text,args)
        else if(r.cells.length)assert.deepEqual(r.cells,args.flatMap(a=>a.split(/[;\s]+/)))
        else assert.deepEqual(r.sliders,args.map(Number))
      }catch(e){fail.push(key+' '+e.message.slice(0,250));if(fail.length>=6)break}
    }
    if(fail.length>=6)break
  }
  assert.deepEqual(fail,[])
  assert.ok(tools.size>55,tools.size+' 个工具')
  if(full)assert.equal(checked.size,originals.filter(q=>q.replay).length+lecture.filter(l=>l.walk?.replay).length+(local?Object.keys(annual).length:0))
})
