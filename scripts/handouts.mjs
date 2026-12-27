import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {openBrowser,openServer,root} from '../e2e/browser.mjs'

// Reuse the same browser print layout as the local app. The service never mounts personal sources.
const sheets=JSON.parse(await readFile(resolve(root,'.generated/reference.json'),'utf8'))
const library=JSON.parse(await readFile(resolve(root,'.generated/library.json'),'utf8'))
const topics=new Map(library.topics.map(v=>[v.id,v]))
const output=resolve(root,'成品')
const server=await openServer(true)
let browser
const files=[]
try{
  browser=await openBrowser()
  for(const [num,label] of [['2','数二'],['1','数一'],['3','数三']]){
    const counts=sheets.map(s=>s.rows.filter(r=>topics.get(r.topic)?.scope.includes(num)).length).filter(Boolean)
    const page=await browser.newPage({locale:'zh-CN',viewport:{width:1400,height:900},serviceWorkers:'block'})
    await page.addInitScript(n=>localStorage.setItem('room:track',n),num)
    await page.emulateMedia({media:'print'})
    const errs=[]
    page.on('pageerror',e=>errs.push(e.message))
    await page.goto(server.url+'/#/tables?all=1')
    await page.waitForSelector('.all-pages .formula-sheet:last-of-type')
    const report=await page.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      const overflow=[]
      const count=[...document.querySelectorAll('.formula-sheet')].map(s=>{
        if(s.getBoundingClientRect().height>1122||s.scrollWidth>s.clientWidth+2)overflow.push([s.dataset.table,s.getBoundingClientRect().height,s.scrollWidth])
        const lines=[...s.querySelectorAll('.reference-line:not(.row-label)')]
        for(const r of lines){
          const formulas=[...r.querySelectorAll('.math-inline,.math-block')]
          const cells=[...r.querySelectorAll('.line-math,.line-title,.line-usage')]
          if(!formulas.length||cells.some(el=>el.scrollWidth>el.clientWidth+2)||formulas.some(el=>el.scrollWidth>el.parentElement.clientWidth+2)){
            overflow.push([s.dataset.table,r.querySelector('.line-title').innerText,formulas.map(el=>[el.scrollWidth,el.parentElement.clientWidth])])
          }
        }
        return lines.length
      })
      return {count,overflow,errors:document.querySelectorAll('.katex-error').length}
    })
    assert.deepEqual(errs,[])
    assert.deepEqual(report.count,counts)
    assert.equal(report.errors,0)
    assert.deepEqual(report.overflow,[],label+' 排印范围 '+JSON.stringify(report.overflow))
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:false})
    const total=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
    assert.equal(total,counts.length,label+' 分页')
    files.push([resolve(output,label+'-公式速查表.pdf'),pdf])
    console.log(label,total,'页',counts.reduce((s,v)=>s+v),'条',pdf.length,'bytes')
    await page.close()
  }
  await mkdir(output,{recursive:true})
  for(const [name,pdf] of files)await writeFile(name,pdf)
}finally{
  await browser?.close()
  await server.stop()
}
