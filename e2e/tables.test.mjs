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
  await link(page,'速查 · 矩阵计算与秩').click()
  await page.waitForURL(/#\/tables\/matrix\?row=4/)
  await visible(page.locator('.reference-line.current').filter({hasText:'二阶逆矩阵'}))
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

for(const width of [320,1366])test('按实际问法速查公式，读表后返回讲义 '+width,async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width,height:810}})
  await go('topic/domain')
  await visible(p.locator('.principle'))
  for(const [query,key,text] of [['e^x','derivatives?row=2','指数函数'],['1/x的不定积分','antiderivative?row=2','倒数'],['lnx的导数','derivatives?row=3','对数函数'],['正弦函数求导','derivatives?row=4','正弦与余弦']]){
    await p.keyboard.press('Control+k')
    const search=p.getByRole('combobox',{name:'搜索全部内容'})
    await search.fill(query)
    const first=p.locator('.find-row').first()
    await visible(first.filter({hasText:text}).locator('.katex').first())
    assert.equal(await p.locator('.find-row .katex-error').count(),0)
    assert.equal(await p.locator('.find-row strong').evaluateAll(l=>l.some(el=>el.innerText.includes('$'))),false)
    await search.press('Enter')
    await visible(p.locator('.reference-line.current').filter({hasText:text}))
    assert.equal(new URL(p.url()).hash,'#/tables/'+key)
    await p.waitForFunction(text=>document.title.startsWith(text+' · '),text)
    await p.waitForFunction(()=>{const el=document.querySelector('.reference-line.current');return el&&el.getBoundingClientRect().top>50&&el.getBoundingClientRect().bottom<innerHeight})
    await noOverflow(p)
    if(query==='1/x的不定积分'){
      assert.match(await p.locator('.reference-line.current .line-ink').innerText(),/C/)
      await p.locator('.reference-line.current .line-title').click()
      await visible(p.locator('[data-topic=integral-table] .principle-text'))
      await p.locator('.lesson-paper a[href="#/tables/antiderivative?row=2"]').first().click()
      await visible(p.locator('.reference-line.current').filter({hasText:'倒数'}))
    }
  }
  await p.keyboard.press('Control+k')
  const find=p.getByRole('combobox',{name:'搜索全部内容'})
  await find.fill('可微和可导')
  const hits=p.locator('.find-row')
  await visible(hits.first().filter({hasText:'一元函数 · 内点可导与可微等价'}))
  await visible(hits.nth(1).filter({hasText:'多元函数 · 偏导都存在未必可微'}))
  await noOverflow(p)
  await find.press('ArrowDown')
  await find.press('Enter')
  await visible(p.locator('[data-topic=total] .principle-text'))
  assert.equal(new URL(p.url()).hash,'#/topic/total?section=concept')
  await p.keyboard.press('Control+k')
  await find.fill('求极值')
  await visible(hits.first().filter({hasText:'相关讲义 · 极值'}))
  await find.press('Enter')
  await visible(p.locator('[data-topic=fermat] .principle-text').filter({hasText:'不可导点'}))
  await noOverflow(p)
  for(const route of ['study','formulas']){
    await go(route)
    const input=p.locator('.section-filter input[type=search]')
    await input.fill('lnx的导数')
    await visible(p.locator('.quick-formulas a[href="#/tables/derivatives?row=3"]'))
    await input.fill('贝叶斯公式')
    await visible(button(p,'切到数三查看'))
    assert.match(await p.title(),/数二/)
    await noOverflow(p)
  }
})

for(const width of [1366,320])test(width+' 宽度查术语先开站内讲义，指定课程再看拓展，两条重要极限均可直达',async t=>{
  const {page:p,go}=await room(t,browser,server.url,{viewport:{width,height:806}})
  await go('study')
  await visible(p.locator('.study-group').first())
  const find=p.getByRole('combobox',{name:'搜索全部内容'})
  const hits=p.locator('.find-row')
  const search=async text=>{await p.keyboard.press('Control+k');await find.fill(text)}
  for(const [q,id,heading,proof] of [
    ['定积分换元','def-change','定积分换元与上下限','起点和终点'],
    ['特征多项式','trace','迹、行列式与特征值','特征多项式'],
    ['链式法则','chain','基本求导与复合函数','复合'],
    ['二元极限','multi-limit','二元极限与路径检验','极限']
  ]){
    await search(q)
    await visible(hits.first().filter({hasText:heading}))
    await find.press('Enter')
    await visible(p.locator('[data-topic='+id+'] .principle-text').filter({hasText:proof}).first())
    assert.equal(new URL(p.url()).hash,'#/topic/'+id)
    await noOverflow(p)
  }
  await search('两个重要极限')
  await visible(hits.nth(1).filter({hasText:'第二重要极限'}))
  assert.match(await hits.first().innerText(),/第一重要极限/)
  await find.press('ArrowDown')
  await find.press('Enter')
  await visible(p.locator('[data-topic=power-limit] .principle-text').first())
  for(const [provider,term,id] of [["Paul's Math Notes",'定积分换元','def-change'],['Georgia Tech','特征多项式','trace']]){
    await search(provider+' '+term)
    await visible(hits.first().filter({hasText:'延伸阅读'}))
    await find.press('Enter')
    await visible(link(p,'回到讲义'))
    assert.match(new URL(p.url()).hash,new RegExp('/resources\\?chapter=.+&topic='+id+'$'))
    await link(p,'回到讲义').click()
    await visible(p.locator('[data-topic='+id+'] .principle-text').first())
  }
  await search('P(A|B)')
  await visible(button(p,'切到数三查看'))
  await find.press('Enter')
  assert.match(await p.title(),/数二/)
  await button(p,'切到数三查看').click()
  await visible(p.locator('[data-topic=conditional] .principle-text').first())
  await p.waitForFunction(()=>document.title.includes('数三'))
  await noOverflow(p)
})
