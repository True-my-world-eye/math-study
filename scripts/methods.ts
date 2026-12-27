import {readFileSync,readdirSync} from 'node:fs'
import type {Topic,Method,Question,Subject,Scope} from '../src/core/model'

export function readMethods(topics:Topic[],partial=false){
  const units:Method[]=[],questions:Question[]=[]
  const qTitles=new Set<string>()
  for(const filename of readdirSync('content/methods').filter(f=>f.endsWith('.txt')).sort()){
    const raw=readFileSync('content/methods/'+filename,'utf8').trim().replaceAll('\r','')
    if(!raw.startsWith('@'))throw Error('专题首行请使用 @'+filename)
    for(const text of raw.slice(1).split(/\n@/)){
      const [head,...items]=text.trim().split(/\n#/).map(s=>s.trim().split(/\n/).map(x=>x.trim()).filter(Boolean))
      const [id,title,scope,...bad]=head[0].split('|')
      const expect=(ok:unknown,reason:string)=>{if(!ok)throw Error(filename+' '+id+' '+reason)}
      const subject=filename[0] as Subject
      expect(/^[clp]\d{2}$/.test(id)&&id.startsWith(subject)&&title&&!bad.length&&/^(1|12|123|13|2|23|3)$/.test(scope),'编号或范围错误')
      expect(!units.some(s=>s.id===id||s.title===title),'重复的专题')
      const cue=head[1],trap=head[head.length-1].slice(1)
      const guide=head.slice(2,-1).map(s=>s.split('|') as [string,string])
      expect(head.length>=5&&head.at(-1)!.startsWith('!')&&trap&&cue&&!cue.includes('|')&&guide.every(pair=>pair.length===2&&pair.every(Boolean)),'缺少识别方法或易错点')
      expect(items.length===3,'每个专题有三题')
      const related=new Set<string>()
      const ids=items.map(([meta,prompt,...lines],stage)=>{
        const [links,name,hint,...extra]=meta.split('|')
        const [topic,...rest]=links.split(/\s+/)
        const tag=topics.find(t=>t.id===topic)
        expect(!extra.length&&tag&&name&&hint&&prompt&&!prompt.includes('|'),name+' 标题、题干或提示错误')
        expect(!qTitles.has(name),'题目名重复 '+name)
        qTitles.add(name)
        const labels=[topic,...rest]
        expect(new Set(labels).size===labels.length&&labels.length>=2,name+' 至少两个不同考点')
        for(const label of labels){
          const t=topics.find(t=>t.id===label)
          expect(t&&t.chapter.startsWith(subject)&&[...scope].every(n=>t.scope.includes(n)),name+' 关联考点不在本卷范围 '+label)
          related.add(label)
        }
        const credits:number[]=[]
        const steps=lines.map(line=>{
          const [weight,step,...bad]=line.split('|')
          expect(!bad.length&&step&&/^[1-6]$/.test(weight),name+' 评分条目有误 '+line)
          credits.push(+weight)
          return step
        })
        expect(lines.length>=3&&lines.length<=6&&credits.reduce((s,k)=>s+k,0)===12,name+' 解题步骤应有三至六步，共十二分')
        const qid='m-'+id+'-'+(stage+1)
        questions.push({id:qid,chapter:tag!.chapter,scope:scope as Scope,topic,kind:'written',points:12,prompt,steps,
          focus:{method:id,stage,title:name,hint,related:rest,credits}})
        return qid
      })
      units.push({id,title,subject,scope:scope as Scope,cue,guide,trap,items:ids,topics:[...related]})
    }
  }
  // Group by the first problem's chapter, retaining the established order within it.
  const byChapter=new Map(questions.map(q=>[q.id,q.chapter]))
  units.sort((a,b)=>byChapter.get(a.items[0])!.localeCompare(byChapter.get(b.items[0])!))
  if(!partial){
    for(const t of ['1','2','3']){
      const taught=new Set(units.filter(m=>m.scope.includes(t)).flatMap(m=>m.topics))
      const missing=topics.filter(p=>p.scope.includes(t)&&!taught.has(p.id))
      if(missing.length)throw Error('数学'+t+' 的专题缺少关联考点 '+missing.map(p=>p.id).join('、'))
    }
    for(const c of new Set(topics.map(v=>v.chapter))){
      if(!questions.some(q=>q.chapter===c||q.focus!.related.some(k=>topics.find(t=>t.id===k)?.chapter===c)))throw Error(c+' 尚无综合专题')
    }
  }
  return {units,questions}
}
