import {expect,test} from 'vitest'
import {createHash} from 'node:crypto'
import {openAsBlob} from 'node:fs'
import {readShelf} from '../../src/core/portable-books'
import {dataFor} from '../../src/core/library'
import {practice} from '../../src/core/practice'

const hash=(s:Uint8Array)=>createHash('sha256').update(s).digest('hex')
const encode=(obj:unknown)=>new TextEncoder().encode(JSON.stringify(obj))
const data={id:'sample',title:'示例',kind:'讲义',edition:'2026',count:1,toc:[[1,'第一章',1]],hash:'a'.repeat(64)}
function archive(extra:[string,Uint8Array][]=[],book:unknown=data){
  const asset=new Uint8Array([82,73,70,70,8,0,0,0,87,69,66,80,1,2,3,4])
  const entries:[string,Uint8Array][]=[['catalog.json',encode([book])],['topics.json',encode({})],['text.json',encode([['sample',1,'复习']])],['sample/1.webp',asset],...extra]
  const list=encode(entries.map(([k,v])=>[k,v.byteLength,hash(v)]))
  const header='MATHBOOKS1\n'+String(list.byteLength).padStart(8,'0')+'\n'+hash(list)+'\n'
  return new Blob([header,list,...entries.map(([,v])=>Uint8Array.from(v))])
}
test('只切片读取目录、所选页和检索索引，不整本读入内存',async()=>{
  const file=archive()
  file.arrayBuffer=()=>Promise.reject(Error('不应整本读取'))
  const s=await readShelf(file)
  expect(s.books[0]).toMatchObject(data)
  expect((await s.page('sample',1)).type).toBe('image/webp')
  expect(await s.text()).toEqual([['sample',1,'复习']])
  await expect(s.page('sample',2)).rejects.toThrow()
  await expect(s.page('other',1)).rejects.toThrow()
  await expect(s.windows('sample')).rejects.toThrow()
})
test('拒绝路径越界、额外站点信息、重复文件、错页、尾部追加和截断',async()=>{
  const file=archive()
  for(const bad of [
    new Blob([file,'!']),file.slice(0,-1),file.slice(0,40),
    new Blob(['MATHBOOKS1\n99999999\n'+'0'.repeat(64)+'\n']),
    archive([['text.json',encode({})]]),archive([['../other',encode([])]]),
    archive([['unknown/2.webp',encode({})]]),archive([['sample/2.webp',encode([])]]),
    archive([],{...data,unknown:'意外内容'}),archive([],{...data,toc:[[1,'超界',3]]}),
    archive([],{...data,count:2}),archive([],{...data,id:'constructor'})
  ])await expect(readShelf(bad)).rejects.toThrow(/格式不匹配/)
})
test('索引校验和每张图片的校验分开进行',async()=>{
  const file=archive()
  const broken=new Blob([file.slice(0,-1),'X'])
  const loaded=await readShelf(broken)
  await expect(loaded.page('sample',1)).rejects.toThrow(/读取失败/)
  expect(await loaded.text()).toHaveLength(1)
  const tamper=new Blob([file.slice(0,85),'X',file.slice(86)])
  await expect(readShelf(tamper)).rejects.toThrow(/格式不匹配/)
})
if(process.env.MATH_TEST_SHELF)test('真实书架的每本首尾页、文字索引和三卷配练数量正确',async()=>{
  const shelf=await readShelf(await openAsBlob(process.env.MATH_TEST_SHELF!))
  expect(shelf.books).toHaveLength(21)
  expect(await shelf.text()).toHaveLength(5530)
  for(const b of shelf.books){
    for(const p of [1,b.count])expect((await shelf.page(b.id,p)).size).toBeGreaterThan(50)
  }
  for(const track of [1,2,3] as const){
    const data=dataFor(track,[],shelf.books,[])
    expect(practice(data).cards.length).toBe([0,1959,1607,1821][track])
  }
},30000)
