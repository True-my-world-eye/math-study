import assert from 'node:assert/strict'
import {test} from 'node:test'
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import {mkdtemp,writeFile,readFile,mkdir,rm,realpath} from 'node:fs/promises'
import {resolve,dirname,join} from 'node:path'
import {createServer} from 'node:net'
import {createHash,randomBytes} from 'node:crypto'
import {setTimeout as pause} from 'node:timers/promises'
import {websiteFiles} from './web-fixture.mjs'
import {readPackage} from '../scripts/stage-web.mjs'
import {openBrowser,room,visible,noOverflow} from '../e2e/browser.mjs'

async function portNumber(){
  const s=createServer()
  s.listen(0,'127.0.0.1')
  await once(s,'listening')
  const port=s.address().port
  s.close()
  await once(s,'close')
  return port
}

// Run only against a separate disposable Windows Nginx distribution, never a
// production configuration. The Windows build takes -p for all runtime paths.
const dir=process.env.MATH_NGINX_HOME
test('Nginx 实例加载随包配置、限制题库访问、子路径访问和离线学习',{skip:!dir||process.platform!=='win32',timeout:85000},async t=>{
  const home=await realpath(dir)
  const dirpath=await mkdtemp(join(home,'proof-'))
  const exe=resolve(home,'nginx.exe')
  const cmd=['-p',dirpath.replaceAll('\\','/')+'/','-c','math.conf']
  const opts={windowsHide:true,cwd:dirpath}
  const dispatch=opt=>execFileSync(exe,[...cmd,...opt],{...opts,stdio:'pipe',timeout:5000})
  let processRef,browser
  t.after(async()=>{
    try{
      await browser?.close()
    }finally{
      if(processRef?.exitCode===null&&processRef.signalCode===null){
        const closed=once(processRef,'exit')
        dispatch(['-s','quit'])
        const [code]=await Promise.race([closed,pause(9000,[],{ref:false})])
        assert.equal(code,0,'临时服务未能正常退出')
      }
      assert.equal(dirname(await realpath(dirpath)),home)
      await rm(dirpath,{recursive:true,force:true})
    }
  })
  const {bytes,name,path,files}=await websiteFiles()
  const verified=readPackage(bytes,name,await readFile(path+'.sha256','utf8'),false)
  for(const [key,raw] of verified.files){
    const dst=join(dirpath,'www/math',key.slice(5))
    await mkdir(dirname(dst),{recursive:true})
    await writeFile(dst,raw,{flag:'wx'})
  }
  await mkdir(join(dirpath,'logs'))
  await mkdir(join(dirpath,'temp'))
  await writeFile(join(dirpath,'mime.types'),await readFile(join(home,'conf/mime.types')))
  // One random throwaway secret for the loopback test, never part of the package.
  const username='fixture',password=randomBytes(32).toString('hex')
  await writeFile(join(dirpath,'access'),username+':{SHA}'+createHash('sha1').update(password).digest('base64')+'\n',{mode:0o600})
  const config=files.get('nginx.conf.example').toString('utf8')
    .replace('root /srv/www;','root www;')
    .replace('auth_basic_user_file /etc/nginx/math.htpasswd;','auth_basic_user_file access;')
  const port=await portNumber(),origin='http://127.0.0.1:'+port
  await writeFile(join(dirpath,'math.conf'),[
    'worker_processes 1; pid logs/temp.pid; error_log logs/test.log warn;',
    'events { worker_connections 512; }',
    'http { include mime.types; default_type application/octet-stream; access_log off;',
    'server { listen 127.0.0.1:'+port+'; server_name 127.0.0.1;',
    config,
    'location / { return 404; } } }'
  ].join('\n'))
  dispatch(['-t'])
  processRef=spawn(exe,cmd,{...opts,stdio:'ignore'})
  const url=origin+'/math/'
  for(let i=0;i<70;i++){
    assert.equal(processRef.exitCode,null)
    if(await fetch(url).then(r=>r.status===401,()=>false))break
    await pause(75)
  }
  assert.equal((await fetch(origin+'/math',{redirect:'manual'})).headers.get('location'),url)
  const paper=[...verified.files.keys()].find(f=>f.includes('paper-2-')).slice(5)
  const auth={headers:{authorization:'Basic '+Buffer.from(username+':'+password).toString('base64')}}
  for(const key of ['','index.html','start','start.html','sw.js',paper]){
    assert.equal((await fetch(url+key)).status,401,key)
    const r=await fetch(url+key,auth)
    assert.equal(r.status,200,key)
    assert.equal(r.headers.get('cache-control'),'private, no-cache')
    const name=key==='start'?'start.html':key||'index.html'
    assert.deepEqual(Buffer.from(await r.arrayBuffer()).equals(Buffer.from(verified.files.get('dist/'+name))),true,key)
  }
  for(const key of ['missing.html','local/books/catalog.json','.openai/hosting.json','unknown.js'])assert.equal((await fetch(url+key,auth)).status,404,key)
  browser=await openBrowser()
  const {page,context}=await room(t,browser,origin,{httpCredentials:{origin,username,password},viewport:{width:390,height:844}})
  await page.goto(url+'#/question/p2-2026-17?view=guide')
  await visible(page.locator('.walkthrough'))
  await noOverflow(page)
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:27000})
  await context.setOffline(true)
  await page.goto(url+'#/course')
  await page.reload()
  await visible(page.locator('.course-bookmark'))
  await noOverflow(page)
  await context.setOffline(false)
})
