import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openBrowser,openServer,room,button,link,visible,noOverflow,pixels,books} from './browser.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../.local/site/books/'+name+'.json',import.meta.url),'utf8'))
const catalog=books?read('catalog'):[]
const ready=catalog.some(v=>v.id==='j3q')
let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})

async function choose(page,t){
  const group=page.locator('header .tracks')
  const b=button(group,'数'+'零一二三'[t])
  await visible(b)
  if(await b.getAttribute('aria-pressed')!=='true'){
    await b.click()
    await page.waitForURL(/#\/$/)
    await visible(group.getByRole('button',{name:'数'+'零一二三'[t],pressed:true}))
  }
}
const desktop={width:1440,height:850},phone={width:320,height:816}
for(const viewport of [desktop,phone])test('跨册连练、分科自测、共享题干、笔记和题图还原 '+viewport.width,{skip:!ready,timeout:100000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport,serviceWorkers:'block'})
  await go('books')
  await visible(page.locator('.tag-gateway'))
  await noOverflow(page)
  for(const [n,id,no,next] of [[2,'drill',460,'j2l'],[1,'j1l',510,'j1p'],[3,'j3q',425,'j3q']]){
    await choose(page,n)
    await go('books')
    await link(page,'单题练习').click()
    await visible(page.locator('.drill-summary'))
    await noOverflow(page)
    const parts=page.locator('[aria-label="选择分册"] button')
    assert.equal(await parts.count(),n===2?2:3)
    let sum=0
    for(const b of await parts.all()){
      await b.click()
      await visible(b)
      await page.waitForFunction(label=>document.querySelector('[aria-label="选择分册"] [aria-pressed=true]')?.textContent===label,await b.textContent())
      sum+=await page.locator('.exercise-numbers a').count()
      if(n===3){
        assert.equal(await page.locator('.quiz-pairs a[href*="j3a/"]').count(),2)
        assert.equal(await page.locator('.quiz-pairs a[href*="j3q/"]').count(),2)
      }
      await noOverflow(page)
    }
    assert.equal(sum,660)
    await page.getByRole('spinbutton',{name:'输入习题号'}).fill(String(no))
    await button(page,'按号打开').click()
    await page.waitForURL('**/#/drill/'+id+'-'+no)
    await pixels(page,'.snippet img[src*="/'+id+'/"]')
    assert.equal(await page.locator('#single-explainer img').count(),0)
    await visible(button(page,viewport===phone?'还原留白':'收窄留白'))
    await button(page,'放大题目').click()
    await visible(button(page,'还原题目'))
    await button(page,'恢复原始大小').click()
    await button(page,'考点提示').click()
    await visible(page.locator('.book-hints'))
    await noOverflow(page)
    await button(page,'查看解析').click()
    await pixels(page,'#single-explainer img')
    await noOverflow(page)
    await link(page,'下一题').click()
    const path='drill/'+next+'-'+(no+1)
    await page.waitForURL('**/#/'+path)
    await pixels(page,'.snippet img[src*="/'+next+'/"]')
    assert.equal(await page.locator('#single-explainer img').count(),0)
    await button(page,'标为已练').click()
    await visible(button(page,'已练'))
    await button(page.locator('.single-head'),'收藏').click()
    await visible(button(page.locator('.single-head'),'取消收藏'))
    const memo=page.locator('.memo:visible textarea')
    await memo.fill('跨册第'+(no+1)+'题')
    await visible(page.locator('.memo:visible').getByText('已保存到本机',{exact:true}))
    await button(page,'查看解析').click()
    const answer=n===3?'j3a':next
    await pixels(page,'#single-explainer img[src*="/'+answer+'/"]')
    await page.locator('#single-explainer .snippet a').first().click()
    await pixels(page,'.page-inner img[src*="/'+answer+'/"]')
    await visible(button(page.locator('.drill-bar'),'已练'))
    await link(page,'回题目').click()
    await pixels(page,'.page-inner img[src*="/'+next+'/"]')
    await visible(page.locator('.position-mark'))
    await page.locator('.active-exercise a[title="单题练习"]').click()
    await page.waitForURL('**/#/'+path)
    await page.reload()
    await visible(button(page,'已练'))
    assert.equal(await memo.inputValue(),'跨册第'+(no+1)+'题')
    await go('saved')
    await page.locator('.saved-heading[href="#/'+path+'"]').click()
    await visible(button(page,'已练'))
    await noOverflow(page)
    if(n===1){
      await go('drill/j1p-535')
      await pixels(page,'.shared-stem img')
      await pixels(page,'.single-content>.snippet img')
      await visible(link(page,'去做前题'))
      await button(page,'查看解析').click()
      await pixels(page,'#single-explainer img')
      await noOverflow(page)
    }
  }
})

test('按主考和书目筛选，未练组切换到下一题，提示与解析分开',{skip:!ready},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:phone,serviceWorkers:'block'})
  await go('books/topics')
  await visible(page.locator('.practice-output'))
  await page.locator('[aria-label="指定知识点"]').selectOption('equivalent')
  await page.locator('[aria-label="教材和篇目"]').selectOption('j')
  await button(page.locator('[aria-label="练习状态"]'),'未练').click()
  await page.locator('.main-only input').check()
  await page.waitForURL(/main=1/)
  await noOverflow(page)
  const hrefs=await page.locator('.exercise-intro').evaluateAll(list=>list.map(v=>v.href))
  assert.ok(hrefs.length>1)
  assert.ok(hrefs.every(v=>v.includes('#/drill/drill-')&&v.includes('main=1')))
  await link(page,'开始练习').click()
  await page.waitForURL(hrefs[0])
  await button(page,'考点提示').click()
  await page.locator('.hint-body summary').click()
  await visible(page.locator('.hint-body details .katex').first())
  assert.equal(await page.locator('#single-explainer img').count(),0)
  await visible(page.locator('.hint-transfer a[href*="/question/"]').first())
  await button(page,'标为已练').click()
  await visible(button(page,'已练'))
  await noOverflow(page)
  await link(page,'下一题').click()
  await page.waitForURL(hrefs[1])
  await link(page,'返回筛选结果').click()
  await visible(page.locator('.practice-output'))
  assert.equal(await page.locator('.exercise-intro').first().evaluate(v=>v.href),hrefs[1])
  await button(page,'清空筛选').click()
  await link(page,'下一页').click()
  await page.waitForURL(/page=2/)
  await page.locator('.exercise-intro').first().click()
  await link(page,'考点题单').click()
  await page.waitForURL(/page=2/)
  await noOverflow(page)
})

test('分册索引加载失败时仍能查原页和重试。关联表缺失时保留原来的题号表',{skip:!ready},async t=>{
  const {page,go}=await room(t,browser,server.url,{serviceWorkers:'block'})
  await page.route('**/j2l/windows.json',r=>r.abort(),{times:1})
  await go('drill/j2l-660')
  await visible(link(page,'查看原页'))
  await button(page,'重试').click()
  await pixels(page,'.snippet img')
  await page.route('**/books/topics.json',r=>r.abort())
  await page.reload()
  await pixels(page,'.snippet img')
  assert.equal(await button(page,'考点提示').count(),0)
  await button(page,'查看解析').click()
  await pixels(page,'#single-explainer img')
  await go('books/topics')
  await visible(page.getByText('本机未加载教材考点索引',{exact:true}))
  await noOverflow(page)
})

test('浏览器逐页解码两套习题图片，核对每道原题和解析切片的实际宽高',{skip:!ready||process.env.MATH_ALL_COPIES!=='1',timeout:900000},async t=>{
  const {page,go}=await room(t,browser,server.url,{serviceWorkers:'block'})
  await go('books')
  await visible(page.locator('.tag-gateway'))
  const pending=[]
  let questions=0,answers=0,windows=0
  for(const {id,count,hash} of catalog.filter(b=>/^(?:drill|j[123][clpqa]|z[123][qa])$/.test(b.id))){
    const table=read(id+'/windows')
    assert.equal(table.hash,hash)
    const pages=new Map()
    for(const [key,entries] of Object.entries(table.clips)){
      if(key==='a'||/^z[123]a$/.test(id))answers+=entries.length
      else questions+=entries.length
      for(const row of entries)for(const c of row){
        assert.ok(c[0]<=count)
        if(!pages.has(c[0]))pages.set(c[0],[])
        pages.get(c[0]).push(c)
        windows++
      }
    }
    for(const [n,rows] of pages)pending.push(['/local/books/'+id+'/'+n+'.webp',rows])
  }
  assert.equal(questions,5387)
  assert.equal(answers,5387)
  let total=0
  for(let j=0;j<pending.length;j+=40){
    total+=await page.evaluate(async queue=>{
      let n=0
      async function work(){
        while(queue.length){
          const [url,clips]=queue.shift()
          const response=await fetch(url)
          if(!response.ok)throw Error(url)
          const bitmap=await createImageBitmap(await response.blob())
          try{
            for(const [,l,t,r,b,w,h] of clips){
              if(bitmap.width!==w||bitmap.height!==h||l<0||l>=r||r>w||t<0||t>=b||b>h)throw Error(url+' 尺寸或坐标有误')
              n++
            }
          }finally{bitmap.close()}
        }
      }
      await Promise.all([work(),work(),work()])
      return n
    },pending.slice(j,j+40))
  }
  assert.equal(total,windows)
  t.diagnostic(questions+' 题，'+answers+' 份解析，'+total+' 个切片，'+pending.length+' 张原页')
})

test('数一的教材未收录考点仍有基础题与分步专题，不混入其他卷种',{skip:!ready},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:phone})
  await go('books/topics')
  await choose(page,1)
  for(const [id,method] of [['taylor-two','c41'],['taylor-series','c43'],['ci-difference','p16'],['ci-variance','p17'],['test-variance','p18']]){
    await go('books/topics')
    const select=page.getByLabel('指定知识点')
    await visible(select)
    await select.selectOption(id)
    await visible(page.locator('.method-links a[href="#/methods/'+method+'"]'))
    await visible(page.locator('.empty a[href="#/topic/'+id+'"]'))
    assert.equal(await select.inputValue(),id)
    assert.equal(await page.locator('.practice-item').count(),0)
    await noOverflow(page)
    await link(page,'练本考点基础题').click()
    await visible(page.locator('.q-link').first())
    assert.equal(await page.locator('.q-link').count(),3)
  }
  await choose(page,2)
  await go('books/topics?topic=ci-difference')
  await visible(page.getByText('当前卷种没有这个知识点'))
  assert.equal(await page.locator('.method-links').count(),0)
})
