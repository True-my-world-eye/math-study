import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,visible,noOverflow} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer(true)})
after(async()=>{await browser?.close();await server?.stop()})

for(const width of [1366,360])test(width+' 宽度逐个打开三卷全部 82 个工具', {timeout:180000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width,height:840}})
  const seen=new Set()
  const errors=[]
  for(const [num,count] of [['二',48],['一',79],['三',69]]){
    await go('labs')
    await visible(page.locator('.tool-grid').first())
    if(num!=='二'){
      await button(page.locator('header'),'数'+num).click()
      await page.waitForURL(/#\/$/)
      await go('labs')
      await visible(page.locator('.tool-grid').first())
    }
    await noOverflow(page)
    const tools=await page.locator('.tool-target').evaluateAll(els=>els.map(a=>({path:a.getAttribute('href').slice(2),title:a.querySelector('h3').innerText})))
    assert.equal(tools.length,count)
    for(const {path,title} of tools){
      if(seen.has(path))continue
      seen.add(path)
      try{
        await go(path)
        await visible(page.getByRole('heading',{level:1,name:title,exact:true}))
        await visible(page.locator(path==='lab/product'?'.cell-product':'.lab-measures').first())
        await noOverflow(page)
        assert.equal(await page.locator('.lab-error').count(),0)
        if(width===360){
          await button(page,'临时自测').click()
          const quiz=page.getByRole('dialog')
          await visible(quiz.locator('.quiz-prompt'))
          const first=await quiz.locator('.quiz-body').innerText()
          await button(quiz,'核对答案').click()
          await visible(quiz.locator('.checked-copy'))
          await noOverflow(page)
          assert.equal(await quiz.evaluate(d=>d.scrollWidth>d.clientWidth+1),false,'自测对话框溢出 '+path)
          await button(quiz,'再来一题').click()
          assert.notEqual(first,await quiz.locator('.quiz-body').innerText())
          await button(quiz,'结束自测').click()
        }
        const slider=page.getByRole('slider').first()
        if(await slider.count()){
          await slider.press('End')
          await noOverflow(page)
          await slider.press('Home')
          await noOverflow(page)
          await button(page,'重置').click()
        }else if(await page.locator('.calc-fields').count()){
          await page.locator('.calc-fields input').first().fill('')
          await visible(page.locator('.lab-error'))
          await button(page,'重置').click()
          await visible(page.locator('.lab-measures'))
          await page.locator('.calc-layout button.pill').first().click()
          await noOverflow(page)
          await visible(page.locator('.lab-measures'))
        }
      }catch(e){await page.keyboard.press("Escape");errors.push(path+' '+e.message.slice(0,280))}
    }
  }
  assert.equal(seen.size,82)
  assert.deepEqual(errors,[])
})
test('触控拖动切片、切回预设并跳转练习',async t=>{
  const {page,go,context}=await room(t,browser,server.url,{viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await go('lab/order')
  const svg=page.locator('.lab-stage svg.plot')
  await visible(svg)
  const source=await page.locator('.lab-measures').innerText()
  const {x,y,width,height}=await svg.boundingBox()
  const session=await context.newCDPSession(page)
  for(const [type,touchPoints] of [['touchStart',[{x:x+.45*width,y:y+.5*height}]],['touchMove',[{x:x+.69*width,y:y+.22*height}]],['touchEnd',[]]])
    await session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await session.detach()
  assert.notEqual(source,await page.locator('.lab-measures').innerText())
  await button(page,'横切最长').click()
  assert.match(await page.locator('.lab-measures').innerText(),/0.25 → 0.5/)
  await button(page,'练 3 题').click()
  await page.waitForURL(/#\/run\//)
  await visible(page.locator('.session'))
})
test('矩阵输入和分步结果相符',async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('lab/matrix')
  await button(page,'批量输入').click()
  await page.getByLabel('A 批量输入').fill('1 2 3\n2 4 6')
  await button(page,'填入矩阵').click()
  await visible(page.locator('.matrix-analysis').getByText('无穷多解',{exact:true}))
  await button(page,'最后一步').click()
  await button(page,'单位阵 I').click()
  await noOverflow(page)
  await page.getByLabel('b 第 2 行').fill('7')
  await visible(page.locator('.matrix-analysis').getByText('无解',{exact:true}))
  await page.getByLabel('A 第 1 行第 1 列').fill('1/0')
  await visible(page.locator('.lab-error'))
  await button(page,'重置').click()
  await visible(page.locator('.matrix-analysis').getByText('唯一解',{exact:true}))
  await go('lab/product')
  await button(page,'第 2 行第 2 列的推导').click()
  await noOverflow(page)
  await go('lab/integral')
  await button(page,'内部奇点').click()
  await visible(page.locator('.lab-error'))
  await button(page,'圆周率').click()
  await visible(page.locator('.lab-measures'))
  assert.match(await page.locator('.lab-measures').innerText(),/3.1415926/)
})

async function checkCanvas(canvas){
  return await canvas.evaluate(async c=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let painted=0,stamp=0
    for(let i=0;i<data.length;i+=16){
      if(data[i+3]===0)continue
      painted++
      stamp=(Math.imul(stamp,33)+data[i]+data[i+1]*13+data[i+2]*71+i)>>>0
    }
    return {painted,stamp,width:c.width,height:c.height}
  })
}
test('空间实验可用手指和键盘旋转，截面图可拖动，分段积分同步',async t=>{
  const {page,go,context}=await room(t,browser,server.url,{viewport:{width:375,height:800},isMobile:true,hasTouch:true})
  await go('lab/solid')
  const canvas=page.locator('.space-stage canvas')
  await visible(canvas)
  await canvas.scrollIntoViewIfNeeded()
  const before=await checkCanvas(canvas)
  assert.ok(before.painted>700)
  assert.equal(await page.locator('.space-steps button').count(),3)
  assert.match(await page.locator('.space-derivation>.math-block annotation').textContent(),/frac\{4\}\{27\}/)
  const session=await context.newCDPSession(page)
  async function touch(el,from,to){
    await el.evaluate(v=>v.scrollIntoView({block:'center'}))
    const box=await el.boundingBox()
    const point=([u,v])=>[{x:box.x+u*box.width,y:box.y+v*box.height}]
    for(const [type,touchPoints] of [['touchStart',point(from)],['touchMove',point(to)],['touchEnd',[]]])
      await session.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  await touch(canvas,[.6,.45],[.22,.69])
  await page.waitForFunction(n=>document.querySelector('.space-stage canvas').width===n,before.width)
  assert.notEqual((await checkCanvas(canvas)).stamp,before.stamp)
  await canvas.press('Home')
  assert.equal((await checkCanvas(canvas)).stamp,before.stamp)
  await canvas.press('ArrowRight')
  assert.notEqual((await checkCanvas(canvas)).stamp,before.stamp)
  await button(page,'初始视角').click()
  await button(page,'放大图形').click()
  assert.ok((await checkCanvas(canvas)).height>before.height)
  await button(page,'缩小图形').click()
  const mini=page.locator('.washer-chart')
  await touch(mini,[.28,.55],[.14,.27])
  await session.detach()
  await page.waitForFunction(()=>document.querySelectorAll('.space-steps button').length===2)
  assert.match(await mini.textContent(),/圆环截面/)
  await button(page,'重置').click()
  await page.locator('.space-steps button').last().click()
  assert.match(await page.locator('.scene-reading').innerText(),/上端比下端/)
  await button(page,'转轴在底边').click()
  assert.equal(await page.locator('.space-steps button').count(),1)
  assert.equal(await page.getByRole('slider',{name:'转轴高度'}).inputValue(),'0')
  await button(page,'完整外形').click()
  await noOverflow(page)
})

test('六个空间模型的预设、观察方式及窄屏图形', {timeout:90000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width:320,height:740}})
  await go('labs?type=space')
  await visible(page.locator('.scene-preview').first())
  await button(page.locator('header'),'数一').click()
  await page.waitForURL(/#\/$/)
  await go('labs?type=space')
  await visible(page.locator('.scene-preview').first())
  await noOverflow(page)
  const tools=await page.locator('.tool-target').evaluateAll(els=>els.map(el=>el.getAttribute('href').slice(2)))
  assert.equal(tools.length,6)
  for(const path of tools){
    await go(path)
    const canvas=page.locator('.space-stage canvas')
    await visible(canvas)
    const data=await checkCanvas(canvas)
    assert.ok(data.painted>300,path+' 主图空白')
    const ideas=new Set()
    for(const btn of await page.locator('.plot-presets button').all()){
      await btn.click()
      await noOverflow(page)
      ideas.add(await page.locator('.lab-measures').innerText())
    }
    assert.ok(ideas.size>=3,path)
    await button(page,'重置').click()
    for(const btn of await page.getByRole('group',{name:'观察方式'}).getByRole('button').all()){
      await btn.click()
      assert.equal(await btn.getAttribute('aria-pressed'),'true')
      await noOverflow(page)
      assert.ok((await checkCanvas(canvas)).painted>300,path)
    }
    await page.getByRole('link',{name:'回到讲义'}).click()
    await visible(page.locator('.lesson-paper'))
    assert.ok(await page.locator('[href="#/'+path+'"]').count()>0,path+' 讲义缺工具回链')
  }
})
