import {after,before,test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,link,visible,noOverflow,local} from './browser.mjs'
let server,browser
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})
const full=process.env.MATH_ALL_COPIES==='1'
const prepared='.print-pages:not(.not-ready) .gp-header'
const preview=(page)=>visible(page.locator(prepared).first())
const path=ids=>'print/guides/'+ids.join(',')

test('研读页打印保持筛选、切换题解与遮解，单题可返回，保留后旧链接失效',{skip:!local,timeout:50000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width:360,height:820}})
  await go('papers/solutions?year=2026&sort=asc')
  await visible(page.locator('.atlas-count'))
  await noOverflow(page)
  await link(page,'打印本页').click()
  await preview(page)
  assert.equal(await page.locator('.gp-stem').count(),12)
  assert.equal(await page.locator('.gp-lead,.gp-step,.gp-proof,.gp-transfer').count(),0)
  assert.equal(await button(page,'只打题面').getAttribute('aria-pressed'),'true')
  await noOverflow(page)
  await button(page,'先练后查').click()
  await page.waitForURL(/layout=both/)
  await visible(page.locator('.print-pages:not(.not-ready) .gp-transfer').last())
  assert.equal(await page.locator('.gp-stem').count(),24)
  assert.equal(await page.locator('.gp-transfer').count(),12)
  assert.equal(await page.locator('.print-page').first().locator('.gp-proof,.gp-lead').count(),0)
  const count=await page.locator('.print-page').count()
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:false})
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,count)
  await link(page,'返回研读').click()
  await visible(page.locator('.atlas-count'))
  assert.match(page.url(),/year=2026/)
  await link(page,'打印所选年份 22 题').click()
  await preview(page)
  assert.equal(await page.locator('.gp-stem').count(),22)
  await go('question/p2-2026-22?view=guide')
  await visible(link(page,'打印讲解'))
  await link(page,'打印讲解').click()
  await preview(page)
  await visible(page.locator('.gp-transfer'))
  await noOverflow(page)
  await link(page,'返回题目').click()
  await visible(link(page,'打印讲解'))
  await go('paper/2026')
  await button(page,'2026 数二 · 保留本卷').first().click()
  await button(page.getByRole('dialog'),'保留本卷').click()
  await visible(button(page,'2026 数二 · 解除保留').first())
  await go(path(['p2-2025-01','p2-2026-22']))
  await visible(page.getByText('这组题暂时不能生成研读讲义'))
  assert.equal(await page.locator('.gp-stem,.gp-step').count(),0)
})

test('按真题编号验证每道研读讲义的题面、公式、图表与页边界',{skip:!local,timeout:480000},async t=>{
  const issues=[]
  let lessons=0,pages=0,pictures=0
  for(const track of [1,2,3]){
    const {page,go}=await room(t,browser,server.url,{viewport:{width:1220,height:820},serviceWorkers:'block'})
    await page.addInitScript(value=>{
      localStorage.setItem('room:track',String(value))
      localStorage.setItem('room:font','21')
    },track)
    const map=JSON.parse(readFileSync('.generated/coaching-'+track+'.json','utf8'))
    const pending=Object.keys(map).filter(k=>full||map[k].guide.stem.crops?.length||map[k].guide.supplement||k.includes('-2026-')||k.includes('-2027-')||map[k].kind==='judge')
    await page.emulateMedia({media:'print'})
    for(let i=0;i<pending.length;i+=18){
      const ids=pending.slice(i,i+18)
      await go(path(ids))
      await visible(page.locator('.print-pages:not(.not-ready) [data-id="'+ids[0]+'"]'))
      const results=await page.locator('.print-pages').evaluate(el=>{
        const all=selector=>[...el.querySelectorAll(selector)]
        const errors=[]
        for(const sheet of all('.gp-print')){
          const footer=sheet.querySelector('.gp-footer').getBoundingClientRect()
          const body=sheet.querySelector('.gp-body').getBoundingClientRect()
          const head=sheet.querySelector('.gp-header').getBoundingClientRect()
          if(head.bottom>body.top||footer.top<body.bottom-1||sheet.scrollWidth>sheet.clientWidth+1)errors.push([sheet.dataset.id,'整页溢出'])
          for(const child of sheet.querySelectorAll('.gp-block,.gp-step p,.gp-header,.gp-footer,.gp-picture,.pr-rules,.katex-html .base')){
            const r=child.getBoundingClientRect()
            if(r.left<body.left-1||r.right>body.right+1||!child.matches('.gp-footer,.gp-header')&&r.bottom>footer.top-1){
              errors.push([sheet.dataset.id,child.className,(child.innerText||'').slice(0,28),Math.round(r.right-body.right),Math.round(r.bottom-footer.top)])
              if(errors.length>25)break
            }
          }
        }
        for(const img of all('img')){
          const frame=img.closest('.question-figure')
          if(!img.complete||!img.naturalWidth||frame.offsetWidth<10||frame.offsetHeight<5)errors.push([img.alt,'题图尺寸'])
        }
        for(const s of all('b,strong,h1,h2')){
          const rgb=getComputedStyle(s).color.match(/\d+/g)
          if(!rgb||rgb.slice(0,3).every(v=>+v>165))errors.push([s.closest('.gp-print')?.dataset.id,'打印文字过浅',s.innerText.slice(0,20)])
        }
        return {errors,lessons:all('.gp-stem').map(s=>s.closest('.gp-print').dataset.id),pages:all('.gp-print').length,
          images:all('img').length,steps:all('.gp-step').length,broken:all('.img-error,.katex-error,.figure-failed').length}
      })
      assert.equal(results.broken,0)
      assert.deepEqual(results.lessons,ids)
      assert.equal(results.images,ids.reduce((n,id)=>n+(map[id].guide.stem.crops?.length??0),0))
      assert.equal(results.steps,ids.reduce((n,id)=>n+map[id].guide.steps.length,0))
      issues.push(...results.errors)
      lessons+=ids.length;pages+=results.pages;pictures+=results.images
    }
    await page.close()
    t.diagnostic('数学'+track+' 核验 '+pending.length+' 份，累计 '+issues.length+' 处排版异常')
  }
  t.diagnostic(lessons+' 道试题，'+pages+' 页，'+pictures+' 处原图')
  if(full)assert.equal(lessons,3130)
  assert.deepEqual(issues.slice(0,50),[])
})

test('练习版的课堂题与核对页分开，打印后仍保持筛选条件',{skip:!local,timeout:50000},async t=>{
  const {page,go}=await room(t,browser,server.url,{viewport:{width:320,height:812}})
  for(const [mode,label] of [['changes','打印变式'],['steps','打印小问']]){
    await go('papers/solutions?view='+mode+'&year=2026')
    await link(page,label).click()
    await preview(page)
    assert.equal(await page.locator('.gp-challenge').count(),12)
    assert.equal(await page.locator('.gp-drill-key').count(),12)
    assert.equal(await page.locator('.gp-challenge .gp-pick').count(),mode==='steps'?36:0)
    const count=await page.locator('.print-page').count()
    assert.ok(count>=13&&count<24)
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:false})
    assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,count)
    await noOverflow(page)
    await link(page,'返回研读').click()
    await visible(page.locator('.atlas-count'))
    assert.ok(page.url().endsWith('view='+mode+'&year=2026'))
  }
})

test('按原题核对三卷练习版题面、答案、图表、页界与排版',{skip:!local,timeout:900000},async t=>{
  const errors=[]
  for(const track of [1,2,3]){
    const {page,go}=await room(t,browser,server.url,{viewport:{width:1180,height:820},serviceWorkers:'block'})
    await page.addInitScript(value=>localStorage.setItem('room:track',String(value)),track)
    const map=JSON.parse(readFileSync('.generated/coaching-'+track+'.json','utf8'))
    await page.emulateMedia({media:'print'})
    for(const mode of ['steps','changes']){
      const pending=Object.keys(map).filter(id=>(mode==='steps'?map[id].guide.card:map[id].guide.transfer)&&
        (full||map[id].guide.stem.crops?.length||id.includes('-2026-')||id.includes('-2027-')||id.endsWith('-18')))
      for(let i=0;i<pending.length;i+=24){
        const ids=pending.slice(i,i+24)
        await go(path(ids)+'?layout='+mode)
        await visible(page.locator('.print-pages:not(.not-ready) [data-id="'+ids[0]+'"]'))
        const result=await page.locator('.print-pages').evaluate(el=>{
          const list=s=>[...el.querySelectorAll(s)]
          const notes=[]
          let solved=false
          for(const sheet of list('.gp-print')){
            if(sheet.dataset.id==='keys')solved=true
            if(solved&&sheet.dataset.id!=='keys')notes.push([sheet.dataset.id,'答案出现在题目前'])
            const footer=sheet.querySelector('.gp-footer').getBoundingClientRect()
            const body=sheet.querySelector('.gp-body').getBoundingClientRect()
            if(sheet.scrollWidth>sheet.clientWidth+1||body.bottom>footer.top+1)notes.push([sheet.dataset.id,'整页溢出'])
            for(const child of sheet.querySelectorAll('.gp-block,.gp-header,.gp-footer,.gp-picture,.pr-rules,.katex-html .base,.gp-pick')){
              const r=child.getBoundingClientRect()
              if(r.left<body.left-1||r.right>body.right+1||!child.matches('.gp-footer,.gp-header')&&r.bottom>footer.top-1){
                notes.push([child.closest('[data-key]')?.dataset.key||sheet.dataset.id,child.className,Math.round(r.right-body.right),Math.round(r.bottom-footer.top)])
              }
            }
          }
          return {notes,questions:list('.gp-challenge').map(n=>n.closest('.gp-print').dataset.id),
            keys:list('.gp-drill-key').map(n=>n.dataset.key),stems:list('.gp-stem').length,
            images:list('img').filter(n=>n.naturalWidth).length,broken:list('.img-error,.katex-error,.figure-failed,.gp-step,.gp-transfer').length,
            answers:list('.gp-drill-key').map(v=>[...v.querySelectorAll('.gp-pick>b')].filter(n=>n.textContent.includes('正确')).length)}
        })
        assert.equal(result.broken,0)
        assert.equal(result.stems,ids.length)
        assert.deepEqual(result.questions,ids)
        assert.deepEqual(result.keys,ids)
        assert.ok(result.answers.every(n=>n===(mode==='steps'?1:0)))
        assert.equal(result.images,ids.reduce((n,id)=>n+(map[id].guide.stem.crops?.length??0),0))
        errors.push(...result.notes)
      }
      t.diagnostic('数学'+track+' '+mode+' '+pending.length+' 份，累计 '+errors.length+' 处排版异常')
    }
    await page.close()
  }
  assert.deepEqual(errors.slice(0,50),[])
})
