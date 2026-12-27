import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,link,visible,noOverflow} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer(true)})
after(async()=>{await browser?.close();await server?.stop()})

for(const width of [1440,360])test(width+' 宽度检索速查表、遮挡默写与回讲义',async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width,height:830}})
  await go('tables/limits')
  await visible(page.locator('[data-table=limits]'))
  await noOverflow(page)
  await page.getByRole('searchbox').fill('积化和差')
  await visible(page.locator('[data-table=trig]'))
  await noOverflow(page)
  await link(page,'查看整表').first().click()
  await visible(page.locator('[data-table=trig]'))
  await button(page,'遮住公式默写').click()
  assert.equal(await page.locator('.covered').count(),12)
  assert.equal(await page.locator('.katex-display:visible').count(),0)
  await button(page,'显示公式 · 二倍角').click()
  await visible(button(page,'遮住公式 · 二倍角'))
  assert.equal(await page.locator('.covered').count(),11)
  await button(page,'恢复公式').click()
  await page.keyboard.press('Control+k')
  const input=page.getByRole('combobox',{name:'搜索全部内容'})
  await input.fill('二阶逆矩阵')
  await visible(page.locator('.find-row').first().filter({hasText:'二阶逆矩阵'}))
  await input.press('Enter')
  await page.waitForURL(/#\/tables\/matrix\?row=4/)
  const row=page.locator('.reference-line.current')
  await visible(row)
  await page.waitForFunction(()=>{
    const r=document.querySelector('.reference-line.current').getBoundingClientRect()
    return r.top>=50&&r.bottom<innerHeight
  })
  await noOverflow(page)
  await row.locator('.line-title').click()
  await visible(page.locator('[data-topic=inverse]'))
  await visible(link(page,'速查 · 矩阵计算与秩'))
})

for(const [name,track,count,rows] of [['数一',1,28,325],['数二',2,18,206],['数三',3,26,283]])test(name+'整册预览逐行检查，A4 纸一表一页',{timeout:60000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width:360,height:760}})
  await page.addInitScript(n=>localStorage.setItem('room:track',n),String(track))
  await go('tables?all=1')
  await visible(page.locator('.formula-sheet').first())
  await noOverflow(page)
  assert.equal(await page.locator('.formula-sheet').count(),count)
  assert.equal(await page.locator('.line-ink').count(),rows)
  await page.emulateMedia({media:'print'})
  const overflow=await page.evaluate(async()=>{
    await document.fonts.ready
    return [...document.querySelectorAll('.line-math,.line-usage,.formula-sheet,.line-title')].filter(e=>e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().height>1122).map(e=>e.innerText.slice(0,24))
  })
  assert.deepEqual(overflow,[])
  const file=await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:false})
  assert.equal(file.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,count)
})
