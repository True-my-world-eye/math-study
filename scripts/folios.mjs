// node --import tsx scripts/folios.mjs [notes|exercises|methods] [2|1|3]
// Render the public build and record page locations. Python merges the sections and sets bookmarks.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {dataFor} from '../src/core/library.ts'
import {methodsFor} from '../src/core/methods.ts'
import {names,subjectName} from '../src/core/model.ts'
import {openBrowser,openServer,root} from '../e2e/browser.mjs'
import {contents} from './index-pages.mjs'

const args=process.argv.slice(2)
const targets=['notes','exercises','methods'].filter(k=>!args[0]||args[0]==='all'||args[0]===k)
const tracks=[2,1,3].filter(n=>!args[1]||Number(args[1])===n)
if(!targets.length||!tracks.length)throw Error('请选择 notes、exercises、methods、all，以及可选的卷种 1/2/3')
const cache=join(root,'.generated','folios')
const server=await openServer(true)
const pageCount=pdf=>pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
const browser=await openBrowser().catch(async e=>{await server.stop();throw e})

async function inspect(page,route,unit,part){
  await page.emulateMedia({media:'screen'})
  await page.goto('about:blank')
  await page.goto(server.url+'/#/print/'+route,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('.print-pages:not(.not-ready),.empty strong,.empty p')
  await page.emulateMedia({media:'print'})
  const info=await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    const rows=[...document.querySelectorAll('.print-pages .print-page')]
    const problems=[],sizes=[],used=[],coords=[]
    if(!rows.length||document.querySelector('.empty'))return {problems:['打印不可用 '+document.querySelector('.empty')?.innerText],errors:0}
    for(const [j,el] of rows.entries()){
      const r=el.getBoundingClientRect()
      const footer=el.querySelector('.folio-foot,.pr-footer').getBoundingClientRect()
      const body=el.querySelector('.folio-body,.pr-body')
      const box=body.getBoundingClientRect()
      const last=body.lastElementChild.getBoundingClientRect().bottom
      const at=el.dataset.note||j
      const bottom=footer.top-1
      if(last>bottom||footer.bottom>r.bottom||body.scrollWidth>body.clientWidth+1)problems.push([at,'边距',last-bottom,footer.bottom-r.bottom,body.scrollWidth-body.clientWidth])
      for(const k of el.querySelectorAll('.katex-html')){
        const b=k.getBoundingClientRect()
        if(b.left<box.left-1||b.right>box.right+1||b.bottom>bottom||b.top<r.top)problems.push([at,'公式出界',k.innerText.slice(0,55),b.left-box.left,b.right-box.right,b.bottom-bottom])
      }
      if(el.dataset.note){
        sizes.push(Number.parseFloat(getComputedStyle(body).fontSize)*.75)
        used.push((last-box.top)/(bottom-box.top))
      }
      for(const q of el.querySelectorAll('.pr-question'))coords.push([j,(q.getBoundingClientRect().top-r.top)*.75])
    }
    return {sizes,used,problems,coords,total:rows.length,count:rows.reduce((n,r)=>n+r.querySelectorAll('.pr-question').length,0),errors:document.querySelectorAll('.katex-error,.img-error').length}
  })
  assert.equal(info.errors,0)
  assert.deepEqual(info.problems,[],route+' '+JSON.stringify(info.problems.slice(0,12)))
  if(part==='notes')assert.equal(info.total,unit.count,route)
  else assert.equal(info.count,unit.count,route)
  return info
}
async function render(t,kind){
  const out=join(cache,t+'-'+kind)
  await mkdir(out,{recursive:true})
  const data=dataFor(t,[],[],[])
  const methods=kind==='methods'
  const groups=methods?methodsFor(t):data.chapters
  const parts=kind==='notes'?['notes']:['paper','answers']
  const units=groups.map(c=>{
    const topics=data.topics.filter(f=>f.chapter===c.id)
    const count=methods?3:kind==='notes'?topics.length:topics.length*3
    return {subject:subjectName(c.subject,t),id:c.id,title:c.title,count,topics:topics.map(t=>t.title),sections:[]}
  })
  const files=[],stats={sizes:[],used:[]},problems=[]
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1350,height:970},serviceWorkers:'block'})
  await page.addInitScript(n=>{if(location.protocol==='http:')localStorage.setItem('room:track',String(n))},t)
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url())&&(!r.url().startsWith(server.url+'/')||r.url().includes('/local/')&&r.url().endsWith('.webp')))problems.push(r.url())})
  await page.emulateMedia({media:'print'})
  const covers=Math.ceil(units.length/26)
  let cursor=covers
  for(const part of parts)for(const unit of units){
    const id=unit.id
    const route=part==='notes'?'notes/'+id:(methods?'method-':'chapter-')+id+'/'+part
    const file=id+'-'+part+'.pdf'
    let pdf,info
    if(process.env.MATH_REUSE_PAGES==='1'){
      try{
        info=JSON.parse(await readFile(join(out,file+'.json'),'utf8'))
        if(info.start===cursor)pdf=await readFile(join(out,file))
      }catch{pdf=null}
    }
    if(!pdf){
      info=await inspect(page,route,unit,part)
      await page.evaluate(({cursor,notes})=>{
        const rows=[...document.querySelectorAll('.print-pages .print-page')]
        for(const [i,row] of rows.entries()){
          const span=row.querySelector('.folio-foot span,.pr-footer span:last-child')
          span.textContent=(notes?'考研数学复习室　 ·　 ':'')+'目录　/　'+(cursor+i+1)
          span.style.color='#145b50'
          for(const n of row.querySelectorAll('.pr-item-head b'))n.style.color='#145b50'
        }
      },{cursor,notes:part==='notes'})
      info.start=cursor
      pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:false})
      assert.equal(pageCount(pdf),info.total,route+' 分页')
      await writeFile(join(out,file),pdf)
      await writeFile(join(out,file+'.json'),JSON.stringify(info))
    }
    files.push(file)
    unit.sections.push({start:cursor,count:info.total,part,coords:info.coords})
    stats.sizes.push(...info.sizes)
    stats.used.push(...info.used)
    cursor+=info.total
    if(files.length%10===0)console.log(names[t],kind,files.length+'/'+(units.length*parts.length),'已核对',cursor,'页')
  }
  assert.deepEqual(problems,[])
  await page.close()
  const title=names[t]+'-'+({notes:'考点精讲',exercises:'基础训练',methods:'大题专题'})[kind]
  const meta={title,kind,t,label:names[t],files,units,pages:cursor,covers}
  const links=await contents(browser,out,meta)
  await writeFile(join(out,'manifest.json'),JSON.stringify({...meta,links,stats},null,2)+'\n')
  const note=kind==='notes'?' 最小字号 '+Math.min(...stats.sizes).toFixed(2)+' pt，最少占高 '+(Math.min(...stats.used)*100).toFixed(0)+'%':''
  console.log(title,cursor,'页',note)
}
try{
  for(const t of tracks)for(const kind of targets)await render(t,kind)
}finally{
  await browser.close()
  await server.stop()
}
