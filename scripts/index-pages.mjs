import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const styles=`
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;color:#142322;font:11pt/1.5 "Microsoft YaHei","PingFang SC",sans-serif;print-color-adjust:exact}
section{position:relative;width:210mm;height:297mm;padding:14mm 16mm 11mm;break-after:page;display:flex;flex-direction:column}
section:last-child{break-after:auto}
header{display:flex;justify-content:space-between;align-items:center;padding-bottom:3mm;border-bottom:1.5pt solid #155649;color:#19574b}
header b{letter-spacing:.08em;font-size:10pt}
header span,footer{font-size:9pt;color:#475d58}
.hero{height:39mm;position:relative;display:flex;justify-content:center;flex-direction:column}
h1{font-weight:650;font-size:25pt;margin:0;color:#0c352e;letter-spacing:.02em}
h1 span{font-size:.78em;color:#267362;margin-right:4mm;vertical-align:1px}
.hero svg{position:absolute;right:0;top:5mm;width:50mm;height:27mm}
.hero div{margin-top:2mm;font-size:10.5pt;color:#455a53}
h2{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 2mm;font-size:14pt;font-weight:650}
h2 span{font-size:9pt;font-weight:400;color:#4c625c}
.table{display:grid;grid-template-columns:11mm 39mm 1fr 16mm 20mm 20mm;align-items:center;padding:0 2mm;height:var(--row);border-bottom:.5pt solid #cbd6d3}
.notes{grid-template-columns:11mm 39mm 1fr 17mm 23mm}
.table span:nth-child(n+4){text-align:right}
.table span:nth-child(2),.no{color:#536761;font-size:9pt}
.table strong{color:#125a4b;font-family:Arial,sans-serif;font-size:11pt;font-weight:600}
.table.band{height:8mm;font-size:9pt;color:#133c32;background:#eaf3f0;border:0;font-weight:600}
.starts{border-top:.9pt solid #589082}
[data-dest]{color:#14584c}
small{font-size:9.5pt;font-weight:400;color:#49605b}
.about{font-size:10.5pt;color:#425852;line-height:1.75;margin-top:5mm}
.about b{font-weight:600;color:#0e493d;margin-right:4mm}
footer{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;border-top:.75pt solid #9fb4ac;padding-top:2mm}
`
export const curve=`<svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><pattern id="stripe" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
    <line x1="1" y1="0" x2="1" y2="5" stroke="#93c4b5" stroke-width="1.35"/>
  </pattern></defs>
  <path d="M35 73 Q99 -42 163 73Z" fill="url(#stripe)"/>
  <path d="M2 73H198M99 106V3M96 9L99 3L102 9M192 70L198 73L192 76" stroke="#577872" stroke-width="1" fill="none"/>
  <path d="M20 103 Q99 -72 178 103" stroke="#135c4c" stroke-width="2" stroke-linecap="round" fill="none"/>
  <g fill="#145847"><circle cx="99" cy="15.5" r="3.2"/><circle cx="35" cy="73" r="3.2"/><circle cx="163" cy="73" r="3.2"/></g>
  <g font-family="Cambria,serif" font-size="12" font-style="italic" fill="#35534c"><text x="48" y="87">a</text><text x="145" y="87">b</text><text x="109" y="12">y</text><text x="190" y="65">x</text></g>
</svg>`

export async function contents(browser,out,meta){
  const {kind,label,units,title,pages,covers}=meta
  const notes=kind==='notes',methods=kind==='methods'
  const total=units.reduce((s,u)=>s+u.count,0)
  const tab=notes?'table notes':'table'
  const caption=title.split('-')[1]
  const subtitle=units.length+(methods?' 个专题':' 章')+'　/　'+total+(notes?' 个考点':' 道原创题')+'　/　共 '+pages+' 页'
  const about=notes?'每页讲一个考点。先看公式和适用条件，读完推导试答追问。最后遮住解法，自己写一遍例题的完整过程。':
    methods?'每组三道解答题，从起步到综合。每题按 12 分设置练习分。独立写出全过程，点绿色题号在题目和解析之间切换。':
    '每个考点各有一道选择题、填空题和解答题。按章独立编号，点绿色题号在题目和解析之间切换。建议分用于自查。'
  const max=Math.ceil(units.length/covers)
  const rows=[]
  for(let i=0;i<covers;i++){
    const subset=units.slice(i*max,(i+1)*max)
    let prev=''
    const main=subset.map((u,j)=>{
      const first=prev&&prev!==u.subject?' starts':''
      const newSection=u.subject!==prev
      prev=u.subject
      const nav=u.sections.map(x=>'<span data-dest="'+x.start+'"><strong>'+(x.start+1)+'</strong></span>').join('')
      return '<div class="'+tab+first+'"><span class="no">'+String(i*max+j+1).padStart(2,'0')+'</span><span>'+(newSection?u.subject:'')+'</span><span data-dest="'+u.sections[0].start+'">'+esc(u.title)+'</span><span>'+u.count+'</span>'+nav+'</div>'
    }).join('')
    rows.push('<section style="--row:'+Math.min(10.4,178/max)+'mm"><header><b>考研数学复习室</b><span>'+label+'　 /　 '+caption+'</span></header>'+
      '<div class="hero"><h1><span>'+label+'</span>'+caption+'</h1><div>'+subtitle+'</div>'+curve+'</div>'+
      '<h2>'+(methods?'专题目录':'章节目录')+'<span>点击页码直接跳转，点内页下方的页码返回目录</span></h2>'+
      '<div class="'+tab+' band"><span>序</span><span>科目</span><span>'+(methods?'专题':'章节')+'</span><span>'+(notes?'考点':'题量')+'</span>'+
      (notes?'<span>起始页</span>':'<span>习题页</span><span>解析页</span>')+'</div>'+main+
      '<div class="about"><b>用法</b>'+about+'</div><footer><span>考研数学复习室　·　'+label+'</span><span>目录　'+(i+1)+' / '+covers+'</span></footer></section>')
  }
  const page=await browser.newPage({locale:'zh-CN',serviceWorkers:'block'})
  try{
    await page.emulateMedia({media:'print'})
    await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+styles+'</style><body>'+rows.join('')+'</body></html>')
    const result=await page.evaluate(async()=>{
      await document.fonts.ready
      const links=[],errors=[]
      for(const [i,p] of [...document.querySelectorAll('section')].entries()){
        const box=p.getBoundingClientRect()
        if(p.querySelector('footer').getBoundingClientRect().bottom>box.bottom-32)errors.push(['footer',i])
        for(const a of p.querySelectorAll('[data-dest]')){
          const k=a.getBoundingClientRect()
          if(a.scrollWidth>a.clientWidth+1||k.height>32)errors.push([i,a.innerText])
          links.push([i,(k.left-box.left)/box.width,(k.top-box.top-2)/box.height,(k.right-box.left)/box.width,(k.bottom-box.top+2)/box.height,Number(a.dataset.dest)])
        }
      }
      return {links,errors}
    })
    assert.deepEqual(result.errors,[])
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:false})
    assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,covers)
    await writeFile(join(out,'contents.pdf'),pdf)
    return result.links
  }finally{await page.close()}
}
