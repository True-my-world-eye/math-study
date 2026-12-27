import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'vite'
import {zipSync,unzipSync} from 'fflate'
import {assertPublishable} from './release-check.mjs'
import {appFile,coreWorker} from './core-cache.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=name=>readFile(resolve(root,name))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const pkg=JSON.parse(await read('package.json'))
import {licensesFor} from './licenses.mjs'
const name='考研数学复习室-'+pkg.version+'-通用版'
const output=resolve(root,'成品')

// Build into memory. No copying from an existing dist/, private library or generated PDF directory.
const bundle=await build({root,logLevel:'warn',build:{write:false}})
const core=new Map()
for(const item of bundle.output){
  assert.ok(appFile(item.fileName),item.fileName)
  assert.ok(!core.has(item.fileName),item.fileName)
  core.set(item.fileName,Buffer.from(item.type==='chunk'?item.code:item.source))
}
for(const path of ['manifest.webmanifest','initial-theme.js','mark.svg'])core.set(path,await read('public/'+path))
core.set('start.html',core.get('index.html'))
core.set('sw.js',Buffer.from(await coreWorker(core)))

const out=new Map()
for(const [file,bytes] of core)out.set('dist/'+file,bytes)
for(const path of ['scripts/serve.mjs','scripts/open.mjs'])out.set(path,await read(path))
const launcher=(await read('启动复习室.cmd')).toString().replace(/\r?\n/g,'\r\n').replace('scripts/open.mjs','scripts/open.mjs --public-only')
out.set('启动复习室.cmd',Buffer.from(launcher))
const manifest=JSON.parse(await read('launchbay.json'))
manifest.services[0].command+=' --public-only'
manifest.note='通用版 · 本机学习 · 仅含独立讲义、练习和实验'
out.set('launchbay.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'))
out.set('请先阅读.txt',Buffer.from('\ufeff'+(await read('docs/通用版说明.txt')).toString().replace(/\r?\n/g,'\r\n')))

out.set('第三方许可.txt',await licensesFor(root))

for(const [file,bytes] of out){
  assert.ok(!/^(?:[./\\]|[a-z]:)|[\\:]|\.\./i.test(file),file)
  assert.ok(!/\.pdf|\.webp|\.mathbooks|\.zip|\.map|\.apkg|\.log/i.test(file))
  if(file.endsWith('.woff2')||file.endsWith('.woff')||file.endsWith('.ttf'))continue
  assertPublishable(file,bytes.toString())
  assert.doesNotMatch(bytes.toString(),/"stemVersion":"[a-f0-9]{24}"|"paper":\{"track":[123]/i,file)
}
const sums=[...out].map(([path,bytes])=>hash(bytes)+'  '+path).join('\n')+'\n'
out.set('SHA256SUMS.txt',Buffer.from(sums))
const zip=zipSync(Object.fromEntries([...out].map(([path,bytes])=>[name+'/'+path,bytes])),{level:7,mtime:new Date(2026,11,24)})
const check=unzipSync(zip)
assert.equal(Object.keys(check).length,out.size)
for(const [path,bytes] of out)assert.ok(bytes.equals(check[name+'/'+path]),path)
await mkdir(output,{recursive:true})
const archive=resolve(output,name+'.zip')
await writeFile(archive+'.tmp',zip)
await rename(archive+'.tmp',archive)
await writeFile(archive+'.sha256',hash(zip)+'  '+name+'.zip\n')
console.log(name,out.size,'个文件', (zip.length/1048576).toFixed(2),'MiB',hash(zip))
