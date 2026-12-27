import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {examDrawings} from './exam-drawings.mjs'

const digest=bytes=>createHash('sha256').update(bytes).digest()
export const integrity=bytes=>'sha256-'+digest(bytes).toString('base64')
export const hash=bytes=>digest(bytes).toString('hex')

async function archived(n,prior){
  if(!prior)return JSON.parse(await readFile('.local/site/papers/'+n+'.json'))
  const dir=resolve(prior,'papers')
  const matches=(await readdir(dir)).filter(name=>new RegExp('^paper-'+n+'-[a-f0-9]{16}[.]json$').test(name))
  assert.equal(matches.length,1,'未找到唯一的上版题库 '+n)
  const bytes=await readFile(resolve(dir,matches[0]))
  assert(matches[0].endsWith(hash(bytes).slice(0,16)+'.json'),'上版题库校验失败 '+n)
  return JSON.parse(bytes)
}

function attachDiagrams(id,stem,assets){
  assert(stem.crops?.length,id+' 缺图表位置')
  const figures=examDrawings(id)
  assert.equal(figures?.length,stem.crops.length,id+' 缺少重绘的题图或选项')
  stem.crops=figures.map(({w,h},i)=>[i,0,0,w,h])
  if(id==='p3-1991-44')stem.paragraphs=stem.paragraphs.map(s=>s.replace('（资料原图）',''))
  return figures.map(({svg})=>{
    assert(!/<(?:script|image|foreignObject|a\b)|href\s*=|\son\w+\s*=|NaN|undefined/i.test(svg),id)
    const bytes=Buffer.from(svg)
    const name='papers/fig-'+hash(bytes).slice(0,16)+'.svg'
    assets.set(name,bytes)
    return './'+name
  })
}

export async function webPapers(assets,prior){
  const sizes=JSON.parse(await readFile('.generated/year-sizes.json'))
  const params=JSON.parse(await readFile('.generated/annual-params.json'))
  const files={}
  const versions=['label','variant','tag','stemVersion','printedPoints','group','related','debated','outside','correction']
  for(const n of [1,2,3]){
    const all=await archived(n,prior)
    const notes=JSON.parse(await readFile('.generated/coaching-'+n+'.json'))
    const ids=new Set(all.map(q=>q.id))
    assert.equal(ids.size,all.length)
    assert.equal(ids.size,Object.keys(notes).length)
    const rows=[]
    for(const q of all){
      const {id,chapter,topic,kind,points,answer}=q
      const p=q.paper,note=notes[id]
      assert.equal(p.track,n,id)
      assert.equal('p'+n+'-'+p.year+'-'+String(p.no).padStart(2,'0'),id)
      assert(note?.version===p.stemVersion&&note.kind===kind&&note.points===points&&note.topic===topic&&note.answer===(answer??'-'),id+' 题干、分值或答案发生变化')
      // Only exam metadata, our typeset reading, original guide & diagrams.
      // Never copy raw OCR, scan coordinates, source paths or personal history.
      const paper={track:n,year:p.year,no:p.no,typeset:true,q:[],a:[],text:''}
      for(const k of versions)if(p[k]!==undefined)paper[k]=p[k]
      // Always serialize the stem in the same position. A clean checkout can
      // take it from the previous private site without changing the release.
      const {stem:localStem,...teaching}=note.guide
      const stem=localStem??(prior?q.teaching?.stem:undefined)
      assert(stem?.paragraphs?.length&&teaching.steps?.length&&teaching.card&&teaching.transfer,id+' 题意或解析不完整')
      teaching.stem=stem
      if(stem.illustration)paper.diagrams=attachDiagrams(id,stem,assets)
      if(kind==='choice'){
        assert.equal(stem.options?.length,4,id)
        if(!answer)assert(p.debated&&p.correction,id+' 无答案且未标记争议')
        else assert(/^[ABCD]$/.test(answer),id)
      }
      if(paper.correction)paper.correction=paper.correction.replace('这里保留原图并交由自评','本题交由自评')
      if(kind==='judge')stem.options=['正确','错误']
      const row={id,chapter,topic,kind,points,scope:String(n),answer,prompt:'',steps:[],paper,teaching}
      if(params[id])row.replay=params[id]
      rows.push(row)
    }
    for(let year=1987;year<=2027;year++){
      const list=rows.filter(q=>q.paper.year===year)
      assert.equal(list.length,sizes['p'+n+'-'+year],n+' '+year+' 缺少题目')
      list.forEach(({paper},j)=>assert.equal(paper.no,j+1))
    }
    const bytes=Buffer.from(JSON.stringify(rows))
    const path='papers/paper-'+n+'-'+hash(bytes).slice(0,16)+'.json'
    assets.set(path,bytes)
    files[n]={path:'./'+path,integrity:integrity(bytes),count:rows.length}
    console.log('数学'+n,rows.length,'题',rows.filter(q=>q.paper.diagrams).length,'道图表题',path)
  }
  return files
}
