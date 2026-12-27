import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

export const root=fileURLToPath(new URL('../',import.meta.url))
export const local=existsSync(resolve(root,'.local/site/papers/2.json'))
export const books=existsSync(resolve(root,'.local/site/books/catalog.json'))
export const openBrowser=async()=>chromium.launch({channel:process.env.PW_CHANNEL??(process.platform==='win32'?'chrome':undefined),headless:true})

async function vacant(){
  const s=createServer()
  s.listen(0,'127.0.0.1')
  await once(s,'listening')
  const port=s.address().port
  const closed=once(s,'close')
  s.close()
  await closed
  return port
}
export async function openServer(portable=false,base=root,withLauncher=false){
  const port=await vacant()
  const url='http://127.0.0.1:'+port
  let processRef
  async function start(){
    const child=spawn(process.execPath,[...(withLauncher?['scripts/open.mjs','--no-open']:['scripts/serve.mjs']),'--port',String(port),...(portable?['--public-only']:[])],{cwd:base,windowsHide:true,stdio:['ignore','pipe','pipe']})
    processRef=child
    let err=''
    child.stderr.on('data',s=>{err+=s})
    const line=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error(err)})])
    assert.ok(line[0].toString().includes(url))
  }
  async function stop(){
    if(!processRef||processRef.exitCode!==null||processRef.signalCode!==null)return
    const closed=once(processRef,'exit')
    processRef.kill()
    await closed
  }
  await start()
  return {start,stop,url}
}

export async function room(t,browser,url,options={}){
  const context=await browser.newContext({viewport:{width:1440,height:930},locale:'zh-CN',timezoneId:'Asia/Shanghai',...options})
  const errors=[]
  function track(page){
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{
      if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text().slice(0,150))
    })
    page.setDefaultTimeout(8500)
  }
  context.on('page',track)
  context.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==url)errors.push('Unexpected network '+r.url().split('?')[0])})
  const page=await context.newPage()
  t.after(async()=>{
    if(!t.passed&&process.env.PW_SHOT==='1'&&!page.isClosed())await page.screenshot({path:resolve(root,'output/playwright',t.name.replace(/[^\w\u4e00-\u9fff]/g,'_')+'.png')}).catch(()=>{})
    await context.close()
    assert.deepEqual([...new Set(errors)],[],'Browser console / external requests')
  })
  const go=async path=>{await page.goto(url+'/#/'+path,{waitUntil:'domcontentloaded'})}
  return {page,context,go,url}
}
export const button=(p,name)=>p.getByRole('button',{name,exact:true})
export const link=(p,name)=>p.getByRole('link',{name,exact:true})
export const visible=async loc=>loc.waitFor({state:'visible'})
export async function noOverflow(page){
  const result=await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    const w=document.documentElement
    return {
      overflow:Math.max(0,w.scrollWidth-w.clientWidth),
      mathErrors:document.querySelectorAll('.katex-error').length,
      error:document.body.innerText.includes('暂时无法打开复习室'),
      invalid:[...document.querySelectorAll('path')].some(p=>/NaN|Infinity|无定义/.test(p.getAttribute('d')||''))
    }
  })
  assert.deepEqual(result,{overflow:0,mathErrors:0,error:false,invalid:false},page.url())
}
export async function pixels(page,selector){
  const img=page.locator(selector).first()
  await img.scrollIntoViewIfNeeded()
  assert.ok(await img.evaluate(async el=>{await el.decode();return el.naturalWidth>150&&el.naturalHeight>10}),selector)
}
