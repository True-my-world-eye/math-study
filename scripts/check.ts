import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import katex from 'katex'
import { readClassroom,readCoaching } from './teaching'
import { readBookTopics } from './book-topics'
import { readCorrections } from './corrections'
import { readBridges } from './bridges'
import { indexFigures } from './figures'
import { readTables } from './reference'
import { readInsights } from './insights'
import { readMethods } from './methods'
import { checkPrimaryIndex } from './primary-index'
import { readPrinciples } from './principles'
import { readLessons } from './lessons'
import { chapters } from '../src/core/chapters'
import { courseRefs,openings,providers,further } from '../src/core/readings'
import { tracks, inTrack, type Replay } from '../src/core/model'

const sizes:Record<string,number>={}
for(const line of readFileSync('content/annual-audit.csv','utf-8').trim().split(/\r?\n/).slice(1)){
  const [n,y,,len]=line.split(',')
  const key='p'+n+'-'+y
  if(!/^p[123]-\d{4}$/.test(key)||!Number.isInteger(Number(len))||+len<1||+len>99||sizes[key])throw Error('历年卷索引有误 '+key)
  sizes[key]=+len
}
for(const n of tracks)for(let year=1987;year<=2027;year++)if(!sizes['p'+n+'-'+year])throw Error('缺少题数 '+n+' '+year)

const data=readLessons()
const errors:string[]=[]
const checked=new Set<string>()
function formula(f:string,id:string){
  if(checked.has(f))return
  try {
    katex.renderToString(f,{throwOnError:true,strict:'ignore',trust:false,maxExpand:300})
    checked.add(f)
  }catch(e){errors.push(id+' '+f+' '+String(e))}
}
function validate(s:string,id:string){
  if(!s.trim()||s.includes('�')||/[\u0000-\u001f]/.test(s))errors.push(id+' 含损坏的文字')
  const parts=s.split('$')
  if(parts.length%2===0)errors.push(id+' 缺数学分隔符 '+s)
  parts.forEach((p,i)=>{
    if(i%2)formula(p,id)
    else if(p.includes('\\'))errors.push(id+' 未排版 '+s)
  })
}
if(Object.keys(openings).length!==chapters.length)errors.push('章节导读数量不匹配')
for(const c of chapters){
  const start=openings[c.id],topic=data.topics.find(tp=>tp.id===start?.topic)
  if(!topic||topic.chapter!==c.id||topic.scope!==c.scope||start.steps.length<2)errors.push(c.id+' 导读范围有误')
  if(!start)continue
  for(const line of [start.title,start.question,start.idea,...start.steps,start.boundary,start.tryIt,start.answer]){
    if(line.startsWith('='))formula(line.slice(1),c.id)
    else validate(line,c.id)
  }
  for(const ref of courseRefs(c.id)){
    if(!ref.hint||!ref.title||!ref.url.startsWith('https://www.icourse163.org/course/'))errors.push(c.id+' 中文课程缺失')
  }
}
const linked=new Set<string>()
for(const r of further){
  const url=new URL(r.url)
  if(!r.topics.length||url.protocol!=='https:'||url.username||url.password||!providers[r.provider])errors.push(r.title+' 资源链接不完整')
  validate(r.title,r.chapter);validate(r.prompt,r.chapter)
  for(const id of r.topics){
    if(linked.has(id)||data.topics.find(tp=>tp.id===id)?.chapter!==r.chapter)errors.push('阅读索引错章或重复 '+id)
    linked.add(id)
  }
}
console.log('已检查',Object.keys(openings).length,'篇章导读、',linked.size,'个考点的',new Set(further.map(v=>v.url)).size,'个拓展链接')
for(const t of data.topics){
  if(!linked.has(t.id))errors.push(t.id+' 缺少拓展阅读')
  for(const a of [t.title,t.intuition,t.guide,t.trap])validate(a,t.id)
  formula(t.formula,t.id)
  if(t.walk){
    for(const text of [t.walk.prompt,t.walk.hint,...t.walk.steps,t.walk.takeaway])validate(text,t.id+' 例题')
    for(const link of t.walk.links){
      const other=data.topics.find(q=>q.id===link)
      if(!other||tracks.some(n=>inTrack(t,n)&&!inTrack(other,n)))errors.push(t.id+' 关联无效 '+link)
    }
  }else if(!process.argv.includes('--partial'))errors.push(t.id+' 缺例题')
}
const principles=readPrinciples(data.topics,validate)
const insights=readInsights(data.topics,process.argv.includes('--partial'))
for(const [id,x] of Object.entries(insights)){
  for(const line of [x.title,...x.body,x.question,x.answer]){
    if(line.startsWith('='))formula(line.slice(1),id+' 推导')
    else validate(line,id+' 推导')
  }
}
const sheets=readTables(data.topics)
for(const sheet of sheets){
  validate(sheet.intro,sheet.id)
  for(const row of sheet.rows){
    const key=sheet.id+'-'+row.id
    validate(row.label,key)
    formula(row.formula,key)
    validate(row.condition,key)
  }
}
const {units,questions}=readMethods(data.topics,process.argv.includes('--partial'))
for(const m of units)for(const s of [m.title,m.cue,m.trap,...m.guide.flat()])validate(s,m.id)
for(const q of questions)for(const s of [q.focus!.title,q.focus!.hint])validate(s,q.id)
const basics=data.questions.slice()
data.questions.push(...questions)
const annualParams:Record<string,Replay>={}
let attached=0,walks=0
for(const filename of ['calculus','linear','probability','walk','annual']){
  const rows=readFileSync('content/replays/'+filename+'.txt','utf8').trim().split(/\r?\n/)
  for(const line of rows){
    if(!line.trim()||line.startsWith('#'))continue
    const [id,lab,raw,note,...extra]=line.split('|')
    if(!id||!lab||!raw||!note||extra.length)throw Error('验算参数格式 '+line)
    validate(note,id+' 验算')
    const replay={lab,args:raw.trim().split(lab==='matrix'||lab==='product'?'@':/\s+/),note}
    if(!/^[a-z0-9-]+$/.test(lab)||replay.args.some(s=>s.length>220||!s.length))throw Error('检查参数 '+id)
    if(filename==='annual'){
      const length=sizes[id.slice(0,-3)],i=Number(id.slice(-2))
      if(!length||!i||i>length||annualParams[id])throw Error('核对年度卷验算 '+id)
      annualParams[id]=replay
    }else if(filename==='walk'){
      const walk=data.topics.find(t=>t.id===id)?.walk
      if(!walk||walk.replay)throw Error('核对例题验算 '+id)
      walk.replay=replay
      walks++
    }else{
      const q=data.questions.find(v=>v.id===id)
      if(!q||q.replay)throw Error('核对原创题验算 '+id)
      q.replay=replay
      attached++
    }
  }
}
const annotations=JSON.parse(readFileSync('content/annual-notes.json','utf-8')) as Record<string,string>
for(const [key,note] of Object.entries(annotations))validate(note,key)
const seen=new Map<string,string>()
for(const t of data.topics)if(t.walk){
  if(seen.has(t.walk.prompt))errors.push(t.id+' 例题重复')
  seen.set(t.walk.prompt,t.id)
}
for(const q of data.questions){
  if(seen.has(q.prompt))errors.push(q.id+' 重复 '+seen.get(q.prompt))
  seen.set(q.prompt,q.id)
  if(q.kind==='choice'&&q.steps.some(s=>/第[一二三四1234]项|第[一二三四]式|[前后][两二三]个命题|最后一项|选项[ABCD]|[ABCD]选项/.test(s)))errors.push(q.id+' 解析请用具体内容指代选项，避免选项重排后错位')
  for(const a of [q.prompt,...q.options??[],...q.steps,...(q.answer?[q.answer]:[])])validate(a,q.id)
}
if(!process.argv.includes('--partial')){
  for(const c of chapters)for(const t of tracks)if(inTrack(c,t)&&!data.topics.some(p=>p.chapter===c.id&&inTrack(p,t)))errors.push(c.id+' 缺少数学'+t+'考点')
}
mkdirSync('.generated',{recursive:true})
const draft=process.argv.includes('--draft-teaching')
readClassroom(data.topics,validate,draft,seen)
readCorrections(data.topics,validate,draft,seen)
readCoaching(sizes,validate,draft)
readBookTopics(data.topics)
checkPrimaryIndex(data.topics)
readBridges(data.topics,validate)
if(errors.length)throw Error(errors.join('\n'))
await indexFigures(data.topics,process.argv.includes('--partial'))
writeFileSync('.generated/year-sizes.json',JSON.stringify(sizes))
writeFileSync('.generated/annual-params.json',JSON.stringify(annualParams))
console.log('验算入口',attached,'道原创题',walks,'道例题',Object.keys(annualParams).length,'道历年题')
writeFileSync('.generated/insights.json',JSON.stringify(insights))
console.log('推导与追问',Object.keys(insights).length,'篇')
writeFileSync('.generated/library.json',JSON.stringify({topics:data.topics,questions:basics}))
writeFileSync('.generated/principles.json',JSON.stringify(principles))
console.log('基础讲义',Object.keys(principles).length,'节')
writeFileSync('.generated/topics.json',JSON.stringify(data.topics))
writeFileSync('.generated/basics.json',JSON.stringify(basics))
writeFileSync('.generated/methods.json',JSON.stringify({units,questions}))
console.log('大题专题',units.length,'组',questions.length,'题')
writeFileSync('.generated/reference.json',JSON.stringify(sheets))
console.log('速查表',sheets.length,'张',sheets.flatMap(v=>v.rows).length,'条')
if(!existsSync('.generated/library.json'))throw Error('内容构建失败')
console.log('内容检查', data.topics.length,'个考点',data.topics.filter(t=>t.walk).length,'道独立例题',data.questions.length,'道题',checked.size,'个不同的公式')
for(const n of tracks) console.log('数学'+n, data.topics.filter(q=>inTrack(q,n)).length,'考点',data.questions.filter(q=>inTrack(q,n)).length,'题')
