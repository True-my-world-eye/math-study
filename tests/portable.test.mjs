import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,mkdtemp,realpath,unlink,rmdir} from 'node:fs/promises'
import {join,resolve,dirname,sep,relative} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {openBrowser,openServer,room,button,link,visible,noOverflow,root} from '../e2e/browser.mjs'
import {appFile} from '../scripts/core-cache.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const version=JSON.parse(await readFile(join(root,'package.json'))).version
const name='考研数学复习室-'+version+'-通用版'
const archive=join(root,'成品',name+'.zip')

test('独立解压的通用版不读取原目录，重开复用当前入口，停服后可练题和复习',async t=>{
  const data=await readFile(archive)
  assert.equal((await readFile(archive+'.sha256','utf8')).trim(),sha(data)+'  '+name+'.zip')
  const items=unzipSync(data)
  const header=name+'/'
  const file=path=>Buffer.from(items[header+path]).toString('utf8')
  const checks=new Map(file('SHA256SUMS.txt').trim().split('\n').map(s=>s.split('  ').reverse()))
  assert.equal(Object.keys(items).length,checks.size+1)
  assert.equal(file('dist/start.html'),file('dist/index.html'))
  assert.ok(file('请先阅读.txt').includes('复习室 '+version.split('.').slice(0,2).join('.')))
  assert.match(file('启动复习室.cmd'),/node\.exe scripts\/open\.mjs --public-only\r\n/)
  assert.equal(JSON.parse(file('launchbay.json')).services[0].command,'node scripts/serve.mjs --public-only')
  assert.match(file('第三方许可.txt'),/katex /)
  const parent=await realpath(join(root,'.generated'))
  const base=await mkdtemp(join(parent,'通用版验收-'))
  const made=[],dirs=new Set()
  let browser,server
  t.after(async()=>{
    await browser?.close()
    await server?.stop()
    assert.equal(dirname(await realpath(base)),parent)
    assert.match(relative(parent,base),/^通用版验收-\w+$/)
    for(const f of made)await unlink(f)
    for(const d of dirs)await rmdir(d)
    await rmdir(base)
  })
  for(const [key,b] of Object.entries(items)){
    assert.ok(key.startsWith(header))
    const path=key.slice(header.length)
    assert.ok(['启动复习室.cmd','请先阅读.txt','第三方许可.txt','launchbay.json','scripts/open.mjs','scripts/serve.mjs','SHA256SUMS.txt','dist/sw.js'].includes(path)||path.startsWith('dist/')&&appFile(path.slice(5)),path)
    if(path!=='SHA256SUMS.txt')assert.equal(sha(b),checks.get(path),path)
    const f=resolve(base,path)
    assert.ok(f.startsWith(base+sep))
    const dir=dirname(f)
    if(dir!==base){
      await mkdir(dir,{recursive:true})
      dirs.add(dir)
    }
    await writeFile(f,b,{flag:'wx'})
    made.push(f)
  }
  const order=[...dirs].sort((a,b)=>b.length-a.length)
  dirs.clear()
  for(const dir of order)dirs.add(dir)
  server=await openServer(true,base,true)
  const {stdout}=await promisify(execFile)(process.execPath,['scripts/open.mjs','--port',new URL(server.url).port,'--no-open','--public-only'],{cwd:base,windowsHide:true,timeout:8000})
  assert.match(stdout,/已在运行/)
  for(const p of ['/local/books/catalog.json','/local/papers/2.json','/documents/2-notes.pdf','/node_modules','/scripts/serve.mjs','/package.json']){
    assert.equal((await fetch(server.url+p)).status,404,p)
  }
  browser=await openBrowser()
  const {page:p,go}=await room(t,browser,server.url)
  await p.goto(server.url+'/start.html#/settings')
  await visible(p.getByText('基础应用已可离线启动',{exact:true}))
  await go('sources')
  await visible(p.getByText(/当前未接入历年资料/))
  await server.stop()
  await p.goto(server.url+'/start.html#/')
  await p.reload()
  await link(p,'复习路线').click()
  await visible(p.getByText('基础摸底',{exact:true}))
  assert.equal(await p.locator('.path-row').count(),15)
  await button(p,'开始摸底').click()
  await visible(p.locator('.test-side .card-square').nth(8))
  await p.keyboard.press('c')
  await visible(p.locator('.choices .chosen'))
  await visible(p.getByText('已保存',{exact:true}))
  await p.reload()
  await visible(p.locator('.choices .chosen'))
  await noOverflow(p)
  await go('topic/equivalent')
  await visible(p.locator('.lesson-paper'))
  await noOverflow(p)
  await go('handouts')
  await visible(p.locator('.handout-row').last())
  assert.equal(await p.locator('.handout-files a').count(),0)
  await noOverflow(p)
})
