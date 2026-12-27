import {expect,test} from 'vitest'
import katex from 'katex'
import {labs} from '../../src/labs/catalog'
import {challenge,keyOfQuestion,matches} from '../../src/labs/challenge'
function math(s:string){
  const tokens=s.split('$')
  expect(tokens.length%2,s).toBe(1)
  tokens.forEach((t,i)=>{if(i%2)katex.renderToString(t,{throwOnError:true,strict:'ignore'})})
}
for(const lab of labs)test(lab.id+' 的自测可换题、判分并显示解法',()=>{
  let state=187+lab.id.length
  const rng=()=>{state=state*48271%2147483647;return state/2147483647}
  const items=new Set<string>()
  for(let k=0;k<60;k++){
    const q=challenge(lab.id,rng)
    items.add(keyOfQuestion(q))
    expect(q.checks.length).toBeGreaterThan(0)
    expect(q.prompt+q.why).not.toMatch(/NaN|undefined|Infinity/)
    for(const [,answer,options] of q.checks){
      expect(matches(String(answer),answer),lab.id+' '+answer).toBe(true)
      expect(matches('',answer)).toBe(false)
      if(typeof answer==='string')expect(options).toContain(answer)
      else expect(matches(answer.toPrecision(4),answer)).toBe(true)
    }
    if(k<4){math(q.prompt);math(q.why)}
  }
  expect(items.size).toBeGreaterThan(3)
})
