import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,visible,noOverflow,local,books} from './browser.mjs'
let b,s
before(async()=>{b=await openBrowser();s=await openServer()})
after(async()=>{await b?.close();await s?.stop()})
for(const [path,selector,key,value,needs] of [
  ['practice?source=annual','input[placeholder="搜索题干、考点或年份"]','q','2025-17',local],
  ['papers/solutions','input[placeholder^="题号、考点"]','q','2026-12',local],
  ['tables','input[placeholder^="搜索公式或用法"]','s','sincos',true],
  ['books/topics','input[placeholder="搜考点或题号"]','find','202617',books]
])test('筛选连续输入、退格和刷新 '+path,{skip:!needs},async t=>{
  const {page:p,go}=await room(t,b,s.url,{viewport:{width:383,height:805}})
  const field=p.locator(selector)
  await go(path)
  await visible(field)
  await field.pressSequentially(value,{delay:5})
  assert.equal(await field.inputValue(),value)
  await p.waitForURL(url=>new URLSearchParams(url.hash.split('?')[1]).get(key)===value)
  if(path.startsWith('practice'))await visible(p.locator('a.ql-heading[href="#/question/p2-2025-17"]'))
  await field.press('Backspace')
  await field.pressSequentially('8')
  const updated=value.slice(0,-1)+'8'
  await p.waitForURL(url=>new URLSearchParams(url.hash.split('?')[1]).get(key)===updated)
  await p.reload()
  await visible(field)
  assert.equal(await field.inputValue(),updated)
  await noOverflow(p)
})
