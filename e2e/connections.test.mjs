import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openBrowser,openServer,room,button,link,visible,noOverflow,local} from './browser.mjs'

let browser,server,portable
before(async()=>{browser=await openBrowser();server=await openServer();portable=await openServer(true)})
after(async()=>{await browser?.close();await server?.stop();await portable?.stop()})
const open=async(t,n,width=320,publicOnly=false)=>{
  const r=await room(t,browser,publicOnly?portable.url:server.url,{viewport:{width,height:852},serviceWorkers:'block'})
  await r.page.addInitScript(track=>{localStorage.setItem('room:track',String(track));localStorage.setItem('room:font','21')},n)
  return r
}
const press=(p,k)=>button(p,k).click()
const select=(p,k)=>link(p,k).click()
const current=(p,to,from)=>p.locator('.map-case[data-to="'+to+'"]'+(from?'[data-from="'+from+'"]':''))
test('跨级往返、预备课、目标筛选、讲义与辨析相通',async t=>{
  const {page:p,go}=await open(t,2,360,true)
  await go('study')
  await select(p,'先修地图')
  await visible(current(p,'equivalent','small-order'))
  await press(p,'换个目标')
  const dialog=p.getByRole('dialog')
  await visible(dialog)
  assert.equal(await dialog.getByRole('button',{name:'概率统计'}).count(),0)
  await press(dialog,'线性代数')
  await dialog.locator('input').fill('特征值')
  await noOverflow(p)
  await dialog.locator('a[href$="goal=eigen"]').click()
  await visible(current(p,'eigen','null-basis'))
  await select(p,'继续往前查')
  await visible(current(p,'null-basis','system-rank'))
  await select(p,'继续往前查')
  await p.locator('.map-node[href$="pick=rank"]').click()
  await visible(current(p,'system-rank','rank'))
  await press(p,'核对推导')
  await visible(p.locator('.map-derivation'))
  await noOverflow(p)
  await p.reload()
  await visible(current(p,'system-rank','rank'))
  assert.equal(await p.locator('.map-derivation').count(),0)
  await select(p,'退回一层')
  await visible(current(p,'null-basis','system-rank'))
  await p.locator('.map-trail a').first().click()
  await visible(current(p,'eigen','null-basis'))
  await p.locator('.map-order summary').click()
  await noOverflow(p)
  await p.locator('.map-order a[href*="via="][href$="mat-multiply"]').first().click()
  await visible(current(p,'mat-multiply','pre-poly'))
  await press(p,'核对推导')
  await noOverflow(p)
  await select(p,'读预备课')
  await visible(p.locator('.bridge-example'))
  await go('study/map?goal=hospital&pick=derivative')
  await select(p,'测测基础')
  await press(p,'比较三个选项')
  await visible(p.locator('.check-record'))
  await go('study/map?goal=hospital&pick=derivative')
  await visible(p.locator('.map-node.selected').filter({hasText:'辨析需回看'}))
  await select(p,'读当前考点')
  await select(p,'先修地图')
  await visible(current(p,'hospital'))
})
for(const [n,k,s] of [[1,'empirical','数三'],[2,'test-variance','数一'],[3,'gauss','数一']]){
  test('数'+n+' 卷外考点需明确切换 '+k,async t=>{
    const {page:p,go}=await open(t,n,815)
    await go('study/map?goal='+k)
    await visible(button(p,'切换到'+s))
    assert.equal(await p.locator('.map-case').count(),0)
    await press(p,'切换到'+s)
    await visible(current(p,k))
    await press(p,'换个目标')
    await press(p.getByRole('dialog'),'概率统计')
    await noOverflow(p)
    await p.keyboard.press('Escape')
    await press(p,'核对推导')
    await noOverflow(p)
  })
}
test('讲解进入地图保留回题入口，另一卷开考的同题即时隐藏入口',{skip:!local},async t=>{
  const {page:p,context,url,go}=await open(t,2,320)
  await go('question/p2-2026-19?view=guide')
  const visit=async()=>{
    await p.locator('.revisit summary').click()
    await select(p,'回查先修知识')
    await visible(current(p,'hessian'))
    await select(p,'继续往前查')
    await visible(p.locator('.map-trail'))
    await visible(p.locator('.map-return'))
    await noOverflow(p)
  }
  await visit()
  await p.locator('.map-return').click()
  await visible(p.locator('.walkthrough'))
  assert.ok(p.url().endsWith('question/p2-2026-19?view=guide'))
  await visit()
  const other=await context.newPage()
  await other.goto(url+'/#/same/m1.1.custom.0.p1-2026-17~10')
  await press(other,'切换到数一')
  await press(other,'独立作答')
  await visible(other.locator('.session-heading'))
  await p.locator('.map-return').waitFor({state:'detached'})
  await visible(p.locator('.map-case'))
  assert.equal(await p.locator('a[href*="p2-2026-19"]').count(),0)
})
test('全部先修例题能在便携版打开并展开推导，320 像素最大字号',{timeout:240000},async t=>{
  const all=JSON.parse(readFileSync('.generated/connections.json','utf8'))
  const topics=JSON.parse(readFileSync('.generated/topics.json','utf8'))
  let count=0
  for(const n of [1,2,3]){
    const {page:p,go}=await open(t,n,320,true)
    for(const {id,scope} of topics.filter(v=>v.scope[0]===String(n))){
      if(!process.env.MATH_ALL_COPIES&&!['test-variance','empirical','spectral','elasticity','gauss','event','domain'].includes(id))continue
      for(const {from} of all[id]){
        await go('study/map?goal='+id+'&pick='+from)
        await visible(current(p,id,from))
        assert.equal(await p.locator('.map-derivation').count(),0)
        await p.locator('.map-example button').evaluate(b=>b.click())
        await visible(p.locator('.map-derivation'))
        assert.ok((await p.locator('.map-derivation').textContent()).length>6,id+' '+from+' '+scope)
        await noOverflow(p)
        count++
      }
    }
  }
  if(process.env.MATH_ALL_COPIES)assert.equal(count,402)
})
