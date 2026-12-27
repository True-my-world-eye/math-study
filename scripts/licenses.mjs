import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'

export async function licensesFor(root){
  const lock=JSON.parse(await readFile(resolve(root,'package-lock.json')))
  const licenses=[]
  for(const [path,spec] of Object.entries(lock.packages)){
    if(!path||spec.dev)continue
    const dir=resolve(root,path)
    const legal=(await readdir(dir)).filter(k=>/^(license|notice|copyright)(\.md|\.txt)?$/i.test(k)).sort()
    assert.ok(legal.length,'请核对许可文件 '+path)
    licenses.push(path.replace(/^node_modules\//,'')+' '+spec.version+' · '+spec.license)
    for(const filename of legal)licenses.push((await readFile(resolve(dir,filename),'utf8')).trim())
  }
  return Buffer.from('\ufeff'+licenses.join('\n\n').replace(/\r?\n/g,'\r\n')+'\r\n')
}
