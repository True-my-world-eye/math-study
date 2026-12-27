import assert from 'node:assert/strict'
import {readFile,realpath,lstat} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import digests from '../content/reading/primary-digests.json' with {type:'json'}
import primary from '../content/reading/primary-pages.json' with {type:'json'}

// Only the explicit owner edition may contain these reviewed, immutable pages.
// Do not glob the source library or copy its OCR, paths, or full catalogue.
const allowed=new Set(['wu27','fl','fp','zc'])
const key=(book,n)=>book+'-'+n
const names=new Set(primary.flatMap(row=>row.pages.map(n=>key(row.book,n))))
const checked=new Map(digests.map(p=>{
  assert(allowed.has(p.book)&&Number.isSafeInteger(p.page)&&p.page>0&&names.has(key(p.book,p.page)))
  assert(/^[0-9a-f]{64}$/.test(p.sha256)&&p.bytes>1000&&p.bytes<2_000_000)
  return ['reading/'+p.sha256.slice(0,24)+'.webp',p]
}))
assert.equal(checked.size,names.size)
assert.equal(checked.size,digests.length)
export function checkPage(path,bytes){
  const p=checked.get(path)
  assert(p&&p.bytes===bytes.length&&Buffer.from(bytes.subarray(0,4)).toString()==='RIFF'&&
    Buffer.from(bytes.subarray(8,12)).toString()==='WEBP'&&
    createHash('sha256').update(bytes).digest('hex')===p.sha256,'原页版本或内容与审核清单不同 '+path)
}
export function checkOwnerPages(files,include){
  const pages=[...files].filter(([k])=>k.startsWith('dist/reading/'))
  assert.equal(pages.length,include?checked.size:0,'核对原页数量与发布版本')
  for(const [name,bytes] of pages)checkPage(name.slice(5),bytes)
}
export async function ownerPages(assets,previous){
  const included={}
  const dir=await realpath(previous??'.local/site/books')
  for(const [path,p] of checked){
    const file=previous?resolve(dir,path):resolve(dir,p.book,p.page+'.webp')
    assert((await lstat(file)).isFile()&&await realpath(file)===file,'原页只能从已核对的普通文件读取')
    const bytes=await readFile(file)
    checkPage(path,bytes)
    assert(!assets.has(path))
    assets.set(path,bytes)
    included[key(p.book,p.page)]={path,integrity:'sha256-'+Buffer.from(p.sha256,'hex').toString('base64'),size:p.bytes}
  }
  assert.equal(Object.keys(included).length,names.size)
  return included
}
