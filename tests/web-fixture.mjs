import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {unzipSync} from 'fflate'
import {root} from '../e2e/browser.mjs'

export async function websiteFiles(clean=false,include=false){
  const version=JSON.parse(await readFile(resolve(root,'package.json'))).version
  const name='考研数学复习室-'+version+'-'+(clean?'通用网站':include?'仅本人网站-含教材原页':'个人学习网站')+'.zip'
  const path=resolve(root,'成品',name)
  const bytes=await readFile(path)
  return {path,name,bytes,files:new Map(Object.entries(unzipSync(bytes)).map(([k,v])=>[k,Buffer.from(v)]))}
}
const types={'.webp':'image/webp','.html':'text/html;charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.js':'text/javascript;charset=utf-8','.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.txt':'text/plain;charset=utf-8'}

// Serve only exact members of the release in memory. There is no fallback
// to a working copy, desktop APIs, server-side routing or filesystem paths.
export async function staticHost(files,base='/',sites=false){
  const state={files,mode:'online',hits:[],missing:[],sites}
  const server=createServer((req,res)=>{
    const p=new URL(req.url,'http://test').pathname
    const key=p.startsWith(base)?p.slice(base.length):null
    state.hits.push(p)
    function reply(code,body='',type='text/html;charset=utf-8',more={}){
      res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff',...more})
      res.end(body)
    }
    if(state.mode==='html'&&key?.startsWith('reading/'))return reply(200,'<!doctype html><h1>Sign in</h1>')
    if(state.mode==='unauthorized')return reply(401,'AUTH REQUIRED')
    if(state.mode==='forbidden')return reply(403,'NO ACCESS')
    if(state.mode==='signin'){
      if(key==='login')return reply(200,'SIGN IN')
      return reply(302,'',undefined,{Location:base+'login'})
    }
    if(sites&&['index.html','start.html'].includes(key))return reply(308,'',undefined,{Location:key==='index.html'?base:base+'start'})
    const target=key===''?'index.html':sites&&key==='start'?'start.html':key
    let bytes=target&&state.files.get('dist/'+target)
    if(!bytes){
      if(p!=='/favicon.ico')state.missing.push(p)
      return reply(404,'missing')
    }
    if(sites&&target.endsWith('.html'))bytes=Buffer.from(bytes.toString().replace('</body>','<script data-sites-footer>window.siteFixture=true</script></body>'))
    if(state.mode==='wrong-type'&&target.startsWith('reading/'))return reply(200,bytes,'text/html')
    if(state.mode==='binary'&&target.startsWith('reading/'))return reply(200,bytes,'application/octet-stream')
    reply(200,bytes,types[extname(target)])
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port
  return Object.assign(state,{url,entry:url+base,stop:async()=>{
    const end=once(server,'close')
    server.close()
    server.closeAllConnections()
    await end
  }})
}
