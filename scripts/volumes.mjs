// Build two clickable index pages for a four-part reading edition.
// All labels, targets and coordinates come from the same edition of the printed PDFs.
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {styles,curve} from './index-pages.mjs'
import {openBrowser,root} from '../e2e/browser.mjs'
import {dataFor} from '../src/core/library.ts'
import {methodsFor,methodChapter,exercisesOf} from '../src/core/methods.ts'
import {names,subjectName} from '../src/core/model.ts'
import {sheetsFor} from '../src/core/reference.ts'

const extra=`
section{padding:13mm 15mm 10mm}
header{font-size:9.5pt}
.hero{height:36mm}
.jump{color:#105846}
.switch{display:grid;grid-template-columns:repeat(4,1fr);background:#e6f0ec;border-bottom:1pt solid #b5cbc5;margin-bottom:5.5mm;height:11mm;align-items:center}
.switch span{text-align:center;font-size:10.5pt;font-weight:600;line-height:9mm}
.switch i{font-style:normal;display:inline-block;margin-right:2mm;color:#71968b;font-size:9.5pt;font-family:Arial}
h2{font-size:13.5pt}
.index{display:grid;grid-template-columns:10mm 34mm 1fr 17mm 18mm 18mm;padding:0mm 1.5mm;align-items:center;border-bottom:.5pt solid #d1dbd7;height:var(--h);font-size:10.3pt}
.index .type,.index .seq{font-size:9pt;color:#536761}
.index .amt{text-align:right;font-size:9.7pt}
.index .title{white-space:nowrap;padding-right:1mm}
.index.head{height:7mm;color:#294b42;font-size:9pt;font-weight:600;background:#f0f5f2;border:0}
.index.head .amt{font-size:9pt}
.index.formulas{grid-template-columns:10mm 35mm 66mm 1fr 16mm;font-size:10pt}
.index .summary{font-size:9.25pt;color:#536761}
.subtitle{display:flex;align-items:center;gap:3mm}
.about{font-size:9.65pt;margin-top:4mm}
footer{font-size:9pt;padding-top:2mm}
`
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const digits=n=>String(n).padStart(2,'0')
const json=async p=>JSON.parse(await readFile(p,'utf8'))
const partNames=['考点精讲','基础训练','大题专题','公式速查']
const jump=(id,txt,cls='')=>'<span class="jump '+cls+'" data-p="'+id+'">'+esc(String(txt))+'</span>'
const pages=join(root,'.generated','folios')

async function volume(browser,t){
  const label=names[t],folder=join(pages,t+'-volume')
  await mkdir(folder,{recursive:true})
  const [ns,xs,ms]=await Promise.all(['notes','exercises','methods'].map(k=>json(join(pages,t+'-'+k,'manifest.json'))))
  const local=dataFor(t,[],[],[]),methodList=methodsFor(t)
  const meta=sheetsFor(t).map(s=>({title:s.title,subject:subjectName(s.subject,t),rows:s.rows.map(r=>({id:r.topic,label:r.label}))}))
  const start=[2,2+ns.pages,2+ns.pages+xs.pages,2+ns.pages+xs.pages+ms.pages]
  const total=start[3]+meta.length
  assert.equal(ns.pages,local.topics.length+1)
  assert.deepEqual(ms.units.map(v=>[v.id,v.title]),methodList.map(m=>[m.id,m.title]))
  // A lecture jumps to a matching problem, even when this is the second or third one on a page.
  const tasks=methodList.flatMap((m,i)=>{
    const section=ms.units[i].sections[0]
    const questions=exercisesOf(m)
    assert.equal(section.coords.length,questions.length)
    return questions.map((question,j)=>{
      const [page,y]=section.coords[j]
      return {question,position:[start[2]+section.start+page,Math.max(0,y-24)]}
    })
  })
  const targets=[...start.slice(0,3),1]
  const tabs='<div class="switch">'+targets.map((k,i)=>'<span data-p="'+k+'"><i>0'+(i+1)+'</i>'+partNames[i]+'</span>').join('')+'</div>'
  const links=[],topics={},numbers={},cards={}
  const master=ns.units.map((c,i)=>{
    const all=local.topics.filter(x=>x.chapter===c.id)
    const chapter=xs.units[i]
    const rel=methodList.filter(m=>methodChapter(m)===c.id)
    assert.equal(chapter.id,c.id)
    assert.ok(rel.length,c.id)
    const a=start[0]+c.sections[0].start,b=start[1]+chapter.sections[0].start
    const u=ms.units.find(v=>v.id===rel[0].id)
    assert.ok(u)
    const m=start[2]+u.sections[0].start
    const ids=all.map(q=>q.id)
    numbers[c.id]=ids.flatMap(id=>[id,id,id])
    assert.deepEqual(all.map(q=>q.title),c.topics)
    for(const [j,tp] of all.entries()){
      const [offset,y]=chapter.sections[0].coords[3*j]
      const task=tasks.find(({question:q})=>q.topic===tp.id)??tasks.find(({question:q})=>q.focus.related.includes(tp.id))
      assert.ok(task,'无关联大题 '+tp.id)
      const sheet=meta.findIndex(s=>s.rows.some(row=>row.id===tp.id))
      topics[tp.id]={title:tp.title,page:a+j,related:tp.walk.links,practice:[b+offset,Math.max(0,y-24)],
        method:task.position,question:task.question.id,
        formula:sheet<0?null:start[3]+sheet}
    }
    const first=c.subject!==ns.units[i-1]?.subject
    return '<div class="index'+(first?' starts':'')+'"><span class="seq">'+digits(i+1)+'</span><span class="type">'+(first?c.subject:'')+'</span>'+
      jump(a,c.title,'title')+jump(a,all.length+' 讲','amt')+jump(b,chapter.count+' 题','amt')+jump(m,rel.length+' 组','amt')+'</div>'
  }).join('')
  for(const m of methodList)cards[m.id]=exercisesOf(m).map(v=>v.topic)
  const sheets=meta.map((s,i)=>{
    const first=s.subject!==meta[i-1]?.subject
    let summary=s.rows[0].label+'、'+s.rows[1].label
    if(summary.length>=15)summary=s.rows[0].label
    return '<div data-p="'+(start[3]+i)+'" class="index formulas'+(first?' starts':'')+'"><span class="seq">'+digits(i+1)+'</span><span class="type">'+(first?s.subject:'')+'</span><span class="title">'+esc(s.title)+'</span><span class="summary">'+esc(summary)+'</span><span class="amt">'+s.rows.length+' 条</span></div>'
  }).join('')
  const heading=(title,sub,no)=>'<header><b>考研数学复习室</b><span>合订本　/　'+no+'</span></header><div class="hero"><h1><span>'+label+'</span>'+title+'</h1><div>'+sub+'</div>'+curve+'</div>'+tabs
  const foot=(title,help)=>'<div class="about"><b>'+title+'</b>'+help+'</div><footer><span>考研数学复习室　·　'+label+'自学合订本</span><span>点页顶导航切换分册，分册沿用各自页码</span></footer>'
  const body='<section style="--h:'+Math.min(10.45,168/ns.units.length)+'mm">'+
    heading('自学合订本',local.topics.length+' 个考点　/　'+local.original.length+' 道原创题　/　共 '+total+' 页','01')+
    '<h2>按章复习<span>点章名读讲义，点题量进练习，点组数做专题</span></h2>'+
    '<div class="index head"><span>序</span><span>科目</span><span>章节</span><span class="amt">精讲</span><span class="amt">基础</span><span class="amt">专题</span></div>'+master+
    foot('自学建议','读完讲义，点页顶的“配套练习”做三道题。点绿色题号在题目和解析之间切换，点“看讲义”回到考点。页脚的关联考点也可直接跳转。')+'</section>'+
    '<section style="--h:'+Math.min(9,170/meta.length)+'mm">'+
    heading('公式索引',meta.length+' 张速查表　/　'+meta.reduce((a,s)=>a+s.rows.length,0)+' 条公式与条件','02')+
    '<h2>按用途速查<span>点整行打开速查表，点表内条目名看推导</span></h2>'+
    '<div class="index formulas head"><span>序</span><span>科目</span><span>速查表</span><span>前列条目</span><span class="amt">条数</span></div>'+sheets+
    foot('试着回忆','先只看条目名，自己写出公式和成立条件。再查右栏核对条件，最后回到配套讲义，通过例题检查自己能否用对。')+'</section>'
  const page=await browser.newPage({locale:'zh-CN'})
  await page.emulateMedia({media:'print'})
  await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"/><style>'+styles+extra+'</style><body>'+body+'</body></html>')
  const audit=await page.evaluate(async()=>{
    await document.fonts.ready
    const out=[],errors=[]
    for(const [i,p] of [...document.querySelectorAll('section')].entries()){
      const a=p.getBoundingClientRect()
      if(p.querySelector('footer').getBoundingClientRect().bottom>a.bottom-31)errors.push(['footer',i])
      for(const span of p.querySelectorAll('.index span')){
        if(span.scrollWidth>span.clientWidth+1||span.getBoundingClientRect().height>span.parentNode.getBoundingClientRect().height+1)errors.push([i,span.innerText])
      }
      for(const item of p.querySelectorAll('[data-p]')){
        const b=item.getBoundingClientRect()
        out.push([i,(b.left-a.left)/a.width,(b.top-a.top)/a.height,(b.right-a.left)/a.width,(b.bottom-a.top)/a.height,Number(item.dataset.p)])
      }
    }
    return {out,errors}
  })
  assert.deepEqual(audit.errors,[])
  links.push(...audit.out)
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:false})
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,2)
  await page.close()
  await writeFile(join(folder,'contents.pdf'),pdf)
  await writeFile(join(folder,'manifest.json'),JSON.stringify({t,label,start,total,links,meta,topics,numbers,cards},null,2))
  console.log(label,total,'页',links.length,'个总目录链接')
}
const browser=await openBrowser()
try{
  for(const t of (process.argv[2]?[Number(process.argv[2])]:[2,1,3]))await volume(browser,t)
}finally{await browser.close()}
