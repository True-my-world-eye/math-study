import {readFileSync,writeFileSync} from 'node:fs'
import {foundationTitles,type Foundation} from '../src/core/foundations'
import {tracks,inTrack,type Topic} from '../src/core/model'

export function readBridges(topics:Topic[],validate:(s:string,id:string)=>void){
  const raw=readFileSync('content/foundations.txt','utf8').trim().replaceAll('\r','')
  const lessons:Record<string,Foundation>={}
  for(const block of raw.split(/\n\n+/)){
    const [header,intro,guide,formula,left,right,trap,example,a,b,c,ask,...options]=block.split('\n').map(s=>s.trim())
    const [id,...links]=header.slice(1).split(' ')
    if(!header.startsWith('@')||lessons[id]||!foundationTitles.has(id)||options.length!==3)throw Error('预备课格式异常 '+header)
    const dest=topics.filter(tp=>links.includes(tp.id))
    if(dest.length!==links.length||tracks.some(t=>!dest.some(tp=>inTrack(tp,t))))throw Error('预备课缺少后续考点 '+id)
    const choices=options.map(line=>{
      const [text,why,...more]=line.slice(2).split(' | ')
      if(!/^[+-] /.test(line)||!text||!why||more.length)throw Error(id+' 辨析格式有误 '+line)
      return {text,why,correct:line.startsWith('+')}
    })
    if(choices.filter(v=>v.correct).length!==1||new Set(choices.map(v=>v.text)).size!==3)throw Error(id+' 辨析题选项有误')
    const steps=[a,b,c].map(row=>{
      const [title,body,...more]=row.split(' | ')
      if(!title||!body||more.length)throw Error(id+' 例题步骤格式有误')
      return {title,body}
    })
    const body=[left,right]
    for(const s of [intro,guide,'$'+formula+'$',...body,trap,example,...steps.flatMap(v=>[v.title,v.body]),ask,...choices.flatMap(v=>[v.text,v.why])])
      validate(s,id)
    lessons[id]={intro,guide,formula,body,trap,example,steps,ask,choices,links}
  }
  if(Object.keys(lessons).length!==foundationTitles.size)throw Error('预备课未完整加载')
  writeFileSync('.generated/foundations.json',JSON.stringify(lessons))
  console.log('预备课',Object.keys(lessons).length,'讲，例题与三选辨析各一组')
}

export function linkFoundations(map:Record<import('../src/core/model').Track,import('../src/core/teaching').ByTrack>,validate:(s:string,id:string)=>void){
  const seen=new Set<string>()
  for(const row of readFileSync('content/foundation-links.txt','utf8').trim().split(/\r?\n/)){
    const [raw,text,...other]=row.split(' | ')
    const [id,...keys]=raw.split(' ')
    if(!text||other.length||!keys.length||!foundationTitles.has(id))throw Error('预备课的考题索引有误 '+row)
    validate(text,id+' 真题入口')
    for(const key of keys){
      const match=/^(\d{4})\/([123])\.(\d{2})\/([1-9]\d?)$/.exec(key)
      if(!match)throw Error(key)
      const [,year,n,no,step]=match,track=tracks.find(t=>String(t)===n)!
      const q=map[track]['p'+n+'-'+year+'-'+no]?.guide
      if(seen.has(id+n)||!q?.steps[+step-1]||q.foundation)throw Error(id+' 与解题步骤不匹配 '+key)
      q.foundation={id,text,at:+step-1}
      seen.add(id+n)
    }
  }
  if(seen.size!==foundationTitles.size*tracks.length)throw Error('预备课没有覆盖三卷真题')
  console.log('预备课直达真题步骤',seen.size,'处')
}
