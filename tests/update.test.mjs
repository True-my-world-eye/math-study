import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile,mkdir,mkdtemp,realpath,unlink,rmdir} from 'node:fs/promises'
import {dirname,join,relative,resolve,sep} from 'node:path'
import {openBrowser,openServer,room,button,visible,noOverflow,root} from '../e2e/browser.mjs'
import {appFile,coreWorker} from '../scripts/core-cache.mjs'

const release=resolve(root,'dist')
const previous=process.env.MATH_PREVIOUS_DIST
const version=sw=>sw.match(/const CORE='(study-math-core-[\da-f]+)'/)[1]

// Isolate browser data and stage the update in a fresh, private folder.
test('从已有离线版本更新，沿用笔记与单题草稿，随后断网重开',async t=>{
  const parent=await realpath(join(root,'.generated'))
  const base=await mkdtemp(join(parent,'应用更新验收-'))
  const made=new Set()
  let server,browser
  t.after(async()=>{
    await browser?.close()
    await server?.stop()
    assert.equal(dirname(await realpath(base)),parent)
    assert.match(relative(parent,base),/^应用更新验收-\w+$/)
    for(const f of made)await unlink(f)
    for(const d of ['dist/assets','dist','scripts',''])await rmdir(join(base,d))
  })
  for(const d of ['dist','dist/assets','scripts'])await mkdir(join(base,d))
  async function put(path,bytes){
    const dest=resolve(base,path)
    assert.ok(dest.startsWith(base+sep))
    await writeFile(dest,bytes,{flag:made.has(dest)?'w':'wx'})
    made.add(dest)
  }
  await put('scripts/serve.mjs',await readFile(join(root,'scripts/serve.mjs')))
  async function stage(path,variant=false){
    const assets=new Map()
    for(const item of await readdir(path,{recursive:true,withFileTypes:true})){
      if(!item.isFile())continue
      const file=join(item.parentPath,item.name)
      const name=relative(path,file).split(sep).join('/')
      if(!appFile(name))continue
      const bytes=await readFile(file)
      const content=variant&&name==='index.html'?Buffer.concat([bytes,Buffer.from('\n<!-- update fixture -->\n')]):bytes
      assets.set(name,content)
      await put('dist/'+name,content)
    }
    const sw=variant?await coreWorker(assets):await readFile(join(path,'sw.js'),'utf8')
    await put('dist/sw.js',sw)
    return version(sw)
  }
  const old=await stage(previous?resolve(previous):release,!previous)
  server=await openServer(true,base)
  browser=await openBrowser()
  const {page,go}=await room(t,browser,server.url)
  const offline=()=>visible(page.getByText('基础应用已可离线启动',{exact:true}))
  const names=()=>page.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('study-math-core-')).sort())
  await go('settings')
  await offline()
  assert.deepEqual(await names(),[old])
  await go('topic/equivalent')
  const memo=page.locator('.memo:visible textarea')
  await memo.fill('先算下一阶')
  await visible(page.locator('.memo:visible').getByText('已保存到本机',{exact:true}))
  await go('question/area-f')
  const field=page.getByRole('textbox',{name:'我的答案'})
  await field.fill('32/3')
  await visible(page.getByText(/单题草稿已保存/))

  // With an older build, visit settings only once installation finishes.
  // With this build, keep settings open during the download and wait for a live prompt.
  if(!previous){
    await go('settings')
    await offline()
    assert.equal(await button(page,'应用新版本').count(),0)
  }
  const current=await stage(release)
  assert.notEqual(old,current)
  const apply=button(page,'应用新版本')
  if(previous){
    await page.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready
      await reg.update()
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('等待更新安装超时')),25000)
        function state(){
          if(reg.waiting?.state==='installed'){
            clearTimeout(timer)
            resolve()
          }
        }
        reg.installing?.addEventListener('statechange',state)
        reg.waiting?.addEventListener('statechange',state)
        state()
      })
    })
    assert.equal(await field.inputValue(),'32/3')
    await go('settings')
  }else await button(page,'刷新资料').click()
  await apply.waitFor({state:'visible',timeout:25000})
  assert.deepEqual(await names(),[old,current].sort())

  // Even a v1 service worker should let a new launcher tab use the latest build.
  // Check both tabs before the learner opts into switching the offline copy.
  const fresh=await page.context().newPage()
  await fresh.setViewportSize({width:360,height:800})
  await fresh.goto(server.url+'/start.html#/')
  const js=(await readFile(join(release,'index.html'),'utf8')).match(/src="(\/assets\/index-[^"]+\.js)"/)[1]
  assert.equal(await fresh.locator('script[type=module]').getAttribute('src'),js)
  await fresh.getByRole('link',{name:'查看更新',exact:true}).click()
  await visible(button(fresh,'应用新版本'))
  await fresh.waitForFunction(()=>{
    const box=document.querySelector('.offline-panel')?.getBoundingClientRect()
    return box&&box.y>=0&&box.y<innerHeight/2
  })
  await noOverflow(fresh)
  await fresh.close()
  await visible(apply)
  assert.deepEqual(await names(),[old,current].sort())
  await Promise.all([
    page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),
    apply.click()
  ])
  await page.waitForLoadState('domcontentloaded')
  await offline()
  assert.deepEqual(await names(),[current])
  await server.stop()
  await page.goto(server.url+'/start.html#/question/area-f')
  await page.reload()
  await visible(button(page,'数学键盘'))
  assert.equal(await field.inputValue(),'32/3')
  await visible(page.locator('.number-preview .mfrac').first())
  await noOverflow(page)
  await go('topic/equivalent')
  await page.reload()
  await visible(memo)
  assert.equal(await memo.inputValue(),'先算下一阶')
  await noOverflow(page)
  t.diagnostic(old+' → '+current)
})
