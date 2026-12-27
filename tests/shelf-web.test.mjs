import test from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,room,button,visible,noOverflow,pixels} from '../e2e/browser.mjs'
import {staticHost,websiteFiles} from './web-fixture.mjs'

const path=process.env.MATH_TEST_SHELF
async function cacheState(page){
  return page.evaluate(async()=>{
    const keys=[]
    for(const key of await caches.keys()){
      const files=await (await caches.open(key)).keys()
      for(const req of files)keys.push(key+' '+new URL(req.url).pathname)
    }
    return keys.sort()
  })
}
const notStored=page=>page.evaluate(async()=>{
  const open=indexedDB.open('math-study-room-v1')
  const db=await new Promise((resolve,reject)=>{open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error)})
  try{
    const tx=db.transaction([...db.objectStoreNames])
    const rows=await Promise.all([...db.objectStoreNames].map(k=>new Promise((resolve,reject)=>{
      const r=tx.objectStore(k).getAll()
      r.onsuccess=()=>resolve(r.result)
      r.onerror=()=>reject(r.error)
    })))
    const heavy=v=>v instanceof Blob||v instanceof ArrayBuffer||ArrayBuffer.isView(v)||
      v!==null&&typeof v==='object'&&Object.values(v).some(heavy)
    const text=JSON.stringify([rows,localStorage,sessionStorage])
    return !heavy(rows)&&text.length<50000&&!/mathbooks|blob:|\.webp|data:image|MATHBOOKS1/.test(text)
  }finally{db.close()}
})
test('网站随身书架 · 断网开书、三卷读原页和题解、卸下后仅保留进度',{skip:!path,timeout:140000},async t=>{
  const release=await websiteFiles()
  assert(![...release.files.keys()].some(k=>/\.(?:mathbooks|webp|pdf)$/.test(k)))
  const server=await staticHost(release.files,'/math/',true)
  t.after(()=>server.stop())
  const browser=await openBrowser()
  // room() registers its own cleanup. Keep the browser alive through that.
  try{
    await t.test('同一个离线标签页，按需读取和释放',async ctx=>{
      const {page,context}=await room(ctx,browser,server.url,{viewport:{width:1350,height:880}})
      const go=id=>page.goto(server.entry+'#/'+id,{waitUntil:'domcontentloaded'})
      const urls=new Set(),nonReads=[]
      context.on('request',req=>{
        if(req.method()!=='GET'||req.postDataBuffer()||/\/local\/|\.mathbooks|\.webp/.test(req.url()))nonReads.push(req.method())
      })
      await page.addInitScript(()=>{
        const live=new Set()
        const make=URL.createObjectURL,release=URL.revokeObjectURL
        URL.createObjectURL=blob=>{const url=make(blob);live.add(url);return url}
        URL.revokeObjectURL=url=>{live.delete(url);release(url)}
        window.openImages=live
      })
      await go('books')
      await visible(button(page,'选择书架文件'))
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000})
      await noOverflow(page)
      const before=await cacheState(page)
      assert.ok(before.length>160)
      await context.setOffline(true)
      const file=page.locator('.file-shelf input[type=file]')
      await file.setInputFiles({name:'bad.mathbooks',mimeType:'application/octet-stream',buffer:Buffer.from('invalid')})
      await visible(page.locator('.file-shelf [role=alert]'))
      const open=async()=>{
        await file.setInputFiles(path)
        await visible(page.locator('.shelf-grid'))
        assert.match(await page.locator('.attached-books').innerText(),/本标签页/)
      }
      await open()
      await go('book/wu27/40')
      await pixels(page,'.page-inner img[src^="blob:"]')
      const url=await page.locator('.page-inner img').getAttribute('src')
      await button(page.locator('.page-jump'),'下一页').click()
      await page.waitForFunction(url=>{const el=document.querySelector('.page-inner img');return el?.src!==url&&el?.naturalWidth>0&&!window.openImages.has(url)},url)
      await button(page.locator('.page-jump'),'上一页').click()
      await visible(page.getByText('正文 20 页 · PDF 40',{exact:true}))
      await button(page,'查正文').click()
      await page.getByRole('searchbox').fill('等价无穷小')
      await visible(page.locator('.book-ref').first())
      assert.ok(await page.locator('.book-ref').count()>1)
      await button(page,'收藏').click()
      await visible(button(page,'取消收藏'))
      await go('textbooks?item=4')
      await visible(button(page,'收起笔记'))
      await visible(page.getByRole('link',{name:'看本机原题'}))
      for(const [t,slug,count] of [[2,'drill-460','1,607'],[1,'j1l-510','1,959'],[3,'j3q-425','1,821']]){
        if(t!==2){
          await button(page.locator('.topbar'),'数'+'零一二三'[t]).click()
          await visible(page.locator('.hub-course'))
        }
        await go('books')
        await visible(page.locator('.tag-gateway'))
        assert.ok((await page.locator('.tag-gateway').innerText()).includes(count))
        await page.setViewportSize({width:320,height:837})
        await noOverflow(page)
        for(const path of ['drill/'+slug,'workbooks/z'+t+'q-bc01-5']){
          await go(path)
          await pixels(page,'.single-content>.snippet img[src^="blob:"]')
          await button(page,'查看解析').click()
          await pixels(page,'#single-explainer img[src^="blob:"]')
          for(const u of await page.locator('.snippet img').evaluateAll(arr=>arr.map(el=>el.src)))urls.add(u)
          await noOverflow(page)
        }
        await page.setViewportSize({width:1350,height:880})
      }
      assert(urls.size>=12)
      await go('books')
      await button(page,'卸下书架').click()
      await visible(button(page,'选择书架文件'))
      await page.waitForFunction(()=>!window.openImages.size)
      await go('book/wu27/40')
      await visible(button(page,'选择书架文件'))
      await noOverflow(page)
      assert.equal(await page.locator('.page-inner img').count(),0)
      assert.deepEqual(await cacheState(page),before)
      assert.equal(await notStored(page),true)
      await go('books')
      await open()
      await page.reload()
      await visible(button(page,'选择书架文件'))
      assert.deepEqual(nonReads,[])
      assert(!server.hits.some(v=>/\/local\/|\.mathbooks|\.webp/.test(v)))
      assert.deepEqual(server.missing,[])
    })
  }finally{await browser.close()}
})
