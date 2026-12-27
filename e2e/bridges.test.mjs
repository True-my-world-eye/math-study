import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openBrowser,openServer,room,button,link,visible,noOverflow,local,books} from './browser.mjs'
let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})
const read=name=>JSON.parse(readFileSync(new URL('../.generated/'+name+'.json',import.meta.url),'utf8'))
const small={viewport:{width:320,height:788},serviceWorkers:'block'}
const choice=async (page,n)=>{
  const b=button(page.locator('header'),'数'+n)
  await visible(b)
  if(await b.getAttribute('aria-pressed')==='true')return
  await b.click()
  await page.waitForURL(/#\/$/)
}
test('知识库、教材与预备课之间往返，笔记收藏跨重载且分卷保存',async t=>{
  const {page,go}=await room(t,browser,server.url,small)
  await go('study')
  await link(page,'预备课').click()
  await visible(page.locator('.bridge-directory'))
  assert.equal(await page.locator('.bridge-group a').count(),18)
  await page.getByRole('searchbox').fill('换底')
  assert.equal(await page.locator('.bridge-group a').count(),1)
  await page.locator('.bridge-group a').first().click()
  await visible(page.locator('[data-bridge="pre-log"]'))
  await button(page.locator('.lesson-paper'),'收藏').click()
  await button(page.locator('.bridge-tail'),'标为已读').click()
  await visible(button(page.locator('.bridge-tail'),'已读'))
  const memo=page.locator('.memo:visible textarea')
  await memo.fill('换底时检查符号')
  await visible(page.locator('.memo:visible').getByText('已保存到本机',{exact:true}))
  await go('saved')
  await page.locator('.saved-heading[href="#/study/basics/pre-log"]').click()
  await page.reload()
  await visible(button(page.locator('.bridge-tail'),'已读'))
  assert.equal(await memo.inputValue(),'换底时检查符号')
  await page.keyboard.press('Control+k')
  const search=page.getByRole('combobox',{name:'搜索全部内容'})
  await search.fill('换底时检查符号')
  await visible(page.locator('.find-row').filter({hasText:'指数、对数与换底'}))
  await search.press('Escape')
  await page.locator('dialog.find-modal').waitFor({state:'hidden'})
  await choice(page,'一')
  await go('study/basics/pre-log')
  await visible(button(page.locator('.bridge-tail'),'标为已读'))
  assert.equal(await memo.inputValue(),'')
  if(books&&await page.locator('.bridge-tail a').count()){
    await page.locator('.bridge-tail a').click()
    await visible(page.locator('.practice-head'))
    await link(page,'基础补习').click()
    await visible(page.locator('[data-bridge="pre-log"]'))
    await go('drill/j1c-1')
    await button(page,'考点提示').click()
    await button(page.locator('.hint-tabs'),'指数、对数与换底').click()
    await link(page,'读预备知识').click()
    await visible(page.locator('[data-bridge="pre-log"]'))
  }
  await noOverflow(page)
})
test('讲义补习链接可以精确跳到真题某一步，隐藏保留卷',{skip:!local},async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('topic/power-limit?section=concept')
  await page.locator('.needs a[href="#/study/basics/pre-log"]').click()
  await visible(page.locator('.bridge-take'))
  await page.locator('.bridge-take a[href*="step=2"]').click()
  await page.waitForURL(/question\/p2-2016-15\?view=guide&step=2/)
  await page.locator('.line-bridge a').click()
  await visible(page.locator('.bridge-take'))
  await go('papers')
  await button(page,'2025 数二 · 保留本卷').click()
  await button(page.locator('dialog[open]'),'保留本卷').click()
  await visible(button(page,'2025 数二 · 解除保留'))
  await go('study/basics/pre-mean')
  await visible(page.locator('.bridge-more a').first())
  await page.waitForFunction(()=>document.querySelectorAll('.bridge-page aside a[href*="/question/"]').length>0)
  assert.equal(await page.locator('.bridge-take,.bridge-page a[href*="-2025-"]').count(),0)
  await go('question/p2-2025-19?view=guide&step=2')
  await visible(page.locator('.empty strong').filter({hasText:/保留/}))
  assert.equal(await page.locator('.line-bridge').count(),0)
})

test('大字号逐项调节、展开例题和选项反馈，真题链接可落回对应预备课',{skip:!local,timeout:180000},async t=>{
  const {page,go}=await room(t,browser,server.url,small)
  await page.addInitScript(()=>localStorage.setItem('room:font','21'))
  await go('study')
  const all=process.env.MATH_ALL_COPIES==='1'
  let count=0
  for(const track of [2,1,3]){
    await choice(page,'零一二三'[track])
    const selected=Object.entries(read('coaching-'+track)).filter(([,q])=>q.guide.foundation)
    assert.equal(selected.length,18)
    for(const [key,q] of all?selected:selected.slice(0,2)){
      const {id,at}=q.guide.foundation
      await go('study/basics/'+id)
      const box=page.locator('[data-bridge="'+id+'"]')
      await visible(box.locator('.bridge-take'))
      if(track===2||!all){
        const demo=box.locator('.concept-demo')
        const slider=demo.locator('input[type=range]').first()
        const btn=demo.locator('.demo-tabs [aria-pressed=false]').first()
        const start=await demo.innerText()
        if(await slider.count())await slider.press('End')
        else await btn.click()
        assert.notEqual(await demo.innerText(),start,id)
        await demo.locator('.demo-title button').click()
        assert.equal(await demo.innerText(),start,id)
        await button(box,'看第一步').click()
        await visible(box.locator('.bridge-line').first())
        await button(box,'看完整解答').click()
        assert.equal(await box.locator('.bridge-line').count(),3)
        await box.locator('.quick-choice button').first().click()
        await visible(box.locator('.quick-feedback').first())
        await button(box,'比较三个选项').click()
        assert.equal(await box.locator('.quick-feedback').count(),3)
        await noOverflow(page)
      }
      await page.locator('.bridge-take a[href*="step="]').click()
      await page.waitForURL('**/#/question/'+key+'?view=guide&step='+at)
      await visible(page.locator('.logic-line.from-review .line-bridge a[href="#/study/basics/'+id+'"]'))
      assert.equal(await page.locator('.logic-line').count(),at+1)
      await noOverflow(page)
      count++
    }
  }
  assert.equal(count,all?54:6)
})
