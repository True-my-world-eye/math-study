import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'

const args=process.argv.slice(2)
const port=args.includes('--port')?Number(args[args.indexOf('--port')+1]):5191
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('端口号无效')
const url='http://127.0.0.1:'+port+'/'

async function ready(){
  let response
  try{response=await fetch(url+'manifest.webmanifest',{redirect:'manual',signal:AbortSignal.timeout(1800)})}
  catch{return false}
  const data=await response.json().catch(()=>null)
  if(!response.ok||data?.name!=='考研数学复习室')throw Error('当前端口已被其他程序占用，请在启动港检查。')
  return true
}

async function start(){
  if(Number(process.versions.node.split('.')[0])<24)throw Error('请使用 Node.js 24 或更高版本。')
  if(!await ready()){
    await import('./serve.mjs')
    let ok=false
    for(let i=0;i<20;i++){
      if(await ready()){ok=true;break}
      await wait(150)
    }
    if(!ok)throw Error('启动失败，请核对 dist 目录和本机端口。')
    console.log('本窗口运行本机服务，按 Ctrl+C 可停止。')
  }else console.log('打开已在运行的考研数学复习室  '+url)
  if(process.platform==='win32'&&!args.includes('--no-open')){
    const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url+'start.html'],{stdio:'ignore',detached:true,windowsHide:true})
    child.on('error',()=>console.log('请在浏览器打开 '+url+'start.html'))
    child.unref()
  }
}
start().catch(e=>{console.error(e.message);process.exit(1)})
