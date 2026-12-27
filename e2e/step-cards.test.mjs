import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {openBrowser,openServer,room,button,link,visible,noOverflow,local,root} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})
const catalog=t=>JSON.parse(readFileSync(resolve(root,'.generated/coaching-'+t+'.json'),'utf8'))
const step=id=>'question/'+id+'?view=step'
const jump=(p,n)=>button(p,n).click()
const full=process.env.MATH_ALL_COPIES==='1'
const fixed='2027-05-18'
const order=stamp=>{
  const seed=Number.parseInt(stamp.slice(0,8),16)
  const shift=(seed+Math.floor(Date.parse(fixed)/86400000))%3
  const base=seed%2?[2,1,0]:[0,1,2]
  return base.slice(shift).concat(base.slice(0,shift))
}
for(const [t,no,width] of [[1,18,1440],[2,17,360],[3,22,320]])test('数'+t+' 真题小问首答、局部对照、连练与复习 '+width,{skip:!local},async ctx=>{
  const {page:p,go}=await room(ctx,browser,server.url,{viewport:{width,height:832}})
  await p.addInitScript(n=>localStorage.setItem('room:track',n),String(t))
  const date=new Date(fixed+'T10:00:00+08:00')
  await p.clock.setFixedTime(date)
  const id='p'+t+'-2026-'+no,c=catalog(t)[id].guide.card
  const letter=order(c.stamp),correct=letter.indexOf(c.choices.findIndex(v=>v.correct))
  await go('question/'+id)
  await p.locator('.question-response textarea').fill('先写到这里')
  await visible(p.getByText(/单题草稿已保存/))
  await link(p,'试做关键一步').click()
  await visible(p.locator('.step-work'))
  assert.equal(await p.locator('.step-choices,.step-hit,.verification,.answer-key,.step-details').count(),0)
  if(width<940){
    await jump(p,'去小问')
    await jump(p,'看原题')
  }
  await jump(p,'展开小问选项')
  const options=p.locator('.step-choices button')
  await options.nth((correct+1)%3).click()
  await visible(p.locator('.step-miss'))
  assert.equal(await p.locator('.step-hit,.is-right,.step-details').count(),0)
  await options.nth(correct).click()
  await visible(p.locator('.step-hit'))
  await visible(p.getByText('今日小问 · 首选有误',{exact:true}))
  for(const el of await p.locator('.step-details summary').all())await el.click()
  await noOverflow(p)
  await link(p,'从这里继续推演').click()
  await visible(p.locator('.logic-line.from-review'))
  assert.equal(await p.locator('.logic-line').count(),c.at+1)
  await go(step(id))
  await link(p,'回到原题作答').click()
  assert.equal(await p.locator('.question-response textarea').inputValue(),'先写到这里')
  await go('papers/solutions?view=steps&year=2026&status=pending')
  await visible(p.locator('.step-entry'))
  assert.equal(await p.locator('.step-entry').count(),1)
  await noOverflow(p)
  await p.clock.setFixedTime(new Date(+date+86400000))
  await go('papers/solutions?view=steps&year=2026&status=due')
  await p.reload()
  await visible(p.locator('.step-entry'))
  await link(p,'练一步').click()
  await jump(p,'看依据')
  await visible(p.getByText('今日小问 · 先看依据',{exact:true}))
  await p.locator('.step-review summary').click()
  await jump(p,'清除小问记录')
  await jump(p.getByRole('dialog'),'清除记录')
  await visible(p.getByText('还没有小问首答',{exact:true}))
  await go('papers/solutions?view=steps&year=2026')
  await link(p,'连练本页 12 题').click()
  await visible(p.locator('.step-list a').nth(11))
  await jump(p,'看依据')
  await link(p,'下一题').click()
  await visible(p.getByText('第 2 / 12 题',{exact:true}))
  await p.reload()
  await visible(p.getByText('第 2 / 12 题',{exact:true}))
  assert.equal(await p.locator('.step-hit,.step-choices').count(),0)
  await link(p,'上一题').click()
  await visible(p.getByText('今日小问 · 先看依据',{exact:true}))
  await noOverflow(p)
  await go('records')
  await visible(p.getByText('还没有相应的作答记录',{exact:true}))
})
test('保留卷与正在作答的同题不展示小问', {skip:!local},async ctx=>{
  const {page:p,go}=await room(ctx,browser,server.url)
  await go('same/m1.1.custom.0.p1-2026-17~10')
  await jump(p,'切换到数一')
  await jump(p,'独立作答')
  await visible(p.locator('.session-heading'))
  assert.equal(await link(p,'试做关键一步').count(),0)
  await jump(p,'数二')
  await go(step('p2-2026-19'))
  await visible(p.locator('.study-hold'))
  assert.equal(await p.locator('.step-ask,.step-task').count(),0)
  await go('papers/solutions?view=steps&year=2026&kind=written')
  await visible(p.locator('.step-entry').first())
  assert.equal(await p.locator('.step-entry').count(),5)
  assert.equal(await link(p,'连练本页 5 题').count(),1)
  assert.equal(await p.locator('a[href*="p2-2026-19"]').count(),0)
  await go('same/m1.2.practice.0.p2-2026-17~10')
  await jump(p,'独立作答')
  await link(p,'试做关键一步').click()
  await link(p,'返回本组练习').click()
  await visible(p.locator('.session-heading'))
  await go('paper/2026')
  await jump(p,'2026 数二 · 保留本卷')
  await jump(p.getByRole('dialog'),'保留本卷')
  await visible(button(p,'2026 数二 · 解除保留'))
  await go(step('p2-2026-17'))
  await visible(p.locator('.empty strong').filter({hasText:/保留/}))
  assert.equal(await p.locator('.step-ask,.step-task').count(),0)
})

test('小问逐题核验手机题干、三个选项及各自依据',{skip:!local,timeout:full?1800000:120000},async ctx=>{
  let count=0
  for(const t of [1,2,3]){
    const {page:p,go}=await room(ctx,browser,server.url,{viewport:{width:320,height:856}})
    await p.addInitScript(n=>{localStorage.setItem('room:track',n);localStorage.setItem('room:font','21')},String(t))
    const all=Object.entries(catalog(t)).filter(([,v])=>v.guide.card)
    const cards=full?all:all.filter(([id])=>id.includes('-2026-')||id.endsWith('-17'))
    assert.ok(cards.length>=28)
    for(const [id] of cards){
      await go(step(id))
      await visible(p.locator('.step-ask'))
      assert.ok(p.url().endsWith(id+'?view=step'))
      assert.equal(await p.locator('.step-problem .amber').filter({hasText:/考后回忆版/}).count(),id.includes('-2027-')?1:0,id)
      await p.evaluate(()=>document.querySelector('.step-reveal button').click())
      await visible(p.locator('.step-hit'))
      await p.evaluate(()=>document.querySelectorAll('details.step-details').forEach(el=>el.open=true))
      const res=await p.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all(Array.from(document.querySelectorAll('.step-task img')).map(i=>i.decode()))
        return [document.querySelectorAll('.step-choices button').length,document.querySelectorAll('.step-details[open]').length,
          document.querySelectorAll('.step-choices .is-right').length,document.querySelectorAll('.katex-error,.figure-failed,.img-error').length,
          Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)]
      })
      assert.deepEqual(res,[3,2,1,0,0],id)
      count++
    }
    await p.close()
  }
  ctx.diagnostic('已打开 '+count+' 道小问')
})
