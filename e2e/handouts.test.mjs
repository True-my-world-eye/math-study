import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {openBrowser,openServer,room,link,visible,noOverflow,root} from './browser.mjs'
let browser,server
before(async()=>{browser=await openBrowser();server=await openServer()})
after(async()=>{await browser?.close();await server?.stop()})
const done=p=>visible(p.locator('.print-pages:not(.not-ready)'))
const show=p=>p.locator('.print-pages:not(.not-ready)')
const lib=JSON.parse(readFileSync(resolve(root,'.generated/topics.json'),'utf8'))
const big=process.env.MATH_ALL_COPIES==='1'
const label=['','数一','数二','数三']
test('首页进入知识库，章节讲义可留空追问，能打印课后题、答题卡和答案',async t=>{
  const {page:p,go}=await room(t,browser,server.url)
  await go('study')
  await link(p,'讲义与打印').click()
  await visible(p.locator('.handout-row').first())
  const row=p.locator('.handout-row').filter({hasText:'二重积分'})
  await link(row,'讲义 6 页').click()
  await done(p)
  assert.equal(await show(p).locator('.folio').count(),6)
  await link(p,'追问留白').click()
  await visible(show(p).locator('.folio-lines').first())
  assert.equal(await show(p).getByText('参考思路',{exact:true}).count(),0)
  await link(p,'显示追问答案').click()
  await visible(show(p).getByText('参考思路',{exact:true}).first())
  await link(p,'本章习题').click()
  await visible(show(p).locator('.pr-question').nth(17))
  assert.equal(await show(p).locator('.explanation,.answer-key').count(),0)
  await link(p,'答题卡').click()
  await visible(show(p).locator('.pr-write').nth(5))
  await link(p,'参考解析').click()
  await visible(show(p).locator('.explanation').nth(17))
  await link(p,'返回章节').click()
  await link(p,'打印讲义').click()
  await done(p)
  await go('topic/equivalent')
  await link(p,'打印本页').click()
  await done(p)
  assert.equal(await p.locator('.folio').count(),1)
  await visible(p.locator('[data-note=equivalent]'))
  await link(p,'返回考点').click()
  await p.waitForURL(/\/topic\/equivalent$/)
  await go('print/notes/p08')
  await visible(p.locator('.empty strong'))
  await go('print/notes/c01?topic=rank')
  await visible(p.locator('.empty strong'))
  await noOverflow(p)
})
for(const [n,width,ids] of [[1,1366,['c12','l05','p08']],[2,320,['c01','l06']],[3,768,['c13','p03']]]){
  test(label[n]+' 讲义和习题装订，PDF 页数、公式边界和目录跳转 '+width,async t=>{
    const {page:p,go}=await room(t,browser,server.url,{viewport:{width,height:885}})
    await p.addInitScript(n=>{if(location.protocol==='http:')localStorage.setItem('room:track',String(n))},n)
    const topics=lib.filter(v=>v.scope.includes(String(n)))
    const chapters=[...new Set(topics.map(v=>v.chapter))]
    await go('handouts')
    await visible(p.locator('.handout-row').last())
    assert.equal(await p.locator('.handout-row').count(),chapters.length)
    await noOverflow(p)
    for(const id of big?chapters:ids){
      await go('print/notes/'+id)
      const group=topics.filter(v=>v.chapter===id)
      await visible(p.locator('[data-booklet='+id+'] .print-pages:not(.not-ready)'))
      assert.equal(await p.locator('.folio').count(),group.length)
      await noOverflow(p)
      const bad=await p.locator('.folio').evaluateAll(rows=>rows.flatMap(p=>{
        const b=p.querySelector('.folio-body'),last=b.lastElementChild.getBoundingClientRect()
        const low=p.querySelector('.folio-foot').getBoundingClientRect().top
        return p.querySelector('.folio-head').scrollHeight>p.querySelector('.folio-head').clientHeight+1||
          b.querySelectorAll('.folio-definition').length<2||!b.querySelector('.folio-purpose')||!p.querySelector('.folio-source')||
          b.scrollWidth>b.clientWidth+1||last.bottom>low||!b.querySelector('.folio-example')||!b.querySelector('.folio-ask')?[p.dataset.note]:[]
      }))
      assert.deepEqual(bad,[])
      const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true})
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length,group.length)
    }
    await go('handouts')
    await visible(p.locator('.handout-row').first())
    if(existsSync(resolve(root,'成品',label[n]+'-考点精讲.pdf'))){
      await visible(p.locator('.handout-files a[href$="-notes.pdf"]'))
      const [download]=await Promise.all([p.waitForEvent('download'),p.locator('.handout-files a[href$="-notes.pdf"]').click()])
      assert.equal(download.suggestedFilename(),label[n]+'-考点精讲.pdf')
      const bytes=readFileSync(await download.path())
      assert.ok(bytes.equals(readFileSync(resolve(root,'成品',download.suggestedFilename()))))
    }
    const name=label[n]+'-自学合订本.pdf'
    if(existsSync(resolve(root,'成品',name))){
      const link=p.locator('.volume-download')
      await visible(link)
      assert.equal(await link.getAttribute('download'),name)
      assert.equal(await link.getAttribute('href'),'/documents/'+n+'-volume.pdf')
      const [download]=await Promise.all([p.waitForEvent('download'),link.click()])
      assert.equal(download.suggestedFilename(),name)
      assert.ok(readFileSync(await download.path()).equals(readFileSync(resolve(root,'成品',name))))
    }
    await noOverflow(p)
  })
}
test('下载服务仅提供声明的成品，不映射文件夹或用户材料',async()=>{
  for(const path of ['/documents/2-notes-test.pdf','/documents/12-notes.pdf','/documents/2-lecture.pdf','/documents/','/local/books/2-notes.pdf','/documents/2-notes.pdf%5canything.pdf','/documents/2-notes.pdf%3Atest']){
    assert.ok([403,404,400].includes((await fetch(server.url+path)).status),path)
  }
  for(let i=1;i<=3;i++)for(const [id,tag] of [['volume','自学合订本'],['notes','考点精讲'],['exercises','基础训练'],['methods','大题专题'],['formulas','公式速查表']]){
    const r=await fetch(server.url+'/documents/'+i+'-'+id+'.pdf',{method:'HEAD'})
    const path=resolve(root,'成品',label[i]+'-'+tag+'.pdf')
    if(!existsSync(path)){assert.equal(r.status,404);continue}
    assert.equal(r.status,200)
    assert.equal(r.headers.get('content-type'),'application/pdf')
    assert.ok(r.headers.get('content-disposition').startsWith('attachment;'))
    assert.equal(Number(r.headers.get('content-length')),readFileSync(path).length)
  }
})
