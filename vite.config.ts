import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {resolve} from 'node:path'
import {createReadStream,statSync} from 'node:fs'
import {pipeline} from 'node:stream'
import {readdir,realpath,unlink} from 'node:fs/promises'
export default defineConfig({
  plugins:[react(),{
    name:'current-release-assets',
    apply:'build',
    async writeBundle(_,bundle){
      const root=await realpath('.')
      const dir=resolve(root,'dist/assets')
      if(await realpath(dir)!==dir)throw Error('dist/assets 不是当前工作区的常规输出目录')
      for(const entry of await readdir(dir,{withFileTypes:true})){
        const {name}=entry
        if(!entry.isFile()||!/^[-.\w]+-[\w-]{8}\.(js|css|woff2?|ttf)$/.test(name))continue
        if(!Object.hasOwn(bundle,'assets/'+name))await unlink(resolve(dir,name))
      }
    }
  },{
    name:'loopback-study-library',
    configureServer(server){
      server.middlewares.use('/local',(req,res,next)=>{
        const url=req.url?.split('?')[0]||''
        if(!/^\/(?:books|papers)\/[a-z0-9/-]+\.(?:webp|json)$/.test(url))return next()
        const teaching=/^\/papers\/([123])\/guide\.json$/.exec(url)
        const f=url==='/books/topics.json'?resolve('.generated','book-topics.json'):teaching?resolve('.generated','coaching-'+teaching[1]+'.json'):resolve('.local/site',url.slice(1))
        const st=statSync(f,{throwIfNoEntry:false})
        if(!st?.isFile()){res.writeHead(404);res.end();return}
        res.setHeader('Content-Type',url.endsWith('.webp')?'image/webp':'application/json;charset=utf-8')
        res.setHeader('Cache-Control','no-cache')
        res.setHeader('Content-Length',st.size)
        if(req.method==='HEAD'){res.end();return}
        // Close the file even if React cancels a request during navigation.
        pipeline(createReadStream(f),res,err=>{if(err&&!res.destroyed)res.destroy(err)})
      })
    }
  }],
  // Watching an in-progress static release prevents renaming its directory on Windows.
  // Only watch generated course data, never the packaged output or test instances.
  server:{watch:{ignored:['**/.local/**','**/.venv/**','**/test-results/**','**/成品/**',
    '**/.generated/通用版验收-*/**','**/.generated/应用更新验收-*/**']}},
  build:{emptyOutDir:false,rollupOptions:{output:{manualChunks(id){
    if(id.includes('node_modules/katex/'))return 'math-renderer'
    if(id.includes('.generated/classroom.json'))return 'classroom'
    if(id.includes('.generated/topics.json'))return 'lectures'
    if(id.includes('.generated/basics.json'))return 'exercises'
    if(id.includes('.generated/methods.json'))return 'methods'
    if(/node_modules\/(?:react|react-dom|react-router|react-router-dom|scheduler)\//.test(id))return 'react'
    if(/node_modules\/(?:zod|dexie|dexie-react-hooks)\//.test(id))return 'storage'
  }}}}
})
