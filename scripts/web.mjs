import assert from 'node:assert/strict'
import {build} from 'vite'
import {zipSync,unzipSync} from 'fflate'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import {appFile,websiteFile} from './core-cache.mjs'
import {licensesFor} from './licenses.mjs'
import {assertPublishable} from './release-check.mjs'
import {ownerPages,checkOwnerPages} from './web-pages.mjs'
import {webPapers,hash,integrity} from './web-papers.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=name=>readFile(resolve(root,name))
const pkg=JSON.parse(await read('package.json'))
const {values:flags}=parseArgs({options:{'with-pages':{type:'boolean'},public:{type:'boolean'},from:{type:'string'}}})
assert(!flags.public||!flags.from,'通用版不接收个人试题')
const include=!!flags['with-pages']
assert(!flags.public||!include,'通用网站禁止收录原页')
const edition=flags.public?'通用网站':include?'仅本人网站-含教材原页':'个人学习网站'
const name='考研数学复习室-'+pkg.version+'-'+edition
const assets=new Map()
const papers=flags.public?{}:await webPapers(assets,flags.from)
const pages=include?await ownerPages(assets,flags.from):undefined
const bundle=await build({root,mode:'web',base:'./',logLevel:'warn',
  define:{__MATH_WEB__:JSON.stringify(papers),__MATH_PAGES__:include?JSON.stringify(pages):'undefined'},build:{write:false}})
for(const item of bundle.output){
  assert.ok(appFile(item.fileName)&&!assets.has(item.fileName),item.fileName)
  assets.set(item.fileName,Buffer.from(item.type==='chunk'?item.code:item.source))
}
for(const path of ['initial-theme.js','mark.svg'])assets.set(path,await read('public/'+path))
const manifest=JSON.parse(await read('public/manifest.webmanifest'))
manifest.id=manifest.scope=manifest.start_url='./'
manifest.icons[0].src='./mark.svg'
assets.set('manifest.webmanifest',Buffer.from(JSON.stringify(manifest)))
assets.set('licenses.txt',await licensesFor(root))
const home=assets.get('index.html').toString()
assert(!/(?:href|src)="\//.test(home),'首页发现绝对路径')
const end=home.lastIndexOf('</body>')
assert(end>0)
const template=(await read('scripts/web-worker.js')).toString()
const files=JSON.stringify(Object.fromEntries([...assets].filter(([name])=>!name.startsWith('reading/')).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([name,raw])=>[name,integrity(raw)])))
const revision=hash(template+files).slice(0,16)
assets.set('sw.js',Buffer.from(template.replace('__REV__',revision).replace('__HOME_INDEX__',String(end)).replace('/* FILES */{}',files)))
// Some existing bookmarks still use start and start.html. Keep them usable.
assets.set('start.html',assets.get('index.html'))
const out=new Map()
for(const [path,bytes] of assets){
  assert(websiteFile(path,include),path)
  if(!path.startsWith('reading/')&&!/\.(?:woff2?|ttf)$/.test(path)){
    const source=bytes.toString()
    assertPublishable(path,source)
    assert.doesNotMatch(source,/\.apkg\b|appgprj_|\.local\/(?:reading|site|sources)|"pending":\{|"reviews":\[/i,path)
    if(flags.public)assert.doesNotMatch(source,/"stemVersion":"[a-f0-9]{24}"|"paper":\{"track":[123]/,path)
  }
  out.set('dist/'+path,bytes)
}
checkOwnerPages(out,include)
out.set('部署说明.md',Buffer.from('# '+edition+' · '+pkg.version+'\n\n'+(flags.public?'本包提供课程和原创题，未附历年题面。':include?'仅限本人登录后使用，含经核对的教材原页、历年题意及解析。部署前先限制整个目录的访问，切勿公开或传入公开仓库。':'本包带三卷历年题意、重绘图表和解析，供个人学习。请保留访问限制。')+'\n\n'+(await read('docs/静态部署.md')).toString()))
out.set('nginx.conf.example',await read('scripts/nginx.conf.example'))
out.set('SHA256SUMS.txt',Buffer.from([...out].map(([path,raw])=>hash(raw)+'  '+path+'\n').join('')))
const archive=Object.fromEntries([...out].map(([k,v])=>[k,k.startsWith('dist/reading/')?[v,{level:0}]:v]))
const zip=zipSync(archive,{level:7,mtime:new Date(2026,11,27)})
const check=unzipSync(zip)
assert.equal(Object.keys(check).length,out.size)
for(const [path,bytes] of out)assert(bytes.equals(check[path]),path)
const dir=resolve(root,'成品')
await mkdir(dir,{recursive:true})
const file=resolve(dir,name+'.zip')
await writeFile(file+'.tmp',zip)
await rename(file+'.tmp',file)
await writeFile(file+'.sha256',hash(zip)+'  '+name+'.zip\n')
console.log(name,revision,assets.size,'个站点文件', (zip.byteLength/1048576).toFixed(2),'MiB')
console.log(file)
