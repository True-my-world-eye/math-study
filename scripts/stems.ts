import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {type Track,type Question,tracks} from '../src/core/model'
import {figureOptions,type ByTrack,type StemText,type StemCrop} from '../src/core/teaching'

type Validate=(s:string,id:string)=>void
const source='.local/reading'
type Registry=Record<Track,ByTrack>
const load=(file:string)=>readFileSync(file,'utf8').trim()

/** The local reading copy is optional. Every alias is bound to its own archived image digest. */
export function applyStemLine(line:string,year:string,table:Registry,validate:Validate){
  const [head,body,...extras]=line.split('\t')
  assert(head&&body&&!extras.length,'题面格式 '+line.slice(0,70))
  const [prompt,...options]=body.split('#').map(s=>s.trim())
  const paragraphs=prompt.split('§').map(s=>s.trim())
  const illustration=paragraphs.at(-1)==='图'
  if(illustration)paragraphs.pop()
  assert(paragraphs.length>0&&paragraphs.every(Boolean),'缺题干 '+head)
  assert(options.every(Boolean)&&new Set(options).size===options.length,'请核对选项 '+head)
  for(const text of [...paragraphs,...options]){
    assert(!/正确答案|参考解答|答案[为是]|选[ABCD](?:项|[。，])|考点回顾|解题思路|应选|故选|解析如下|本题考查/.test(text),'题面疑似含提示 '+head)
    validate(text,head+' 重排')
  }
  let first:string|undefined
  for(const token of head.split(' ')){
    const hit=/^([123])\.(\d\d):([a-f0-9]{24})$/.exec(token)
    assert(hit,'重排题目标识 '+token)
    const n=+hit[1] as Track,id='p'+n+'-'+year+'-'+hit[2]
    const item=table[n][id]
    assert(item&&item.version===hit[3]&&!item.guide.stem,id+' 题面版本不匹配或重复')
    const identity=JSON.stringify([item.kind,item.answer,item.guide.cue])
    assert(!first||first===identity,id+' 同组题的题型、选项或讲解有差异')
    first=identity
    assert(options.length===(item.kind==='choice'?4:0),id+' 请核对选项数量')
    const stem:StemText={paragraphs}
    if(options.length)stem.options=options
    if(illustration)stem.illustration=true
    // A common solution may share an object across several exams, but its drawing and lettering may differ.
    item.guide={...item.guide,stem}
  }
}

export function applyStems(table:Registry,validate:Validate,partial:boolean){
  if(!existsSync(source))return
  for(const file of readdirSync(source).filter(s=>s.endsWith('.txt')).sort()){
    assert(/^(19|20)\d\d\.txt$/.test(file),file)
    for(const line of load(source+'/'+file).split(/\r?\n/)){
      if(!line.trim()||line.startsWith('//'))continue
      applyStemLine(line,file.slice(0,4),table,validate)
    }
  }
  const path=source+'/figures.json'
  if(existsSync(path)){
    const crops=JSON.parse(load(path)) as Record<string,StemCrop[]>
    for(const n of tracks){
      const original='.local/site/papers/'+n+'.json'
      const index=new Map<string,Question>(existsSync(original)?JSON.parse(load(original)).map((q:Question)=>[q.id,q]):[])
      for(const [id,rects] of Object.entries(crops)){
        assert(/^p[123]-\d{4}-\d{2}$/.test(id),id)
        if(id[1]!==String(n))continue
        const stem=table[n][id]?.guide.stem
        assert(stem?.illustration&&rects.length,id+' 插图位置')
        for(const rect of rects){
          const [i,x,y,w,h]=rect
          assert(rect.length===5&&rect.every(Number.isInteger)&&i>=0&&x>=0&&y>=0&&w>0&&h>0,id)
          const part=index.get(id)?.paper?.q[i]
          if(index.size)assert(part&&x+w<=part[2]&&y+h<=part[1],id+' 插图超出原图')
        }
        stem.crops=rects
      }
    }
  }
  let count=0,figures=0
  for(const group of Object.values(table))for(const [id,item] of Object.entries(group)){
    if(item.guide.stem)count++
    else assert(partial,id+' 缺少重排题面')
    const data=item.guide.stem
    if(data?.illustration){
      figures++
      if(!partial){
        assert(data.crops?.length,id+' 缺少插图')
        if(data.options?.some(s=>/^图 [ABCD]$/.test(s)))assert(figureOptions(data),id+' 图形选项未匹配')
      }
    }
  }
  console.log('本机题意重排',count,'题，含原图',figures,'题')
}
