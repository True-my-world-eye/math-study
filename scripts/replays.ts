import {existsSync,readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {independent} from '../src/core/library'
import {inTrack,tracks,type Question,type Replay,type Track} from '../src/core/model'
import {labs} from '../src/labs/catalog'
import {diagrams} from '../src/labs/Experiments'
import {models} from '../src/labs/Calculator'
import {workDefs} from '../src/labs/FunctionLab'
import {spaces} from '../src/labs/Space'
import {runModel} from '../src/labs/compute'
import {asMatrix,eliminate,multiply,pasteMatrix} from '../src/labs/matrix'
import {pathToFileURL} from 'node:url'

export function reproduce(r:Replay){
  const {lab:id,args}=r
  if(id==='matrix'){
    assert.equal(args.length,1)
    const g=pasteMatrix(args[0],6)
    assert.ok(g[0].length>1)
    const A=asMatrix(g.map(row=>row.slice(0,-1))),b=asMatrix(g.map(row=>row.slice(-1))).map(row=>row[0])
    const result=eliminate(A,b)
    return [result]
  }
  if(id==='product'){
    assert.equal(args.length,2)
    const [a,b]=args.map(v=>asMatrix(pasteMatrix(v)))
    return [multiply(a,b)]
  }
  if(models[id]){
    assert.equal(args.length,models[id].fields.length)
    return runModel(models[id],args).values.map(v=>v[1])
  }
  if(workDefs[id]){
    const d=workDefs[id]
    assert.equal(args.length,d.fields.length)
    return d.solve(...args).values.map(v=>v[1])
  }
  const d=diagrams[id],s=spaces[id]
  const fields=d?.inputs??s?.fields
  assert.ok(fields)
  assert.equal(args.length,fields.length)
  const values=args.map(Number)
  for(const [i,[,,low,high,step]] of fields.entries()){
    const x=values[i],m=(x-low)/step
    assert.ok(Number.isFinite(x)&&x>=low&&x<=high&&Math.abs(m-Math.round(m))<1e-6,'参数 '+i+' 不在可调范围内')
  }
  const out=s?s.evaluate(values,s.initial):d.render(...values)
  return out.values.map(v=>v[1])
}
export function audit(){
  const seen=new Set<string>()
  const bad:string[]=[]
  function validate(key:string,r:Replay,scope:string){
    try{
      const lab=labs.find(l=>l.id===r.lab)
      assert.ok(lab)
      for(const s of scope)assert.ok(lab.first.scope.includes(s),'卷种不符 '+scope+' / '+lab.first.scope)
      assert.ok(r.note.length>5)
      const out=reproduce(r)
      assert.ok(out.length)
      assert.ok(!out.some(x=>typeof x==='number'&&!Number.isFinite(x)||typeof x==='string'&&/NaN|Infinity|undefined/.test(x)))
      seen.add(lab.id)
    }catch(e){bad.push(key+' · '+r.lab+' '+r.args+' '+(e as Error).message)}
  }
  const orig=independent.questions.filter(q=>q.replay)
  const walk=independent.topics.filter(t=>t.walk?.replay)
  for(const q of orig)validate(q.id,q.replay!,q.scope)
  for(const v of walk)validate('例 '+v.id,v.walk!.replay!,v.scope)
  const params:Record<string,Replay>=JSON.parse(readFileSync('.generated/annual-params.json','utf8'))
  for(const [id,v] of Object.entries(params))validate(id,v,id[1])
  for(const t of tracks){
    const a=Object.keys(params).filter(k=>k.startsWith('p'+t+'-')).length
    console.log('数'+t,'原创',orig.filter(q=>inTrack(q,t)).length,'例题',walk.filter(q=>inTrack(q,t)).length,'本机真题参数',a)
    if(process.argv.includes('--local'))verifyLocal(t,params)
  }
  if(bad.length)throw Error(bad.join('\n'))
  return {original:orig.length,walk:walk.length,annual:Object.keys(params).length,tools:seen.size}
}
export function verifyLocal(t:Track,params:Record<string,Replay>){
  const path='.local/site/papers/'+t+'.json'
  assert.ok(existsSync(path),'未生成本机历年题 '+t)
  const db=JSON.parse(readFileSync(path,'utf8')) as Question[]
  const actual=db.filter(q=>q.replay)
  for(const q of actual)assert.deepEqual(q.replay,params[q.id])
  assert.equal(actual.length,Object.keys(params).filter(k=>k.startsWith('p'+t+'-')).length,'请重新生成本机年度题索引')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log('验算测试',audit())
