import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {openBrowser,openServer,room,button,link,visible,noOverflow} from './browser.mjs'

let b,s
before(async()=>{b=await openBrowser();s=await openServer()})
after(async()=>{await b?.close();await s?.stop()})

const lesson=(p,id)=>visible(p.locator('.lesson-paper[data-topic="'+id+'"]'))
const courseTotal=[0,248,151,203]
const unitTotal=[0,26,15,24]
for(const [n,w,last] of [[2,1350,'gram'],[1,320,'test-variance'],[3,768,'mle-boundary']])test('数'+n+' 查阅不改书签、切换详略、顺读与跳读补漏 '+w,async t=>{
  const {page:p,go}=await room(t,b,s.url,{viewport:{width:w,height:855}})
  await p.addInitScript(n=>{if(location.protocol==='http:')localStorage.setItem('room:track',String(n))},n)
  await go('')
  await p.locator('.hub-course .btn').click()
  await lesson(p,'domain')
  assert.match(p.url(),/course=1/)
  assert.equal(await button(p,'完整讲解').getAttribute('aria-pressed'),'true')
  await noOverflow(p)
  await button(p,'读完并进入下一节').click()
  await lesson(p,'compose')
  await link(p,'切换到查阅').click()
  await visible(p.locator('.course-join'))
  assert.equal(await button(p,'考点精读').getAttribute('aria-pressed'),'true')
  await button(p,'考前速查').click()
  await p.locator('.course-join').click()
  await visible(p.locator('.course-reader'))
  assert.equal(await button(p,'完整讲解').getAttribute('aria-pressed'),'true')
  await go('')
  await p.locator('.hub-topic-grid a[href="#/topic/equivalent"]').click()
  await lesson(p,'equivalent')
  assert.equal(await p.locator('.reader-supplement').getAttribute('open'),null)
  await p.locator('.reader-supplement summary').first().click()
  await p.locator('.reading-aside a[href*="resources"]').click()
  await visible(p.locator('.reading-related'))
  assert.match(await p.locator('.reading-related').innerText(),/等价无穷小/)
  await go('course')
  await visible(p.locator('.course-bookmark'))
  assert.equal(await p.locator('.course-now .btn.primary').getAttribute('href'),'#/topic/compose?course=1')
  assert.equal(await link(p.locator('.course-now'),'只练已读考点').getAttribute('href'),'#/custom?studied=1')
  assert.match(await p.locator('.course-bookmark').textContent(),new RegExp('1 / '+courseTotal[n]))
  await button(p,'全部展开').click()
  assert.equal(await p.locator('.unit-row').count(),courseTotal[n])
  assert.equal(await p.locator('.course-unit').count(),unitTotal[n])
  assert.equal(await p.locator('.unit-row[href*="topic/stokes?"]').count(),Number(n===1))
  assert.equal(await p.locator('.unit-row[href*="topic/marginal?"]').count(),Number(n===3))
  assert.equal(await p.locator('#unit-c03 .unit-row[href*="/hospital?"]').count(),1)
  await button(p,'只看未读').click()
  assert.equal(await p.locator('.unit-row').count(),courseTotal[n]-1)
  await p.locator('.unit-row').last().click()
  await lesson(p,last)
  await button(p,'读完并查看进度').click()
  await visible(p.locator('.course-report'))
  assert.equal(await link(p,'补读第一处').getAttribute('href'),'#/topic/compose?course=1')
  await noOverflow(p)
  await link(p,'补读第一处').click()
  await lesson(p,'compose')
  await p.reload()
  await lesson(p,'compose')
  await noOverflow(p)
})

test('覆盖每篇导读及变式，检查卷种筛选、链接与手机公式',async t=>{
  const {page:p,go}=await room(t,b,s.url,{viewport:{width:360,height:836}})
  await p.addInitScript(()=>{if(location.protocol==='http:')localStorage.setItem('room:font','20')})
  await go('resources')
  const checked=new Set()
  for(const [n,name] of [[2,'数二'],[1,'数一'],[3,'数三']]){
    if(n!==2){
      await button(p.locator('.topbar'),name).click()
      await visible(p.locator('.hub-course'))
      await go('resources')
    }
    await visible(p.locator('.reading-nav'))
    const ids=await p.locator('.reading-select option').evaluateAll(v=>v.map(o=>o.value))
    assert.equal(ids.length,unitTotal[n])
    let total=0
    for(const id of ids){
      await p.locator('.reading-select select').selectOption(id)
      await visible(p.locator('.reading-title a[href="#/chapter/'+id+'"]'))
      await visible(p.locator('.reading-proof'))
      total+=await p.locator('.reading-entry a[href^="#/topic/"]').count()
      const refs=await p.locator('.reading-sources a.reading-reference').evaluateAll(rows=>rows.map(a=>[a.protocol,a.target,a.rel]))
      assert.ok(refs.length>=2&&refs.every(([scheme,target,rel])=>scheme==='https:'&&target==='_blank'&&rel.includes('noreferrer')))
      if(!checked.has(id)){
        checked.add(id)
        await p.locator('.reading-try summary').click()
        await visible(p.locator('.reading-try details[open] p'))
        await noOverflow(p)
      }
    }
    assert.equal(total,courseTotal[n])
  }
  assert.equal(checked.size,27)
  await p.locator('.reading-nav input').fill('浙江大学')
  await visible(p.locator('.reading-search'))
  assert.equal(await p.locator('.reading-search article').count(),7)
  await p.locator('.reading-nav input').fill('差分')
  await p.locator('.reading-search article button',{hasText:'经济'}).click()
  await visible(p.locator('.reading-try'))
  await p.locator('.reading-proof a[href="#/topic/marginal"]').click()
  await lesson(p,'marginal')
  await p.locator('.lesson-pick a[href^="#/custom"]').click()
  await visible(p.locator('.mix-range'))
  assert.equal(await p.locator('.mix-checkboxes input:checked').count(),1)
})

test('随堂练习从中途返回、继续作答、交卷后顺读下一节，旧记录不挤占书签',async ctx=>{
  const {page:p,go}=await room(ctx,b,s.url,{viewport:{width:360,height:825}})
  await go('course')
  await p.locator('#unit-c01 a[href^="#/custom"]').click()
  await visible(p.locator('.mix-checkboxes'))
  assert.equal(await p.locator('.mix-checkboxes input:checked').count(),18)
  await go('topic/domain?course=1')
  const jump=p.getByLabel('定位本节内容')
  await jump.selectOption('example')
  await p.waitForFunction(()=>{const el=document.querySelector('.example-block');return el&&el.getBoundingClientRect().y<innerHeight/2})
  await noOverflow(p)
  await jump.selectOption('tasks')
  await p.locator('.lesson-practice .btn.primary').click()
  await visible(p.locator('.session-heading'))
  const url=p.url()
  await p.keyboard.press('a')
  await visible(p.locator('.choices .chosen'))
  await link(p,'回到本节').click()
  await visible(p.locator('.course-reader'))
  await button(p,'继续随堂练习').click()
  await visible(p.locator('.choices .chosen'))
  assert.equal(p.url(),url)
  await button(p.locator('.session-heading'),'结束练习').click()
  await button(p.locator('dialog'),'确认提交').click()
  await visible(p.locator('.lesson-result'))
  await noOverflow(p)
  await p.locator('.lesson-result .primary').click()
  await lesson(p,'compose')
  await go('course')
  await visible(p.locator('.course-now'))
  assert.equal(await p.locator('.course-now .btn.primary').getAttribute('href'),'#/topic/compose?course=1')
  assert.equal(await link(p.locator('.course-now'),'只练已读考点').getAttribute('href'),'#/custom?studied=1')
  assert.match(await p.locator('.unit-drills').first().innerText(),/随堂题已作答 1 \/ 3/)
  await p.goto(url+'?view=report')
  await visible(p.locator('.lesson-result'))
  assert.equal(await p.locator('.lesson-result .primary').count(),0)
  await link(p,'回到本节').click()
  await lesson(p,'domain')
  assert.equal(await p.locator('.course-reader').count(),0)
  await visible(p.locator('.lesson-score'))
  await go('course')
  assert.equal(await p.locator('.course-now .btn.primary').getAttribute('href'),'#/topic/compose?course=1')
  assert.equal(await link(p.locator('.course-now'),'只练已读考点').getAttribute('href'),'#/custom?studied=1')
})

test('慢存储下首页等待读出书签，初次与续读入口不借用课程目录',async t=>{
  const {context,page:owner,go}=await room(t,b,s.url,{viewport:{width:768,height:855}})
  await context.addInitScript(()=>{if(location.protocol==='http:')localStorage.setItem('room:track','3')})
  await go('course')
  await visible(owner.locator('.course-bookmark'))
  const reader=await context.newPage()
  for(const [id,action] of [['domain','从第一节开始'],['compose','继续复习']]){
    // Keep an actual write transaction open in a second tab until the
    // pending state has been observed. Do not edit any record.
    await owner.evaluate(()=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('math-study-room-v1')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const connection=request.result,tx=connection.transaction('profiles','readwrite')
        const store=tx.objectStore('profiles')
        let held=true
        window.releaseStudyRead=()=>{held=false}
        const limit=performance.now()+20000
        tx.oncomplete=()=>connection.close()
        const hold=()=>{store.get(3).onsuccess=()=>{if(held&&performance.now()<limit)hold();resolve()}}
        hold()
      }
    }))
    const area=reader.locator('.hub-course')
    try{
      await reader.goto(s.url+'/start.html',{waitUntil:'domcontentloaded'})
      await visible(area.locator('.btn'))
      assert.equal(await area.locator('a.btn').count(),0)
      assert.equal(await area.locator('button.btn').isDisabled(),true)
      assert.equal(await area.locator('a[href="#/course"]').count(),2)
      await noOverflow(reader)
    }finally{
      await owner.evaluate(()=>window.releaseStudyRead())
    }
    const launch=link(area,action)
    await visible(launch)
    assert.equal(await launch.getAttribute('href'),'#/topic/'+id+'?course=1')
    await launch.click()
    await lesson(reader,id)
    if(id==='domain'){
      await button(reader,'读完并进入下一节').click()
      await lesson(reader,'compose')
      await visible(owner.locator('.course-now a[href="#/topic/compose?course=1"]'))
    }
  }
})
