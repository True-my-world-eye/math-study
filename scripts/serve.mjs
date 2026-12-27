import {createServer} from 'node:http'
import {stat,realpath} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,sep,extname} from 'node:path'
import {pipeline} from 'node:stream/promises'
const root=fileURLToPath(new URL('../',import.meta.url))
const args=process.argv.slice(2)
const port=args.includes('--port')?Number(args[args.indexOf('--port')+1]):5191
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('端口号无效')
const web=await realpath(resolve(root,'dist')).catch(()=>{throw Error('请先在项目中运行 npm.cmd run build')})
const privateDir=await realpath(resolve(root,'.local/site')).catch(()=>null)
const books=await realpath(resolve(root,'成品')).catch(()=>null)
const bookIds={volume:'自学合订本',notes:'考点精讲',formulas:'公式速查表',exercises:'基础训练',methods:'大题专题'}
const mime={'.pdf':'application/pdf','.html':'text/html;charset=UTF-8','.js':'text/javascript;charset=UTF-8','.css':'text/css;charset=UTF-8','.json':'application/json;charset=UTF-8','.webmanifest':'application/manifest+json','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.txt':'text/plain;charset=UTF-8'}
const origin='http://127.0.0.1:'+port
const server=createServer(async (req,res)=>{
  const fail=code=>{if(!res.headersSent)res.writeHead(code,{'cache-control':'no-store'});res.end()}
  try{
    if(!['GET','HEAD'].includes(req.method))return fail(405)
    if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-dest']!=='document')return fail(403)
    const url=new URL(req.url,origin)
    const p=decodeURIComponent(url.pathname)
    if(url.origin!==origin||p.includes('\\')||p.includes('..')||p.includes('\0')||p.includes(':'))return fail(400)
    const privateAsset=p.startsWith('/local/')
    if(privateAsset&&(!privateDir||args.includes('--public-only')||!/^\/local\/(?:books|papers)\/[a-z0-9/-]+\.(?:webp|json)$/.test(p)))return fail(404)
    const doc=/^\/documents\/([123])-(volume|notes|exercises|methods|formulas)\.pdf$/.exec(p)
    if(doc&&!books)return fail(404)
    const dir=privateAsset?privateDir:doc?books:web
    const filename=doc?'数'+('零一二三'[Number(doc[1])])+'-'+bookIds[doc[2]]+'.pdf':p==='/'?'index.html':p.slice(privateAsset?7:1)
    const ext=extname(filename)
    if(!Object.hasOwn(mime,ext)||ext==='.pdf'&&!doc)return fail(404)
    const file=await realpath(resolve(dir,filename))
    if(!file.startsWith(dir+sep))return fail(403)
    const s=await stat(file)
    if(!s.isFile())return fail(404)
    const etag='"'+s.size+'-'+Math.trunc(s.mtimeMs)+'"'
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
    if(doc)res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(filename))
    res.setHeader('Content-Type',mime[ext])
    res.setHeader('Cache-Control',p.startsWith('/assets/')?'public, max-age=31536000, immutable':'private, no-cache')
    res.setHeader('ETag',etag)
    if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
    res.setHeader('Content-Length',s.size)
    if(req.method==='HEAD'){res.end();return}
    await pipeline(createReadStream(file),res)
  }catch{fail(404)}
})
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口已占用 '+port:'启动失败 '+e.message);process.exitCode=1})
server.listen(port,'127.0.0.1',()=>console.log('考研数学复习室  '+origin+'/'))
