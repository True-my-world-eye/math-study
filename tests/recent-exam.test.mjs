import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,room,noOverflow} from '../e2e/browser.mjs'
import {staticHost,websiteFiles} from './web-fixture.mjs'

let browser,site
before(async()=>{
  site=await staticHost((await websiteFiles()).files,'/math/',true)
  browser=await openBrowser()
})
after(async()=>{await browser?.close();await site?.stop()})

async function verify(fig,id){
  const errors=await fig.evaluate(el=>{
    const errors=[]
    if(el.querySelector('.katex-error')||/NaN|Infinity|undefined/.test(el.innerHTML))errors.push('invalid value')
    const board=el.classList.contains('notebook')
    const plot=el.querySelector(board?'.mat-board':'canvas[role=img],svg.demo-drawing')
    if(!plot?.getAttribute('aria-label')||plot.getBoundingClientRect().width<(board?26:120))errors.push('unlabeled or hidden plot')
    for(const e of el.querySelectorAll('.demo-title,.demo-inner,.demo-controls,.demo-note,.demo-tabs,.demo-param')){
      if(e.scrollWidth>e.clientWidth+2)errors.push(e.className+' '+e.scrollWidth+'/'+e.clientWidth)
    }
    return errors
  })
  assert.deepEqual(errors,[],id)
}

for(const track of [1,2,3])test('数'+track+' · 七年解答题逐题打开图解、切换分支、验证滑块两端与复原',async t=>{
  const {page:p}=await room(t,browser,site.url,{viewport:{width:320,height:810},serviceWorkers:'block'})
  await p.addInitScript(n=>{
    localStorage.setItem('room:track',String(n))
    localStorage.setItem('room:theme',n===1?'dark':'light')
  },track)
  for(const year of [2021,2022,2023,2024,2025,2026,2027]){
    for(let num=17;num<=22;num++){
      const id='p'+track+'-'+year+'-'+num
      await t.test(id,async()=>{
        const target=site.entry+'#/question/'+id+'?view=guide'
        await p.goto(target,{waitUntil:'domcontentloaded'})
        const fig=p.locator('.walkthrough > .concept-demo')
        await fig.locator('.demo-title strong').waitFor()
        await p.evaluate(()=>document.fonts.ready)
        assert.equal(p.url(),target)
        await verify(fig,id)
        const initial=await fig.locator('.demo-note').innerText()
        if(await fig.locator('.mat-board button').count()){
          await fig.locator('.mat-board button').last().click()
          assert.equal(await fig.locator('.mat-board button').last().getAttribute('aria-pressed'),'true',id)
        }
        const limits=async()=>{
          for(const input of await fig.locator('input[type=range]').all()){
            for(const end of ['Home','End']){
              await input.press(end)
              await verify(fig,id+' '+end)
              const [v,expected]=await input.evaluate((e,a)=>[Number(e.value),Number(a==='Home'?e.min:e.max)],end)
              assert.equal(v,expected,id+' '+end)
            }
          }
        }
        // Nested presets can disappear when the outer drawing mode changes.
        // Check them while visible and exercise each mode's own range.
        const groups=await fig.locator('.demo-tabs').all()
        if(!groups.length)await limits()
        for(const group of groups.reverse()){
          for(const btn of await group.locator('button').all()){
            await btn.click()
            assert.equal(await btn.getAttribute('aria-pressed'),'true',id)
            await verify(fig,id)
            await limits()
          }
        }
        for(const button of await fig.locator('.demo-controls button.text-link').all()){
          await button.click()
          await verify(fig,id+' preset')
        }
        const reset=fig.locator('.demo-title button')
        await reset.click()
        assert.equal(await fig.locator('.demo-note').innerText(),initial,id+' reset')
        assert.equal(await p.locator('.katex-error').count(),0,id)
        await noOverflow(p)
      })
    }
  }
})

test('跨页保存整年题目后，从单题页追加并拦截重复题',async t=>{
  const {page:p}=await room(t,browser,site.url,{viewport:{width:320,height:800},serviceWorkers:'block'})
  const go=path=>p.goto(site.entry+'#/'+path,{waitUntil:'domcontentloaded'})
  const press=name=>p.getByRole('button',{name,exact:true}).click()
  const view=async()=>{
    await p.getByRole('link',{name:'查看题单'}).click()
    await p.locator('.set-q').first().waitFor()
    await noOverflow(p)
    return p.locator('.set-q .ql-heading').evaluateAll(rows=>rows.map(a=>a.hash.split('/').at(-1)))
  }
  await go('papers/solutions?year=2026')
  await press('存下筛选的 22 题')
  await p.getByLabel('题单名称').fill('考前精练')
  await press('保存题单')
  const initial=await view()
  assert.equal(initial.length,22)
  assert.ok(initial.every(id=>id.startsWith('p2-2026-')))
  const url=p.url()
  const add=async()=>{
    await go('question/p2-2025-17')
    await press('加入题单')
    const modal=p.getByRole('dialog',{name:'保存固定题单'})
    const select=modal.getByLabel('保存方式')
    await select.selectOption({label:'追加到「考前精练」'})
    assert.equal(await select.locator('option').count(),2)
    await noOverflow(p)
    return modal
  }
  await add()
  await press('确认追加')
  assert.deepEqual(await view(),[...initial,'p2-2025-17'])
  assert.equal(p.url(),url)
  const dialog=await add()
  assert.match(await dialog.getByRole('alert').textContent(),/无需重复/)
  assert.ok(await dialog.getByRole('button',{name:'确认追加'}).isDisabled())
})
