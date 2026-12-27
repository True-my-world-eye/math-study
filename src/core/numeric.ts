// Parse once to a small tree of pure functions. Neither names nor operators come from JS evaluation.
import {Notation} from './number-notation'
type Fn=(x:number)=>number
const functions:Record<string,Fn>={
  ln:Math.log,log1p:Math.log1p,expm1:Math.expm1,sqrt:Math.sqrt,cbrt:Math.cbrt,exp:Math.exp,sin:Math.sin,cos:Math.cos,abs:Math.abs,
  tan:x=>Math.abs(Math.cos(x))<1e-13?NaN:Math.tan(x),
  asin:Math.asin,acos:Math.acos,atan:Math.atan,arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,
  log10:Math.log10,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh
}
const invalid=():never=>{throw Error('无法计算此表达式')}
function normalize(input:string){
  if(input.length>240||/[¼½¾⅐-⅞]/.test(input))invalid()
  let s=input.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,t=>'^('+t.normalize('NFKC')+')')
    .normalize('NFKC').toLowerCase().trim()
    .replace(/^\$([^$]+)\$$/,'$1').replace(/\\(?:left|right|,|;|!)/g,'')
    .replace(/\\(?:times|cdot)|[×·⋅]/g,'*').replace(/[−–—﹣]/g,'-').replace(/[÷⁄∕]/g,'/')
    .replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/\\(?:d|t)?frac/g,'\\frac')
    .replace(/\\(?=sqrt|pi|ln|arctan|arcsin|arccos|sin|cos|exp|tan)/g,'')
  if(/\d\s+\d/.test(s))invalid()
  // Spacing distinguishes the constant in 2 e - 1 from scientific notation 2e-1.
  s=s.replace(/(\d)\s+e(?=\s*[+\-]?\s*\d)/g,'$1*e')
    .replace(/(\d)e\s+(?=[+\-]?\s*\d)/g,'$1*e')
  s=s.replace(/\s/g,'')
  // Expand innermost fractions, consuming exactly two arguments.
  for(let i=0;i<18&&s.includes('\\frac');i++){
    const p=s.lastIndexOf('\\frac')
    let j=p+5
    const arg=()=>{
      if(/[\dex]/.test(s[j]??''))return s[j++]
      if(s.startsWith('pi',j)){j+=2;return 'pi'}
      if(s[j]!=='{')invalid()
      const start=++j
      let count=1
      while(j<s.length&&count){
        if(s[j]==='{')count++
        else if(s[j]==='}')count--
        j++
      }
      if(count)invalid()
      return s.slice(start,j-1)
    }
    const a=arg(),b=arg()
    s=s.slice(0,p)+'(('+a+')/('+b+'))'+s.slice(j)
  }
  const close:string[]=[]
  for(const c of s){
    if('({['.includes(c))close.push(')}]'['({['.indexOf(c)])
    if(')}]'.includes(c)&&c!==close.pop())invalid()
  }
  if(close.length)invalid()
  return s.replace(/[\{\[]/g,'(').replace(/[\}\]]/g,')')
}
const finite=(x:number)=>Number.isFinite(x)&&Math.abs(x)<=1e15?x:NaN
function parse(input:string,variable:boolean,view?:Notation){
  const s=normalize(input)
  const ts=s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|arcsin|arccos|arctan|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|expm1|exp|ln|log1p|log10|sqrt|cbrt|abs|pi|e|x|[()+*/^%-]/g)
  if(!ts||ts.join('')!==s||ts.length>114)return
  const tokens:string[]=ts
  let i=0
  const at=()=>tokens[i]??''
  const take=(t:string)=>at()===t&&(i++,true)
  function primary():Fn {
    if(take('(')){
      const v=sum()
      if(!take(')'))invalid()
      view?.unary('group')
      return v
    }
    if(take('pi')){view?.scalar('pi');return ()=>Math.PI}
    if(take('e')){view?.scalar('e');return ()=>Math.E}
    if(variable&&take('x'))return x=>x
    const t=tokens[i++]
    if(!t||!/^[0-9.]/.test(t)&&!Object.hasOwn(functions,t))invalid()
    if(Object.hasOwn(functions,t)){
      const delimited=at()==='('
      const arg=primary(),f=functions[t]
      // sin2pi and ln2^3 have no clear end to the argument. Let the learner clarify.
      if(!delimited&&!['sqrt','cbrt'].includes(t)&&/^(?:[a-z]|\(|\^)/.test(at()))invalid()
      view?.unary(t)
      return x=>finite(f(arg(x)))
    }
    const n=finite(Number(t))
    if(!Number.isFinite(n)||n===0&&/[1-9]/.test(t.split('e')[0]))invalid()
    view?.scalar(t)
    return ()=>n
  }
  function signed():Fn{
    if(take('-')){const arg=signed();view?.unary('-');return x=>-arg(x)}
    if(take('+'))return signed()
    let a=primary()
    if(take('^')){
      const base=a,power=signed()
      view?.binary('^')
      a=x=>{
        const u=base(x),v=power(x)
        if(Math.abs(v)>1000||!Number.isFinite(u)||!Number.isFinite(v)||u===0&&v<=0)return NaN
        const y=finite(u**v)
        return u!==0&&y===0?NaN:y
      }
    }
    if(take('%')){const arg=a;view?.unary('%');return x=>arg(x)/100}
    return a
  }
  function product(){
    let v=signed(),division=false
    for(;;){
      const first=v
      if(take('*')){
        const second=signed()
        view?.binary('*')
        v=x=>finite(first(x)*second(x))
        division=false
      }else if(take('/')){
        const second=signed()
        view?.binary('/')
        v=x=>finite(first(x)/second(x))
        division=true
      }else if(/^(?:[a-z]|\()/.test(at())){
        if(division)invalid()
        const second=signed()
        view?.binary('*')
        v=x=>finite(first(x)*second(x))
      }else return v
    }
  }
  function sum(){
    let v=product()
    for(;;){
      const first=v
      if(take('+')){const second=product();view?.binary('+');v=x=>finite(first(x)+second(x))}
      else if(take('-')){const second=product();view?.binary('-');v=x=>finite(first(x)-second(x))}
      else return v
    }
  }
  const expression=sum()
  if(i!==tokens.length)return
  return expression
}
export function compileFunction(input:string):Fn|undefined {
  try{return parse(input,true)}catch{return}
}
export function numberValue(input:string):number|undefined {
  try{
    const v=parse(input,false)?.(0)
    return v!==undefined&&Number.isFinite(v)?v:undefined
  }catch{return}
}
export function readNumber(input:string){
  try{
    const view=new Notation()
    const value=parse(input,false,view)?.(0)
    if(value!==undefined&&Number.isFinite(value))return {value,formula:view.formula()}
  }catch{return}
}
export function compareNumber(input:string,expected:string) {
  const v=numberValue(input),ref=numberValue(expected)
  if(v===undefined||ref===undefined)return
  return Math.abs(v-ref)<=1e-9*Math.max(Math.abs(ref),Math.abs(v),0.001)
}
