// This check examines the exact staged Git objects. Untracked files, build
// directories and the private checkout used for hosting are never inputs.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'

const self=fileURLToPath(import.meta.url),root=dirname(dirname(self))
const rules=[
  ['用户目录',/(?:\b[A-Z]:[\\/]{1,2}(?:Users|Documents and Settings|Temp|Desktop|Downloads|ProgramData|Windows|OneDrive)\b|(?:^|[ '"(])(?:\/(?:home|Users|mnt)\/[\w.-]+\/|[A-Z]:\\(?:\\)?[A-Z0-9\u3400-\u9fff_.-]{2,}\\)|file:\/\/\/[a-z]:\/)/im],
  ['项目身份',/\bappgprj_[a-z0-9]{20,}|[a-z\d.-]{4,}\.chatgpt\.site\b/i],
  ['下载凭证',/https?:\/\/[^\s"'<>]{1,2000}?(?:[?&](?:x-amz-signature|access_token|token|signature|authkey|expires|pwd|sig|credential|refresh_token)=[^&\s"']{4,}|:[^\/@\s]{3,80}@)/i],
  ['访问凭证',/(?:\b(?:gh[pousr]_[a-z\d]{30,}|github_pat_[a-z\d_]{40,}|sk-(?:proj-)?[a-z\d_-]{24,}|AKIA[A-Z0-9]{16}|Bearer\s+[a-z\d._~-]{20,})|-----BEGIN (?:[\w ]+ )?PRIVATE KEY-----|(?:api[_-]?key|auth[_-]?token|password|client[_-]?secret)["']?\s*[:=]\s*['"][\w+/=.-]{12,}['"])/i],
  ['导出的学习记录',/"(?:format)"\s*:\s*"kaoyan-math-1"|"pending"\s*:\s*\{|"runs"\s*:\s*\[\s*\{|"(?:response|revision)"\s*:\s*"[^"]{2,}"/],
  ['个人联系方式',/(?:手机(?:号)?|QQ号|微信号|学号|证件号码|准考证号|身份证号)\s*[:：]\s*[\w-]{5,}|(?<![\w.-])[\w.+-]{1,64}@[\w.-]{1,90}\.[a-z]{2,19}\b/i],
]
const localPaths=[process.env.USERPROFILE,process.env.HOME,root].filter(p=>p&&p.length>=9)
  .flatMap(p=>[p,p.replaceAll('\\','/'),p.replaceAll('\\','\\\\')])
const account=[process.env.USERNAME,process.env.COMPUTERNAME].filter(v=>v&&v.length>=5&&!/^(?:admin(?:istrator)?|runner|default|user|node|desktop|owner|guest|codex|build|github|windows|developer|student|testuser)$/i.test(v))
export function assertPublishable(name,content){
  // Never echo a suspicious match, a source snippet, or its containing line.
  const fail=type=>{throw Error('发布检查未通过 · '+name+' · '+type)}
  // The exact generated third-party notices contain four public license
  // contacts. Recheck them on dependency changes. Never skip the other rules.
  const notices=['licenses.txt','第三方许可.txt'].includes(name)&&
    createHash('sha256').update(content).digest('hex')==='6617412f92483e312df95391c2f888dcf933c4ad2bdd555ed3661ef92aea76dd'
  for(const [type,regex] of rules){
    if(notices&&type==='个人联系方式')continue
    if(regex.test(content))fail(type)
  }
  if(localPaths.some(p=>content.includes(p))||account.some(s=>content.includes(s)))fail('当前主机标识')
}

const roots=new Set(['src/core/backup-files.ts','.gitattributes','.gitignore','启动复习室.cmd','index.html','launchbay.json','package-lock.json','package.json','README.md','tsconfig.json','vite.config.ts','vitest.config.ts'])
const allowed=/^(?:content\/.+\.(?:json|txt|csv)|docs\/(?:images\/[^/]+\.png|[^/]+\.(?:md|txt))|(?:src|scripts|e2e|tests)\/.+\.(?:ts|tsx|css|js|mjs|py|txt|example)|public\/(?:mark\.svg|initial-theme\.js|manifest\.webmanifest))$/
export function checkSourceName(path,mode='100644'){
  if(!/^100(?:644|755)$/.test(mode)||!roots.has(path)&&(!allowed.test(path)||/(?:^|\/)\.|[\\:\x00-\x1f]|数学复习室-.*\.json|(?:^|\/)(?:backup|credentials?|private|settings\.local|secrets?|cookies?)\b/i.test(path)))throw Error('文件不在源码发布清单内，请核对暂存区。')
}
function checkPng(data){
  if(data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('截图格式不符')
  let p=8,end=false
  while(p+12<=data.length&&!end){
    const tag=data.subarray(p+4,p+8).toString('ascii')
    if(!['IHDR','IDAT','IEND'].includes(tag))throw Error('截图含额外元数据')
    p+=data.readUInt32BE(p)+12
    end=tag==='IEND'
  }
  if(!end||p!==data.length)throw Error('截图有额外内容或不完整')
}
export function checkIndex(){
  const git=(args,input)=>execFileSync('git',args,{cwd:root,input,maxBuffer:128*1024*1024})
  const entries=git(['ls-files','--stage','-z']).toString().split('\0').filter(Boolean).map(line=>{
    const [,mode,id,file]=/^([0-7]+) ([0-9a-f]+) 0\t(.+)$/.exec(line)??[]
    if(!file)throw Error('请先解决暂存区冲突。')
    checkSourceName(file,mode)
    assertPublishable('文件名',file)
    return {id,file}
  })
  if(!entries.length)throw Error('没有可核对的文件。')
  const tree=git(['cat-file','--batch'],entries.map(e=>e.id+'\n').join(''))
  let p=0,images=0
  const decoder=new TextDecoder('utf-8',{fatal:true})
  for(const {id,file} of entries){
    const end=tree.indexOf(10,p)
    const [key,kind,size]=tree.subarray(p,end).toString().split(' ')
    if(key!==id||kind!=='blob'||!/^\d+$/.test(size)||end<0)throw Error('无法核对 Git 对象。')
    const raw=tree.subarray(end+1,end+1+Number(size))
    p=end+2+raw.length
    if(file.endsWith('.png')){checkPng(raw);images++;continue}
    const s=decoder.decode(raw)
    if(s.includes('\0'))throw Error('源码含二进制数据。')
    assertPublishable(file,s)
    if(/"stemVersion":"[a-f0-9]{24}"|"paper":\{"track":[123]/.test(s))throw Error('源码中出现个人题库。')
  }
  if(p!==tree.length)throw Error('Git 文件清单不匹配。')
  console.log('已检查暂存区',entries.length,'个文件，其中',images,'张截图。请另行目视核对截图并审查要推送的历史。')
}
if(process.argv[1]&&basename(process.argv[1])===basename(self)&&resolve(process.argv[1])===self)checkIndex()
