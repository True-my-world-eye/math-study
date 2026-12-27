import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,stat} from 'node:fs/promises'
import {join,dirname,resolve} from 'node:path'
import {openBrowser,openServer,noOverflow,room,root,books,local,pixels} from '../e2e/browser.mjs'

const directory=join(root,'docs')
const docs=[join(root,'README.md'),...(await readdir(directory)).filter(s=>s.endsWith('.md')).map(s=>join(directory,s))]
const refs=[]
for(const path of docs){
  const text=await readFile(path,'utf8')
  for(const match of text.matchAll(/!?\[([^\]]+)\]\(([^()\s]+)\)/g))refs.push({path,url:match[2],label:match[1]})
}
const origins=refs.filter(v=>v.url.startsWith('http://'))
const routes=[...new Set(origins.map(v=>{const u=new URL(v.url);return u.pathname+u.hash}))]

test('说明文档的相对文件、图片、端口与链接',async t=>{
  for(const {path,url,label} of refs){
    assert.ok(label.trim())
    if(url.startsWith('https://'))continue
    if(url.startsWith('http://')){
      const dest=new URL(url)
      assert.equal(dest.origin,'http://127.0.0.1:5191')
      assert.ok(['/','/start.html'].includes(dest.pathname),dest.pathname)
      assert.ok(!dest.hash||dest.hash.startsWith('#/'))
      continue
    }
    const item=resolve(dirname(path),decodeURIComponent(url))
    assert.ok((await stat(item)).size>0,item)
    if(item.endsWith('.png')){
      const data=await readFile(item)
      assert.equal(data.toString('ascii',1,4),'PNG')
      assert.ok(data.readUInt32BE(16)>=1200&&data.readUInt32BE(20)>=800)
    }
  }
  t.diagnostic(docs.length+' 份 Markdown 文档，'+refs.length+' 个文件、图片、站内链接或外部出处')
})
test('首次打开每个站内指南链接，校验本机资料和页面状态',async t=>{
  const browser=await openBrowser()
  t.after(()=>browser.close())
  const server=await openServer()
  t.after(()=>server.stop())
  const {page}=await room(t,browser,server.url,{serviceWorkers:'block'})
  const checked=[]
  for(const path of routes){
    const r=path.split('#/')[1]??''
    if(!books&&/^(?:drill|book\/)/.test(r)||!local&&r==='papers/distribution')continue
    await page.goto('about:blank')
    await page.goto(server.url+path,{waitUntil:'domcontentloaded'})
    if(r.startsWith('book/'))await pixels(page,'.page-inner img')
    else await page.locator('#content h1').first().waitFor({state:'attached'})
    await page.waitForFunction(()=>!document.querySelector('.loading'))
    assert.equal(await page.locator('#content>.empty').count(),0,r)
    if(r==='handouts'&&await stat(join(root,'成品','数二-自学合订本.pdf')).catch(()=>null)){
      await page.locator('a[download="数二-自学合订本.pdf"]').waitFor()
      assert.equal(await page.locator('.handout-files a[download]').count(),5)
    }
    await noOverflow(page)
    checked.push(path)
  }
  t.diagnostic(checked.length+' 项实测 · '+checked.join('、'))
})
