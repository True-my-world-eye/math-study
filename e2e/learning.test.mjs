import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,link,visible,noOverflow,books} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})

for(const [width,font] of [[1440,17],[360,21]])test(width+' 宽度逐页检查 256 份讲义、推导、追问、例题与跨考点链接',{timeout:270000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width,height:824}})
  await page.addInitScript(size=>{
    localStorage.setItem('room:font',String(size))
    localStorage.setItem('room:depth','full')
  },font)
  const checked=new Set(),errors=[]
  for(const [n,count] of [['一',248],['三',203],['二',151]]){
    await go('study')
    await visible(page.locator('.study-group').first())
    await button(page.locator('header'),'数'+n).click()
    await page.waitForURL(/#\/$/)
    await go('study')
    await visible(page.locator('.topic-cloud a').first())
    const topics=await page.locator('.topic-cloud a').evaluateAll(items=>items.map(a=>[a.getAttribute('href').slice(2),a.textContent]))
    assert.equal(topics.length,count)
    const paths=new Map(topics)
    await noOverflow(page)
    for(const [path,title] of topics){
      if(checked.has(path))continue
      checked.add(path)
      const id=path.split('/')[1]
      try{
        await go(path)
        const article=page.locator('.lesson-paper[data-topic="'+id+'"]')
        await visible(article.locator('.worked-summary'))
        await visible(article.locator('.insight-check'))
        await visible(article.locator('.example-figure .concept-demo .demo-title'))
        assert.equal(await article.locator('.concept-test .quick-choice').count(),3)
        assert.equal(await article.locator('.insight-answer').count(),0)
        await button(article,'核对思路').click()
        await visible(article.locator('.insight-answer'))
        assert.ok((await article.locator('.insight-answer').innerText()).length>5)
        await page.evaluate(()=>document.fonts.ready)
        // Font loading and the ResizeObserver can finish in adjacent frames.
        await page.waitForFunction(()=>[...document.querySelectorAll('.lesson-paper .math-block,.lesson-paper .math-inline')].every(
          e=>e.closest('button,a,summary')||!e.clientWidth||e.scrollWidth<=e.clientWidth+2||e.tabIndex===0
        ),null,{timeout:3000})
        if(['elementary','fourier','joint-cdf','volume','laplace-clt'].includes(id)){
          const shifts=await article.evaluate(async el=>{
            const frames=[]
            for(let i=0;i<8;i++){
              await new Promise(requestAnimationFrame)
              frames.push([...el.querySelectorAll('.math-inline,.math-block')].map(node=>[node.tabIndex,node.clientWidth,node.clientHeight,node.scrollWidth].join('/')).join(','))
            }
            return new Set(frames.slice(2)).size
          })
          assert.equal(shifts,1,'横滑提示引起公式反复重排')
        }
        const state=await article.evaluate(el=>{
          const $=selector=>[...el.querySelectorAll(selector)]
          const content=$('.principle-text p,.principle-purpose,.formula-in-lesson,.concept-case,.example-block')
          if(!content[0]?.matches('.principle-text p')||content.filter(e=>e.matches('.principle-text p')).length<2||
            content.slice(-4).map(v=>v.className).join('/')!=='principle-purpose/formula-in-lesson/concept-case/example-block'){
            throw new Error('讲义顺序错误')
          }
          if(!el.querySelector('.principle-head .original-entry')||el.querySelector('.reader-supplement').open)throw new Error('主教材与其他教材未分开')
          const over=$('.principle-compare,.principle-compare th,.principle-compare td,.principle,.principle-head,.principle-text,.principle-text p,.principle-purpose,.principle-purpose p,.concept-case>p,.original-entry,.example-figure,.concept-demo,.demo-note,.demo-inner,.demo-controls,.demo-tabs,.demo-title,.quick-choice,.quick-question,.formula-in-lesson,.example-solve,.worked-line p,.lesson-cross,.trap,.lesson-nav,.depth-row,.worked-hint p,.worked-summary,.insight-toggle,.insight-body,.insight-body p,.insight-check,.deduction').filter(e=>e.scrollWidth-e.clientWidth>2).map(e=>(e.className||e.parentElement.className)+' '+e.scrollWidth+'/'+e.clientWidth)
          for(const node of $('.math-block,.math-inline')){
            if(node.closest('button,a,summary')||!node.clientWidth||node.scrollWidth-node.clientWidth<=2)continue
            if(node.tabIndex!==0||!node.hasAttribute('aria-label'))over.push('无法键盘横移 '+node.className)
            if(node.matches('.math-block')&&!node.closest('.topic-math')?.querySelector('small'))over.push('块公式没有横滑提示')
            if(node.matches('.math-inline')&&!getComputedStyle(node,'::after').content.includes('滑动'))over.push('行内公式没有横滑提示')
          }
          return {name:el.querySelector('h1').innerText,formula:$('.formula-in-lesson .katex').length,over,
            steps:$('.worked-line').length,links:$('.lesson-cross a').map(a=>a.getAttribute('href').slice(2)),
            practice:el.parentElement.querySelectorAll('.lesson-practice .q-link').length}
        })
        assert.equal(state.name,title)
        assert.ok(state.formula>0&&state.steps>=2)
        assert.equal(state.practice,3)
        const neighbors=state.links.filter(v=>v.startsWith('topic/'))
        assert.deepEqual(state.links.filter(v=>!v.startsWith('topic/')),['study/map?goal='+id])
        assert.equal(neighbors.length,2)
        assert.equal(new Set(neighbors).size,2)
        assert.ok(neighbors.every(v=>v!==path&&paths.has(v)))
        assert.deepEqual(state.over,[])
        await noOverflow(page)
      }catch(e){errors.push(id+' '+e.message.substring(0,180));if(errors.length>=12)break}
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(checked.size,256)
})

test('讲义详略、专注目录、跨屏笔记、学习记录与卷种隔离',async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('topic/order')
  await visible(page.locator('.worked-prompt'))
  await button(page,'给我提示').click()
  await visible(page.locator('.worked-hint'))
  await button(page,'收起提示').click()
  await button(page,'分步看解法').click()
  assert.equal(await page.locator('.worked-line').count(),1)
  await button(page,'展开余下步骤').click()
  await visible(page.locator('.worked-summary'))
  await button(page,'考前速查').click()
  assert.equal(await page.locator('.insight,.example-block').count(),0)
  await button(page,'完整讲解').click()
  await visible(page.locator('.worked-summary'))
  await button(page,'收起解法').click()
  assert.equal(await page.locator('.worked-hint').count(),0)
  await button(page,'给我提示').click()
  await visible(page.locator('.worked-hint'))
  await button(page,'标为已读').click()
  await visible(button(page,'已读'))
  await button(page.locator('.lesson-info'),'收藏').click()
  await visible(button(page.locator('.lesson-info'),'取消收藏'))
  const memo=page.getByRole('textbox',{name:'我的笔记'})
  const sentence='固定横坐标后看竖直截线的上下界'
  await memo.fill(sentence)
  await button(page,'专注阅读').click()
  await visible(page.locator('.focused .memo'))
  await button(page,'本章目录').click()
  await visible(page.locator('.mobile-outline .toc-item').first())
  await button(page,'退出专注').click()
  await visible(page.locator('.lesson-links .memo'))
  await page.setViewportSize({width:320,height:680})
  await page.waitForFunction(s=>document.querySelector('.memo textarea')?.value===s,sentence)
  await noOverflow(page)
  await button(page,'本章目录').click()
  await page.locator('.mobile-outline a[href="#/topic/polar"]').click()
  await visible(page.locator('[data-topic=polar] .worked-summary'))
  assert.equal(await page.locator('.insight-check').count(),1)
  assert.equal(await page.locator('.example-block').count(),1)
  await page.goBack()
  await visible(page.locator('[data-topic=order] .worked-summary'))
  await page.reload()
  await visible(button(page,'已读'))
  assert.equal(await memo.inputValue(),sentence)
  await button(page.locator('header'),'数一').click()
  await page.waitForURL(/#\/$/)
  await go('topic/order')
  await visible(memo)
  assert.equal(await memo.inputValue(),'')
  await visible(button(page,'标为已读'))
  await visible(button(page.locator('.lesson-info'),'收藏'))
})

test('公式搜索、收藏、用法、遮挡自测与下一次复习',async t=>{
  const {page,go}=await room(t,browser,server.url)
  await page.clock.install({time:new Date('2026-11-21T01:00:00Z')})
  await go('formulas')
  await page.getByRole('searchbox').fill('等价无穷小')
  const card=page.locator('.formula-card').filter({has:page.locator('[href="#/formula/equivalent"]')})
  await visible(card)
  await button(card,'用法与易错点').click()
  await visible(card.locator('.formula-condition'))
  await button(card,'收藏').click()
  await visible(button(card,'取消收藏'))
  await button(page,'已收藏').click()
  assert.equal(await page.locator('.formula-card').count(),1)
  await card.locator('.formula-card-title').click()
  await link(page,'遮住公式自测').click()
  await button(page,'开始 1 张').click()
  await visible(button(page,'显示公式'))
  assert.equal(await page.locator('.flash-question .katex').count(),0)
  await page.keyboard.press('Space')
  await visible(page.locator('.flash-question .formula-condition'))
  await page.keyboard.press('1')
  await visible(page.locator('.flash-end'))
  await button(page,'返回选卡').click()
  await button(page,'到期').click()
  await visible(button(page,'当前条件没有卡片'))
  await page.clock.fastForward(601000)
  await page.reload()
  await button(page,'到期').click()
  await button(page,'开始 1 张').click()
  await button(page,'显示公式').click()
  await button(page,'记得 · 1 天').click()
  await visible(page.locator('.flash-end'))
  await page.clock.fastForward(86401000)
  await page.reload()
  await button(page,'到期').click()
  await button(page,'开始 1 张').click()
  await button(page,'显示公式').click()
  await visible(button(page,'记得 · 3 天'))
  await page.keyboard.press('2')
  await visible(page.locator('.flash-end'))
  await noOverflow(page)
})

test('数三应用指向指定页，数二读者能切换到适用卷种',{skip:!books},async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('topic/difference-force')
  await button(page,'切换卷种并阅读').click()
  await visible(page.locator('[data-topic=difference-force]'))
  await page.locator('.principle-head .original-entry').click()
  await visible(page.locator('.sheet-dialog [href="#/book/wu27/146"]'))
  await button(page,'下一张原页').click()
  await visible(page.locator('.sheet-dialog [href="#/book/wu27/147"]'))
  await page.keyboard.press('Escape')
  await go('topic/marginal')
  await page.locator('.principle-head .original-entry').click()
  await visible(page.locator('.sheet-dialog [href="#/book/wu27/83"]'))
  await button(page,'下一张原页').click()
  await visible(page.locator('.sheet-dialog [href="#/book/wu27/84"]'))
  await button(page,'返回阅读').click()
  await go('chapter/c13')
  await visible(page.locator('.side-links [href="#/book/wu27/146"]'))
})

test('从速查模式搜索到推导正文，展开定位但不覆盖阅读偏好',async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width:390,height:760}})
  await go('topic/equivalent')
  await button(page,'考前速查').click()
  assert.equal(await page.locator('.insight').count(),0)
  await page.keyboard.press('Control+k')
  const search=page.getByRole('combobox',{name:'搜索全部内容'})
  await search.fill('代换损失的那一项')
  const results=page.getByRole('listbox',{name:'搜索结果'})
  const result=results.getByRole('option').filter({hasText:'推导与追问'}).first()
  await visible(result)
  assert.match(await result.innerText(),/代换损失的那一项/)
  await search.press('Enter')
  await page.waitForURL(/equivalent\?section=why/)
  await visible(page.locator('.insight-check'))
  await page.waitForFunction(()=>{
    const y=document.querySelector('.insight')?.getBoundingClientRect().top
    return y>=0&&y<190
  })
  await button(page,'核对思路').click()
  await visible(page.locator('.insight-answer'))
  await button(page,'收起答案').click()
  assert.equal(await page.locator('.insight-answer').count(),0)
  await go('topic/block')
  await visible(page.locator('[data-topic=block] .formula-in-lesson'))
  assert.equal(await page.locator('.insight').count(),0)
  await button(page,'考点精读').click()
  await visible(page.locator('.insight-toggle'))
  assert.equal(await page.locator('.insight-body').count(),0)
  await page.locator('.insight-toggle').click()
  await visible(page.locator('.insight-check'))
  await noOverflow(page)
})
