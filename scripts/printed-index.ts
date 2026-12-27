import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {bindBookTopics,dataFor,independent} from '../src/core/library'
import {practice} from '../src/core/practice'
import {bookAnchors,printedPage} from '../src/core/books'
import {tracks,type Book} from '../src/core/model'

// Maintainer-only rebuild. Keep the published index limited to bibliographic
// locators and our own grouping. No scans, OCR, crops, paths or edition digests.
const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'))
const books=bindBookTopics(read('.local/site/books/catalog.json'),read('.generated/book-topics.json'))
const locate=(b:Book,n:number)=>{
  const p=printedPage(b,n)
  assert(p&&p>0,b.id+' 页码 '+n)
  return p
}
const texts=books.filter(b=>b.kind==='讲义'&&b.id!=='wu26').map(b=>({
  title:b.title,edition:b.edition,
  pages:Object.fromEntries(bookAnchors(b,independent.topics).map(({topic,n})=>[topic.id,locate(b,n)]))
}))
assert.equal(texts.length,6)
const groups:string[]=[]
const orders=tracks.map(t=>{
  const data=dataFor(t,[],books,[])
  const rows=practice(data).cards
  assert.equal(rows.length,[0,1959,1607,1821][t])
  return rows.map(({q,a,v,info,id})=>{
    if(!groups.includes(info))groups.push(info)
    return [id,groups.indexOf(info),v.no,locate(q,v.question.page),locate(a,v.answer.page)]
  })
})
const file='content/reading/printed.json'
const content=JSON.stringify({texts,groups,orders}).replaceAll('],[','],\n[')+'\n'
if(process.argv.includes('--emit'))writeFileSync(file,content)
else assert(readFileSync(file,'utf8').replaceAll('\r','')===content,'请核对纸书页码和题号变更。')
console.log(texts.length+' 本讲义，'+texts.reduce((n,v)=>n+Object.keys(v.pages).length,0)+' 个正文页码，'+orders.flat().length+' 组习题页码。')
