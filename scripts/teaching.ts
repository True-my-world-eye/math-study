import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {readConnections} from './connections'
import {linkComparisons} from './comparisons'
import {linkFoundations} from './bridges'
import {applyStems} from './stems'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {type Track,type Topic,type Question,tracks} from '../src/core/model'
import type {ByTrack,Reading,Probe,ChoiceGuide,Step,Coaching} from '../src/core/teaching'
type Validate=(s:string,id:string)=>void
const read=(path:string)=>readFileSync(path,'utf-8').trim()
function blocks(dir:string){
  return readdirSync('content/'+dir).filter(f=>f.endsWith('.txt')).sort().flatMap(file=>
    read('content/'+dir+'/'+file).split(/^@/m).map(v=>v.split(/\r?\n/).map(s=>s.trim()).filter(line=>line&&!line.startsWith('//')))
      .filter(block=>block.length).map(lines=>({file,lines})))
}
function pair(line:string,id:string){
  const parts=line.split('#').map(s=>s.trim())
  assert(parts.length===2&&parts.every(s=>!!s),id+' 两个字段应以 # 分隔 '+line)
  return parts as [string,string]
}
export function readClassroom(topics:Topic[],validate:Validate,partial:boolean,others:Map<string,string>=new Map()){
  const lessons:Record<string,Reading>={}
  const byId=new Map(topics.map(t=>[t.id,t]))
  const prompts=new Set(others.keys())
  function readProbe(tp:Topic,lines:string[]):Probe{
    const id=tp.id,ask=lines[0].slice(1)
    assert(lines.length===4&&lines[0][0]==='?'&&ask.trim().length>4,id+' 需要一个问题与三个选项')
    assert(!prompts.has(ask),id+' 重复问题 '+ask)
    prompts.add(ask)
    const choices:ChoiceGuide[]=lines.slice(1).map(s=>{
      const correct=s[0]==='+'
      assert(correct||s[0]==='-',id+' 单选标记')
      const [text,why,back,...extra]=s.slice(1).split('#').map(a=>a.trim())
      assert(!extra.length&&text&&why?.length>=8,id+' 选项和理由 '+s)
      if(back){
        const target=byId.get(back)
        assert(!correct&&back!==id&&target&&[...tp.scope].every(t=>target.scope.includes(t)),id+' 补习考点复核 '+back)
      }
      assert(!/选项[ABC]|[ABC]选项|第[一二三123]个选项/.test(why),id+' 理由应能随选项换序')
      return {text,why,correct,...(back?{back}:{})}
    })
    assert(choices.filter(v=>v.correct).length===1&&new Set(choices.map(v=>v.text)).size===3,id+' 辨析题唯一正确项')
    for(const s of [ask,...choices.flatMap(c=>[c.text,c.why])])validate(s,id+' 辨析')
    const order=(s:string)=>createHash('sha256').update(id+' '+s).digest().readUInt32BE()
    choices.sort((a,b)=>order(a.text)-order(b.text))
    return {ask,choices}
  }
  for(const {file,lines:[header,title,...items]} of blocks('classroom')){
    const [id,...needs]=header.split(/\s+/)
    const tp=byId.get(id)
    assert(tp&&file===tp.chapter+'.txt'&&!lessons[id],file+' 复核考点 '+id)
    assert(needs.length<=3&&new Set([id,...needs]).size===needs.length+1,id+' 前置关系')
    for(const prev of needs){
      const t=byId.get(prev)
      assert(t&&[...tp.scope].every(n=>t.scope.includes(n)),id+' 前置考点不匹配 '+prev)
    }
    const pivot=items.findIndex(s=>s.startsWith('?'))
    assert(pivot>=2&&items.length===pivot+4,id+' 需要讲解、一个问题与三个选项')
    const body=items.slice(0,pivot)
    for(const s of [title,...body])validate(s,id+' 讲解')
    lessons[id]={needs,title,body,stamp:'',...readProbe(tp,items.slice(pivot))}
  }
  for(const {file,lines:[id,...items]} of blocks('variants')){
    const t=byId.get(id),lesson=lessons[id]
    assert(t&&file===t.chapter+'.txt'&&lesson&&!lesson.alternate,file+' 变式考点 '+id)
    lesson.alternate=readProbe(t,items)
  }
  // Histories refer to stable choice indices. Correcting an answer invalidates that
  // pairing, whereas editing the written explanation keeps the learner's schedule.
  const identity=(p:Probe)=>[p.ask,...p.choices.map(c=>[c.text,c.correct])]
  for(const [id,lesson] of Object.entries(lessons)){
    assert(partial||lesson.alternate,id+' 缺少变式')
    const pair=[id,identity(lesson),lesson.alternate&&identity(lesson.alternate)]
    lesson.stamp=createHash('sha256').update(JSON.stringify(pair)).digest('hex').slice(0,16)
  }
  const done=new Set<string>()
  function walk(id:string,path:string[]){
    if(done.has(id))return
    assert(!path.includes(id),'前置循环 '+[...path,id].join(' → '))
    const lesson=lessons[id]
    if(!lesson){assert(partial,id+' 缺少讲解');return}
    for(const prev of lesson.needs)walk(prev,[...path,id])
    done.add(id)
  }
  for(const topic of topics)walk(topic.id,[])
  readConnections(topics,lessons,validate,partial)
  writeFileSync('.generated/classroom.json',JSON.stringify(lessons))
  console.log('概念讲解',done.size,'篇，概念辨析与变式',prompts.size-others.size,'道，前置关系',Object.values(lessons).reduce((v,c)=>v+c.needs.length,0))
}
type Signature={id:string,topic:string,version:string,kind:string,points:number,answer:string}
function signatures(sizes:Record<string,number>){
  const table=new Map<string,Signature>()
  const values=new Map<string,string>()
  for(const line of read('content/annual-values.txt').split(/\r?\n/)){
    const [key,expr,...extra]=line.trim().split(/\s+/)
    assert(key&&expr&&!extra.length&&!values.has(key),key+' 复核数值填空')
    values.set(key,expr)
  }
  const index=JSON.parse(read('content/annual-topics.json'))
  for(const line of read('content/annual-versions.txt').split(/\r?\n/)){
    const [id,version,topic,kind,pts,answer,...extra]=line.split(' ')
    assert(!extra.length&&!table.has(id)&&/^[a-f0-9]{24}$/.test(version),id)
    const group=id.slice(0,-3),n=+id.slice(-2)
    assert(n<=sizes[group]&&index[group.slice(1)][n-1]===topic,id+' 题目标识与考点不匹配')
    if(values.has(id))assert(kind==='fill'&&answer==='-',id+' 填空数值只从数值索引读取')
    table.set(id,{id,topic,version,kind,points:+pts,answer:values.get(id)??answer})
  }
  for(const key of values.keys())assert(table.has(key),key+' 数值无对应题目')
  assert.equal(table.size,Object.values(sizes).reduce((a,b)=>a+b,0))
  for(const n of tracks){
    const path='.local/site/papers/'+n+'.json'
    if(!existsSync(path))continue
    const qs=JSON.parse(read(path)) as Question[]
    for(const q of qs){
      const item=table.get(q.id)
      assert(item&&q.paper&&item.topic===q.topic&&item.version===q.paper.stemVersion&&item.kind===q.kind&&item.points===q.points,q.id+' 本机题面版本不符')
      assert.equal(item.answer,q.answer??'-',q.id+' 核对答案或选项顺序')
    }
  }
  return table
}

export function readCoaching(sizes:Record<string,number>,validate:Validate,partial:boolean){
  const versions=signatures(sizes)
  // Restored notation is visible before answering. Avoid any answer or hint here.
  const supplements=JSON.parse(read('content/annual-supplements.json')) as Record<string,import('../src/core/teaching').StemExtra>
  for(const [id,info] of Object.entries(supplements)){
    const row=versions.get(id)
    assert(row&&info.source&&Array.isArray(info.lines)&&info.lines.length,id+' 补充题面')
    for(const line of [info.source,...info.lines])validate(line,id+' 题面补充')
  }
  const map:Record<Track,ByTrack>={1:{},2:{},3:{}}
  const credits:Record<string,number[]>={}
  const used=new Set<string>()
  let count=0
  for(const {file,lines:[header,...lines]} of blocks('coaching')){
    const year=file.slice(0,4)
    const [keys,title]=pair(header,file)
    const weights=new Map<string,number[]>()
    const ids=keys.split(/\s+/).map(token=>{
      const m=/^([123])\.(\d{1,2})(?::(\d+(?:,\d+)+))?$/.exec(token)
      assert(m,file+' '+token)
      const key='p'+m[1]+'-'+year+'-'+m[2].padStart(2,'0')
      if(m[3])weights.set(key,m[3].split(',').map(Number))
      return key
    })
    const ref=versions.get(ids[0])
    assert(ref&&!weights.has(ref.id),file+' '+header)
    const id=ref.id
    assert(lines[0]?.startsWith('?')&&lines[1]?.startsWith('>'),id+' 缺少提示或第一行')
    const cue=lines[0].slice(1),setup=lines[1].slice(1)
    const steps:Step[]=[]
    const guide:Coaching={title,cue,setup,steps,verify:''}
    const choices:Record<string,string>={}
    // The answer and method may agree across papers even when one distractor differs.
    const perPaper=new Map<string,Record<string,string>>()
    for(const line of lines.slice(2)){
      const body=line.slice(1).trim()
      switch(line[0]){
        case '!':assert(!guide.verify,id);guide.verify=body;break
        case '~':assert(!guide.alternative,id);guide.alternative=body;break
        case '+':assert(!guide.transfer,id);guide.transfer=pair(body,id);break
        case '/':{
          const parts=/^(?:([123])\.(\d\d):)?([ABCD])(.+)$/.exec(body)
          assert(ref.kind==='choice'&&parts&&parts[4].trim(),id+' 选项辨析格式')
          const [,n,no,key,meaning]=parts
          const sub=n?'p'+n+'-'+year+'-'+no:undefined
          const options=sub?(perPaper.get(sub)??{}):choices
          assert(!options[key]&&(!sub||ids.includes(sub)),id+' 重复或不存在的选项 '+body)
          options[key]=meaning.trim()
          if(sub){
            validate(options[key],sub+' 单卷选项')
            perPaper.set(sub,options)
          }
          break
        }
        default:{
          const hit=/^(\d+|-)\s*(.+)$/.exec(line)
          assert(hit,id+' 解题步骤格式 '+line)
          const [label,text]=pair(hit[2],id)
          const step:Step={title:label,body:text}
          if(hit[1]!=='-'){
            assert(+hit[1]>0,id)
            step.points=+hit[1]
          }
          steps.push(step)
        }
      }
    }
    if(Object.keys(choices).length){
      assert.equal(Object.keys(choices).length,4,id+' 选项辨析')
      guide.options=choices
    }
    assert(steps.length>=2&&steps.length<=12&&guide.verify,id+' 解题步骤和验算')
    assert(guide.transfer,id+' 缺少独立变式和解答')
    if(ref.kind==='choice')assert(guide.options,id+' 缺少逐项辨析')
    if(ref.kind==='written')assert(steps.every(s=>s.points),id+' 请给出分步自评')
    const score=steps.map(s=>s.points??0)
    if(score.some(Boolean))assert(ref.kind==='written'&&score.every(Boolean)&&score.reduce((a,b)=>a+b,0)===ref.points,id+' 分步自评不符 '+ref.points)
    for(const line of [title,cue,setup,...steps.flatMap(v=>[v.title,v.body]),guide.verify,...guide.transfer??[],...guide.alternative?[guide.alternative]:[],...Object.values(choices)])validate(line,id+' 真题')
    assert(!used.has(cue),id+' 请合并同题或复核重复提示 '+cue)
    used.add(cue)
    for(const key of ids){
      const row=versions.get(key)
      const n=Number(key[1]) as Track
      assert(row&&!map[n][key]&&row.kind===ref.kind&&row.answer===ref.answer,key+' 重复编号或合并题不兼容')
      const scaled=weights.get(key)
      const parts=scaled??score
      if(scaled)assert(score.every(Boolean)&&parts.length===steps.length&&parts.every(v=>v>0),key+' 对应各步自评')
      if(parts.some(Boolean)){
        assert(parts.reduce((a,b)=>a+b,0)===row.points,key+' 总分不符 '+row.points)
        credits[key]=parts
      }
      const lesson:Coaching={...guide}
      if(scaled)lesson.steps=steps.map((s,i)=>({...s,points:scaled[i]}))
      const unique=perPaper.get(key)
      if(unique)lesson.options={...choices,...unique}
      map[n][key]={version:row.version,topic:row.topic,kind:row.kind,points:row.points,answer:row.answer,guide:supplements[key]?{...lesson,supplement:supplements[key]}:lesson}
    }
    count++
  }
  applyStems(map,validate,partial)
  // Only reviewed, explanation-only edits may share a review schedule. Both hashes
  // include the edition id, original paper version, prompt and complete solution.
  const revisions=JSON.parse(read('content/transfer-revisions.json')) as Record<string,[string,string]>
  const previous=new Set<string>()
  for(const shelf of Object.values(map))for(const [id,{guide,version}] of Object.entries(shelf)){
    if(guide.transfer)guide.transferStamp=createHash('sha256').update(JSON.stringify([id,version,guide.transfer])).digest('hex').slice(0,16)
    if(revisions[id]){
      const [from,to]=revisions[id]
      assert(/^[a-f0-9]{16}$/.test(from)&&from!==to&&!previous.has(from)&&to===guide.transferStamp,id+' 需重新核对变式版本')
      guide.transferPrevious=from
      previous.add(from)
    }
  }
  if(!partial)assert.equal(previous.size,Object.keys(revisions).length,'变式历史编号缺失')
  linkComparisons(map,validate)
  stepCards(map,validate,partial)
  if(!partial)linkFoundations(map,validate)
  for(const n of tracks){
    const entries=Object.keys(map[n])
    if(!partial)for(const id of versions.keys())if(id.startsWith('p'+n+'-'))assert(map[n][id],id+' 尚缺逐题解析')
    writeFileSync('.generated/coaching-'+n+'.json',JSON.stringify(map[n]))
    console.log('数学'+n,'有独立讲解的真题',entries.length)
  }
  writeFileSync('.generated/annual-credits.json',JSON.stringify(credits))
  console.log('独立题解',count,'份，支持分步自评',Object.keys(credits).length,'题')
}

function stepCards(map:Record<Track,ByTrack>,validate:Validate,partial:boolean){
  const byId=new Map(Object.values(map).flatMap(v=>Object.entries(v)))
  const unique=new Set<string>()
  let total=0
  for(const {file,lines:[header,...answers]} of blocks('steps')){
    const year=file.slice(0,4)
    const [key,ask]=pair(header,file)
    const m=/^([123])\.(\d\d?) (\d+)$/.exec(key)
    assert(m,header)
    const id='p'+m[1]+'-'+year+'-'+m[2].padStart(2,'0'),at=Number(m[3])-1
    const item=byId.get(id)
    assert(item&&!item.guide.card&&at>=0&&at<item.guide.steps.length,id+' 步骤不存在或重复')
    assert(!unique.has(ask)&&ask.length>=6&&ask.endsWith('？'),id+' 重复或不完整的小问 '+ask)
    unique.add(ask)
    validate(ask,id+' 关键一步')
    assert.equal(answers.length,3,id+' 小问选项数量')
    const choices=answers.map(row=>{
      assert(/^[+-] /.test(row),id+' 选项格式 '+row)
      const [text,why]=pair(row.slice(2),id)
      validate(text,id+' 小问选项')
      validate(why,id+' 小问反馈')
      assert(why.length>=8,id+' 需要具体解释')
      return {text,why,correct:row[0]==='+'}
    })
    assert.equal(new Set(choices.map(c=>c.text)).size,3,id+' 重复选项')
    assert.equal(choices.filter(c=>c.correct).length,1,id+' 只可有一个正确选项')
    const group=[id,...item.guide.twins??[]]
    for(const k of group){
      const {guide,version}=byId.get(k)!
      assert(!guide.card&&guide.steps[at]?.body===item.guide.steps[at].body,k+' 同题步骤不一致')
      // Keep existing review stamps for unique scans. Identical crops in two papers still need independent option orders.
      const identity=group.some(other=>other!==k&&byId.get(other)?.version===version)?[k,version]:version
      const stamp=createHash('sha256').update(JSON.stringify([identity,at,ask,choices,guide.steps[at].body])).digest('hex').slice(0,16)
      guide.card={stamp,at,ask,choices}
      total++
    }
  }
  if(!partial)for(const [id,entry] of byId){
    assert(entry.guide.card,id+' 尚缺关键一步')
    if(entry.kind==='written')assert(entry.guide.alternative,id+' 尚缺另一种解法')
  }
  console.log('真题关键一步',unique.size,'份，对应',total,'道真题')
}
