import assert from 'node:assert/strict'
import {resolve,dirname,relative,sep} from 'node:path'
import {lstat,readFile,writeFile,readdir,mkdir,mkdtemp,rename,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {unzipSync} from 'fflate'
import {checkOwnerPages} from './web-pages.mjs'
import {websiteFile} from './core-cache.mjs'

const hash=b=>createHash('sha256').update(b).digest('hex')
const root=resolve(import.meta.dirname,'..')
const required=['index.html','start.html','sw.js','initial-theme.js','manifest.webmanifest','mark.svg','licenses.txt']
const extra=new Set(['部署说明.md','nginx.conf.example','SHA256SUMS.txt'])

export function readPackage(bytes,name,sum,clean,include=false){
  assert(!include||!clean,'通用网站禁止收录原页')
  const fingerprint=hash(bytes)
  assert.equal(sum.trim(),fingerprint+'  '+name,'压缩包与校验值不符，请重新构建。')
  const used=new Set()
  let total=0
  const entries=unzipSync(bytes,{filter:({name:key,originalSize})=>{
    assert(extra.has(key)||key.startsWith('dist/')&&websiteFile(key.slice(5),include),'网站包中有非预期文件。')
    assert(!used.has(key.toLowerCase()),'网站包中有重复文件名。')
    used.add(key.toLowerCase())
    total+=originalSize
    assert(total<128*1024*1024,'网站包大小异常。')
    return true
  }})
  const content=new Map(Object.entries(entries))
  const manifest=Buffer.from(content.get('SHA256SUMS.txt')).toString('utf8').trim().split('\n')
  assert.equal(manifest.length,content.size-1,'校验清单数量不匹配。')
  const paths=new Set()
  for(const row of manifest){
    const m=/^([0-9a-f]{64})  (.+)$/.exec(row)
    assert(m&&m[2]!=='SHA256SUMS.txt'&&!paths.has(m[2])&&content.has(m[2])&&hash(content.get(m[2]))===m[1],'网站包内部校验失败。')
    paths.add(m[2])
  }
  for(const key of [...extra,...required.map(k=>'dist/'+k)])assert(content.has(key),'网站包不完整。')
  const files=new Map([...content].filter(([key])=>key.startsWith('dist/')))
  checkOwnerPages(files,include)
  const papers=[...files.keys()].filter(k=>k.startsWith('dist/papers/'))
  if(clean)assert.equal(papers.length,0,'通用网站中出现了个人题库。')
  else for(const n of [1,2,3]){
    const matches=papers.filter(k=>k.startsWith('dist/papers/paper-'+n+'-'))
    assert.equal(matches.length,1,'个人学习网站缺少试题。')
    assert(matches[0].endsWith(hash(files.get(matches[0])).slice(0,16)+'.json'),'试题摘要有误。')
  }
  return {files,fingerprint}
}

export function siteBinding(data){
  const v=JSON.parse(data)
  assert.equal(typeof v?.project_id,'string','未找到 Sites 项目。')
  assert.match(v.project_id,/^appgprj_[a-f0-9]{32}$/,'Sites 项目编号格式不符。')
  const binding={project_id:v.project_id,static:{directory:'dist',not_found_handling:'none'}}
  assert(Object.keys(v).length===2&&v.static&&Object.keys(v.static).length===2&&v.static.directory==='dist'&&v.static.not_found_handling==='none','只接受使用 dist 目录的现有纯静态配置，不复制其他字段。')
  return Buffer.from(JSON.stringify(binding,null,2)+'\n')
}
async function directory(path){
  const info=await lstat(path).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(!info)return false
  assert(info.isDirectory()&&!info.isSymbolicLink(),'待部署路径应为普通目录。')
  return true
}
async function checkDirectory(base,files){
  const left=new Set(files.keys())
  async function visit(parent){
    for(const item of await readdir(parent,{withFileTypes:true})){
      const path=resolve(parent,item.name)
      const key=relative(base,path).split(sep).join('/')
      assert(!item.isSymbolicLink(),'待部署目录内存在链接。')
      if(item.isDirectory()){
        assert([...files.keys()].some(k=>k.startsWith(key+'/')),'待部署目录中有额外子目录。')
        await visit(path)
      }else{
        assert(item.isFile()&&left.delete(key)&&hash(await readFile(path))===hash(files.get(key)),'已有目录中存在差异，已保留全部文件。')
      }
    }
  }
  await visit(base)
  assert(!left.size,'已有待部署目录缺少文件。请先将其另行保留。')
}

export async function stage(parent,label,files,include=false){
  checkOwnerPages(files,include)
  assert(/^[\p{L}0-9.-]+$/u.test(label)&&!label.startsWith('.'))
  assert(await directory(dirname(parent)))
  if(!await directory(parent)){
    await mkdir(parent,{recursive:true})
    assert(await directory(parent))
  }
  const path=resolve(parent,label)
  assert.equal(dirname(path),parent)
  if(await directory(path)){
    await checkDirectory(path,files)
    return {path,created:false}
  }
  const working=await mkdtemp(resolve(parent,'.prepare-'))
  try{
    for(const [key,bytes] of files){
      assert(key==='.openai/hosting.json'||key.startsWith('dist/')&&websiteFile(key.slice(5),include),'输出路径超出范围。')
      const file=resolve(working,key)
      await mkdir(dirname(file),{recursive:true})
      await writeFile(file,bytes,{flag:'wx'})
    }
    await checkDirectory(working,files)
    try{
      await rename(working,path)
    }catch(err){
      // Another preparation of the same archive can finish first.
      if(await directory(path)){
        await checkDirectory(path,files)
        return {path,created:false}
      }
      if(err.code==='EPERM'||err.code==='EBUSY')throw new Error('待部署目录被占用或不可写，请关闭旧的开发预览，确认目录可写后再重试。原站未改动。',{cause:err})
      throw err
    }
  }finally{
    if(dirname(working)===parent&&await directory(working))await rm(working,{recursive:true,force:true,maxRetries:3})
  }
  return {path,created:true}
}

if(import.meta.main){
  const {values:flags}=parseArgs({options:{public:{type:'boolean'},'with-pages':{type:'boolean'},'sites-from':{type:'string'}}})
  const version=JSON.parse(await readFile(resolve(root,'package.json'))).version
  const include=!!flags['with-pages']
  const edition=flags.public?'通用网站':include?'仅本人网站-含教材原页':'个人学习网站'
  const name='考研数学复习室-'+version+'-'+edition+'.zip'
  const path=resolve(root,'成品',name)
  const zip=await readFile(path)
  const {files,fingerprint}=readPackage(zip,name,await readFile(path+'.sha256','utf8'),flags.public,include)
  let label=edition+'-'+version+'-'+fingerprint.slice(0,12)
  if(flags['sites-from']){
    const conf=resolve(flags['sites-from'],'.openai/hosting.json')
    const binding=siteBinding(await readFile(conf,'utf8'))
    files.set('.openai/hosting.json',binding)
    label+='-sites-'+hash(binding).slice(0,8)
  }
  const result=await stage(resolve(root,'成品/待部署'),label,files,include)
  console.log(result.created?'待部署目录已生成。':'已复核现有待部署目录。',files.size,'个文件，未联网发布。')
  console.log(result.path)
  console.log('静态服务器的站点目录',resolve(result.path,'dist'))
}
