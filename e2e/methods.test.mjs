import {before,after,test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,link,visible,noOverflow,local} from './browser.mjs'
const {units,questions}=JSON.parse(readFileSync('.generated/methods.json','utf8'))
const index=new Map(questions.map(q=>[q.id,q]))
let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})

for(const width of [1440,320])test(width+' 专题、关联考点与全部解答题题面',{timeout:150000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width,height:826}})
  if(width===320)await page.addInitScript(()=>localStorage.setItem('room:font','21'))
  const seen=new Set()
  for(const [n,k] of [['二',2],['一',1],['三',3]]){
    await go('methods')
    await visible(page.locator('.method-card').first())
    if(k!==2){
      await button(page.locator('header'),'数'+n).click()
      await page.waitForURL(/#\/$/)
      await go('methods')
      await visible(page.locator('.method-card').first())
    }
    const paths=await page.locator('.method-card').evaluateAll(a=>a.map(x=>x.hash.split('/').at(-1)))
    assert.deepEqual(paths,units.filter(m=>m.scope.includes(String(k))).map(m=>m.id))
    await noOverflow(page)
    for(const id of paths){
      if(seen.has(id))continue
      seen.add(id)
      const m=units.find(v=>v.id===id)
      await go('methods/'+id)
      await visible(page.getByRole('heading',{name:m.title,exact:true}).first())
      assert.equal(await page.locator('.method-exercise').count(),3)
      assert.deepEqual(await page.locator('.method-exercise h3 a').evaluateAll(a=>a.map(x=>x.innerText)),m.items.map(id=>index.get(id).focus.title))
      assert.deepEqual(await page.locator('.method-page aside a[href^="#/topic/"]').evaluateAll(a=>a.map(x=>x.hash.split('/').at(-1))),m.topics)
      await noOverflow(page)
      assert.deepEqual(await page.locator('.method-page').evaluate(el=>[...el.querySelectorAll('.method-guide p,.method-guide li,.method-exercise p,.method-exercise,.method-title,.side-links')].filter(p=>p.scrollWidth>p.clientWidth+2).map(p=>p.className)),[],id)
    }
  }
  assert.equal(seen.size,78)
})

test('专题题册和评分细则逐页排版，全部 234 题均无越界',{timeout:160000},async t=>{
  const {page,go}=await room(t,browser,server.url)
  const issues=[]
  for(const n of [1,3]){
    await go('study')
    await visible(page.locator('.topic-cloud a').first())
    await button(page.locator('header'),n===1?'数一':'数三').click()
    await page.waitForURL(/#\/$/)
    for(const m of units.filter(m=>m.scope[0]===String(n))){
      for(const mode of ['paper','answers']){
        await go('print/method-'+m.id+'/'+mode)
        await visible(page.locator('.print-pages:not(.not-ready) .pr-intro h1').filter({hasText:m.title}))
        const state=await page.locator('.print-pages').evaluate(el=>{
          const all=sel=>[...el.querySelectorAll(sel)]
          const overflow=all('.math-inline,.math-block,.solution-steps p,.pr-question,.question-text,.pr-item-head').filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.outerHTML.slice(0,75))
          const tall=all('.pr-body').filter(e=>e.getBoundingClientRect().bottom>e.nextElementSibling.getBoundingClientRect().top+1).length
          return {overflow,tall,credits:all('.method-credit').length,questions:all('.pr-question').length,tiny:all('.pr-block').filter(e=>e.style.transform&&Number(e.style.transform.slice(6,-1))<.91).length}
        })
        if(state.overflow.length||state.tall||state.tiny)issues.push([m.id,mode,state])
        assert.equal(state.questions,3)
        if(mode==='paper'){
          const spaces=await page.locator('.print-pages .pr-method-space.writing').evaluateAll(nodes=>nodes.map(n=>n.offsetHeight))
          assert.equal(spaces.length,3,m.id+' 题下应有独立答题区')
          assert.ok(Math.min(...spaces)>65,m.id+' 每道题下留有演算空间')
        }
        assert.equal(state.credits,mode==='answers'?m.items.reduce((s,id)=>s+index.get(id).steps.length,0):0)
        if(m.id==='c01'&&mode==='answers'){
          const file=await page.pdf({preferCSSPageSize:true})
          assert.ok(file.length>10000)
          const count=(file.toString('latin1').match(/\/Type\s*\/Page\b/g)??[]).length
          assert.equal(count,await page.locator('.print-page').count())
        }
      }
    }
  }
  assert.deepEqual(issues,[])
})

test('专题检索、连练、建议分值、分项自评与复习进度',async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('study')
  await link(page,'大题专题').click()
  const filter=page.getByRole('searchbox',{name:'搜索专题、考点或题干'})
  await filter.fill('五阶匹配')
  const c=page.locator('.method-card')
  await visible(c.first())
  assert.equal(await c.count(),1)
  await c.click()
  await visible(page.locator('.method-exercise[data-stage="2"]'))
  await link(page,'打印本组').click()
  await visible(page.locator('.print-pages:not(.not-ready) .pr-intro h1'))
  await link(page,'返回专题').click()
  await button(page.locator('.page-head'),'三题连练').click()
  await button(page,'思路提示').click()
  await visible(page.locator('.hint-body'))
  const q=index.get('m-c01-1')
  await page.getByLabel('已在纸上作答，稍后自评').click()
  await visible(page.locator('.question-response input[type="checkbox"]:checked'))
  await button(page,'核对本题').click()
  await visible(page.locator('.grade-box'))
  const weights=q.focus.credits
  assert.deepEqual(await page.locator('.method-credit').allTextContents(),weights.map(n=>'建议 '+n+' 分'))
  const step=page.locator('.scoring-steps select')
  for(const [j,max] of weights.entries())await step.nth(j).selectOption(String(max-(j===1?1:0)))
  assert.equal(await page.getByLabel('本题得分').inputValue(),'11')
  await button(page,'方法不熟').click()
  await button(page,'确认分数').click()
  await visible(page.locator('.grade-score'))
  await page.reload()
  await visible(page.locator('.method-credit.partial'))
  assert.equal(await page.locator('.method-credit.partial').count(),1)
  await page.locator('.source-line a[href="#/methods/c01"]').click()
  await visible(link(page,'继续作答'))
  await visible(button(page,'只练未做的 2 题'))
  await visible(button(page,'重练 1 道错题'))
  await go('methods?status=retry')
  await visible(page.locator('.method-card').first())
  assert.equal(await page.locator('.method-card').count(),1)
  await link(page,'按题目筛选').click()
  await visible(page.locator('.q-link').first())
  const kind=page.getByLabel('题型',{exact:true})
  assert.equal(await kind.isEnabled(),false)
  assert.equal(await kind.inputValue(),'written')
  await page.getByLabel('题目来源').selectOption('basic')
  await visible(page.locator('.bank-head').getByText('共 453 题',{exact:true}))
  assert.equal(await kind.inputValue(),'')
  assert.equal(await kind.isEnabled(),true)
  await go('topic/taylor-limit')
  await visible(page.locator('.method-links a[href="#/methods/c01"]'))
  await go('chapter/c01')
  await visible(page.locator('.method-links a[href="#/methods/c01"]'))
  await go('methods/c01')
  await link(page,'继续作答').click()
  await visible(page.locator('.grade-score'))
  await button(page,'调整分数').click()
  await button(page,'满分').click()
  await button(page,'确认分数').click()
  await visible(page.locator('.grade-score .mint'))
  await noOverflow(page)
})

test('保留年份不会从大题专题泄漏',{skip:!local},async t=>{
  const {page,go}=await room(t,browser,server.url)
  await go('methods/c01')
  const links=page.locator('.method-annual .ql-heading')
  await visible(links.first())
  const id=(await links.first().getAttribute('href')).split('/').at(-1),year=id.split('-')[1]
  await go('paper/'+year)
  await button(page,year+' 数二 · 保留本卷').first().click()
  await button(page.getByRole('dialog'),'保留本卷').click()
  await visible(button(page,year+' 数二 · 解除保留').first())
  await go('methods/c01')
  await visible(links.first())
  assert.ok((await links.evaluateAll(a=>a.map(x=>x.hash))).every(h=>!h.includes(year)))
})
