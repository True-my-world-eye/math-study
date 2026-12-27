import assert from 'node:assert/strict'
import {test} from 'node:test'
import {assertPublishable,checkSourceName} from '../scripts/release-check.mjs'

test('公开源码只接受清单路径和普通文件，拒绝私有数据、隐藏目录、外链及压缩包',()=>{
  for(const ok of ['src/ui/Room.tsx','scripts/check.ts','README.md','content/lessons/c01.txt','docs/images/首页.png'])
    assert.doesNotThrow(()=>checkSourceName(ok))
  for(const no of ['.openai/hosting.json','dist/index.html','src/.env','content/.local/example.json','secrets.json','access.pem',
    'backup.json','docs/扫描页.mathbooks','docs/纸书.pdf','src/link.json','scripts/../demo.ts','成品/网站.zip','content/数学复习室-2026-01-01.json'])
    assert.throws(()=>checkSourceName(no))
  assert.throws(()=>checkSourceName('src/main.tsx','120000'))
})
test('模拟项目身份、个人路径、访问参数、密钥、学习记录不会写到发布日志',()=>{
  const samples=[
    'C:'+String.raw`\Users\Example\MyBook`,'appgprj_'+'a'.repeat(32),
    'https://example.org/'+'sample?token='+'x'.repeat(18),
    'abc'+'@'+'example.org','ghp_'+'a'.repeat(36),'-----BE'+'GIN PRI'+'VATE KEY-----',
    JSON.stringify({format:'kaoyan-math-1'}),JSON.stringify({pending:{flag:true}})
  ]
  for(const raw of samples){
    for(const path of ['src/app.ts','licenses.txt','第三方许可.txt']){
      assert.throws(()=>assertPublishable(path,raw),err=>err.message.includes('发布检查未通过')&&!err.message.includes(raw))
    }
  }
  assert.doesNotThrow(()=>assertPublishable('src/app.ts','localStorage · 只在浏览器保存'))
})
