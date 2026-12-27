import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {zipSync} from 'fflate'
import {readPackage,stage,siteBinding} from '../scripts/stage-web.mjs'
import {hash} from '../scripts/web-papers.mjs'
import {websiteFiles} from './web-fixture.mjs'

test('只暂存已核对的 dist 文件，现有 Sites 绑定只读，重复运行不重写人工变更',async t=>{
  const parent=await mkdtemp(resolve(tmpdir(),'math-prepare-'))
  t.after(async()=>{if(dirname(parent)===resolve(tmpdir()))await rm(parent,{recursive:true,force:true})})
  const source=await websiteFiles()
  const args=[source.bytes,source.name,await readFile(source.path+'.sha256','utf8')]
  const {files}=readPackage(...args,false)
  assert.throws(()=>readPackage(...args,true),/通用网站/)
  const label='个人学习网站-3.0.0-sites'
  const id='appgprj_'+'d'.repeat(32),cfg={project_id:id,static:{directory:'dist',not_found_handling:'none'}}
  files.set('.openai/hosting.json',siteBinding(JSON.stringify(cfg)))
  const dest=resolve(parent,'out')
  const {created,path}=await stage(dest,label,files)
  assert(created)
  assert.deepEqual((await readdir(path)).sort(),['.openai','dist'])
  assert.deepEqual(JSON.parse(await readFile(resolve(path,'.openai/hosting.json'))),cfg)
  assert.equal((await stage(dest,label,files)).created,false)
  await writeFile(resolve(path,'dist/index.html'),'hand-edited')
  await assert.rejects(stage(dest,label,files),/存在差异/)
  assert.equal(await readFile(resolve(path,'dist/index.html'),'utf8'),'hand-edited')
  await assert.rejects(stage(dest,'other',new Map([['../extra.txt',Buffer.from('x')]])),/输出路径/)
  assert.deepEqual(await readdir(dest),[label])
  for(const change of [{other:1},{static:{directory:'site'}},{static:{...cfg.static,env:{}}},{project_id:'other'}])
    assert.throws(()=>siteBinding(JSON.stringify({...cfg,...change})))
})

test('准备时拒绝错误校验、目录越界、站内私有文件和损坏的文件',async()=>{
  const {name,bytes,path,files}=await websiteFiles(true)
  const mapped=readPackage(bytes,name,await readFile(path+'.sha256','utf8'),true).files
  assert(mapped.has('dist/index.html')&&!mapped.has('部署说明.md'))
  assert.throws(()=>readPackage(bytes,name,'bogus',true),/压缩包与校验值/)
  for(const file of ['dist/../elsewhere','dist/.openai/hosting.json','dist/.local/config','dist/c:/extra','dist/assets/..\\x','dist/index.html']){
    const data=zipSync({...Object.fromEntries(files),[file]:Buffer.from('extra')},{level:0})
    assert.throws(()=>readPackage(data,name,hash(data)+'  '+name,true),/非预期|内部校验/)
  }
})

test('开发服务器运行时可准备独立站点目录，并发生成不会覆盖已完成的副本',async t=>{
  const {createServer}=await import('vite')
  const {root}=await import('../e2e/browser.mjs')
  const {realpath}=await import('node:fs/promises')
  const {relative,sep}=await import('node:path')
  const output=resolve(root,'成品')
  assert.equal(await realpath(output),output)
  const parent=await mkdtemp(resolve(output,'.staging-test-'))
  const server=await createServer({root,appType:'custom',server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
  t.after(async()=>{
    await server.close()
    if(dirname(await realpath(parent))===output&&/^\.staging-test-[\w-]+$/.test(relative(output,parent)))
      await rm(parent,{recursive:true,force:true,maxRetries:3})
  })
  const watched=[]
  server.watcher.on('all',(event,path)=>{
    const key=relative(parent,path)
    if(!key.startsWith('..'+sep)&&key!=='..')watched.push([event,key])
  })
  const src=await websiteFiles(true)
  const {files}=readPackage(src.bytes,src.name,await readFile(src.path+'.sha256','utf8'),true)
  const tasks=await Promise.allSettled([0,1].map(()=>stage(resolve(parent,'待部署'),'测试站',files)))
  const results=tasks.map(r=>{if(r.status==='rejected')throw r.reason;return r.value})
  assert.equal(results.filter(r=>r.created).length,1)
  assert.equal(results[0].path,results[1].path)
  assert.equal((await stage(resolve(parent,'待部署'),'测试站',files)).created,false)
  assert.deepEqual(watched.slice(0,3),[])
})
