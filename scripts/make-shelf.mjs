// Build one device-only, random-access file. The website never reads the
// "成品" directory and does not receive either the index or any page bytes.
import {createHash,randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {open,mkdir,readFile,realpath,stat,unlink,link} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const input=resolve(root,'.local/site/books')
const target=resolve(root,'成品/仅本机使用')
const hash=buffer=>createHash('sha256').update(buffer).digest('hex')
const samePath=(left,right)=>process.platform==='win32'?left.toLowerCase()===right.toLowerCase():left===right
const pathOf=async name=>{
  const path=resolve(input,name)
  assert(samePath(await realpath(path),path),'教材目录中有链接。为保护本机资料，已中止生成。')
  return path
}
const readJson=async name=>JSON.parse(await readFile(await pathOf(name),'utf8'))
const catalog=await readJson('catalog.json')
const offline=await readJson('offline.json')
const known=new Map(catalog.map(b=>[b.id,b.count]))
const pages=catalog.reduce((s,b)=>s+b.count,0)
assert(catalog.length&&known.size===catalog.length&&offline.length===catalog.length&&pages>0)
const assets=new Map()
for(const row of offline){
  assert(known.has(row.id))
  for(const [url,size,sha] of row.files){
    assert(url.startsWith('/local/books/'))
    const name=url.slice('/local/books/'.length)
    if(!['catalog.json','text.json','topics.json'].includes(name)){
      const m=/^([a-z][a-z0-9]{0,15})\/(?:windows\.json|([1-9]\d{0,3})\.webp)$/.exec(name)
      assert(m&&known.has(m[1])&&(!m[2]||Number(m[2])<=known.get(m[1])),'离线清单含未知文件')
    }
    assert(Number.isSafeInteger(size)&&size>0&&size<=16*1024**2&&/^[0-9a-f]{64}$/.test(sha))
    if(assets.has(name))assert.deepEqual(assets.get(name),[name,size,sha])
    assets.set(name,[name,size,sha])
  }
}
for(const key of ['catalog.json','text.json','topics.json'])assert(assets.has(key),key)
for(const [id,count] of known)for(let n=1;n<=count;n++)assert(assets.has(id+'/'+n+'.webp'))
const rows=[...assets.values()].sort(([a],[b])=>a<b?-1:a>b?1:0)
const index=Buffer.from(JSON.stringify(rows))
const digest=hash(index)
const head=Buffer.from('MATHBOOKS1\n'+String(index.byteLength).padStart(8,'0')+'\n'+digest+'\n','ascii')
assert(head.length===85&&index.byteLength<=2*1024**2)
const total=85+index.length+rows.reduce((s,[,n])=>s+n,0)
const name='考研数学-随身书架-'+catalog.length+'册-'+digest.slice(0,12)+'.mathbooks'
await mkdir(target,{recursive:true})
assert(samePath(await realpath(target),target),'本机输出目录应为独立目录')
const dest=resolve(target,name)
const temp=resolve(target,'.'+randomUUID()+'.tmp')
async function verify(path){
  assert((await stat(path)).size===total)
  const handle=await open(path,'r')
  try{
    const check=async(length,sha)=>{
      const buf=Buffer.allocUnsafe(length)
      const {bytesRead}=await handle.read(buf,0,length,null)
      assert.equal(bytesRead,length,'教材文件未写完整')
      assert.equal(hash(buf),sha,'教材内容校验失败')
    }
    await check(85,hash(head))
    await check(index.length,digest)
    for(const [,n,sha] of rows)await check(n,sha)
  }finally{await handle.close()}
  const stamp=createHash('sha256')
  for await(const block of createReadStream(path))stamp.update(block)
  return stamp.digest('hex')
}
const existing=await stat(dest).catch(e=>{if(e.code!=='ENOENT')throw e})
let stamp
if(existing){
  assert(existing.isFile()&&samePath(await realpath(dest),dest))
  stamp=await verify(dest)
}else{
  const handle=await open(temp,'wx',0o600)
  try{
    try{
      await handle.writeFile(head)
      await handle.writeFile(index)
      for(const [key,n,sha] of rows){
        const bytes=await readFile(await pathOf(key))
        assert(bytes.length===n&&hash(bytes)===sha,'与本机离线清单不一致，请重新核对教材文件')
        if(key.endsWith('.webp'))assert(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')
        await handle.writeFile(bytes)
      }
      await handle.sync()
    }finally{await handle.close()}
    stamp=await verify(temp)
    // A concurrent export must never be overwritten.
    await link(temp,dest)
  }finally{await unlink(temp)}
}
console.log(existing?'重新核验通过':'已写入并逐项核验',catalog.length,'册',pages,'页',rows.length,'个文件',total,'字节')
console.log('SHA-256',stamp)
console.log('仅在本人设备使用，不随网站发布。',dest)
