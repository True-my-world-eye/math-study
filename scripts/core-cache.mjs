import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'

// Both the local and portable builds use only the app entry points and Vite's content-addressed assets.
const staticFiles=new Set(['index.html','initial-theme.js','manifest.webmanifest','mark.svg'])
export function appFile(file){
  return file==='start.html'||staticFiles.has(file)||/^assets\/[-.\w]+-[\w-]{8}\.(js|css|woff2?|ttf)$/.test(file)
}
export function websiteFile(name,includePages=false){
  if(includePages&&/^reading\/[a-f0-9]{24}\.webp$/.test(name))return true
  return appFile(name)||/^(?:licenses\.txt|sw\.js|papers\/(?:fig-[a-f0-9]{16}\.svg|paper-[123]-[a-f0-9]{16}\.json))$/.test(name)
}
export async function coreWorker(entries){
  const worker=await readFile(new URL('./worker.js',import.meta.url),'utf8')
  const signature=createHash('sha256').update(worker)
  const files=[...entries.keys()].sort()
  let total=0
  for(const path of staticFiles)if(!entries.has(path))throw Error('缺少静态资源 '+path)
  for(const path of files){
    if(!appFile(path))throw Error('基础应用不能包含 '+path)
    const bytes=entries.get(path)
    total+=bytes.byteLength
    signature.update('/'+path).update(bytes)
  }
  const rev=signature.digest('hex').slice(0,16)
  console.log('应用离线清单',rev,files.length,'个文件，'+(total/1048576).toFixed(2)+' MiB')
  return worker.replace('__REV__',rev).replace('/* FILES */[]',JSON.stringify(files.map(f=>'/'+f)))
}
