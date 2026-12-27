import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,visible,noOverflow,local,books,button,link} from './browser.mjs'

let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})

const routes=['','path','course','resources','custom','mine','mine?new=1','handouts','study','study/today','study/figures','study/checks','chapter/c06','scope','topic/volume','formulas','formula/volume','flash','practice','mock','build','papers',
  'books','review','saved','records','settings','sources','labs','tables','methods','methods/c21','practice?source=method',
  ...(local?['paper/2026','paper/1988','question/p1-2027-22','practice?source=old','papers/distribution','papers/solutions','papers/solutions?view=pairs','papers/compare/exchange-gap']:[]),
  ...(books?['drill']:[])]
for(const [width,height] of [[320,780],[768,1024],[1090,720],[1536,864]])test('跨页面检查、直接打开与导航 '+width,async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width,height}})
  await page.addInitScript(()=>location.protocol==='http:'&&localStorage.setItem('room:track','1'))
  const errors=[]
  for(const r of routes){
    await page.goto('about:blank')
    await go(r)
    await page.locator('#content h1').first().waitFor({state:'attached'}).catch(cause=>{throw Error('未载入主标题 '+r,{cause})})
    await page.waitForFunction(()=>!document.querySelector('.loading'))
    try{await noOverflow(page)}catch(error){
      const wide=await page.evaluate(()=>[...document.querySelectorAll('#content *')].filter(e=>e.getBoundingClientRect().right>window.innerWidth).slice(0,4).map(e=>e.tagName+'.'+e.className))
      errors.push([r,error.actual,wide])
    }
  }
  assert.deepEqual(errors,[])
  const small=await button(page,'导航菜单').isVisible()
  if(small)await button(page,'导航菜单').click()
  const nav=page.locator(small?'.mobile-menu':'.primary-nav')
  await visible(nav)
  await link(nav,'首页').click()
  await visible(page.locator('.global-query'))
  if(small)assert.equal(await nav.count(),0)
  await button(page,'切换浅色').click()
  await page.reload()
  await visible(button(page,'切换深色'))
  await noOverflow(page)
})
