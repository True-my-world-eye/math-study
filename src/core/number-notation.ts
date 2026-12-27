// Only the recognized tokens and the actual reductions of the numeric parser reach this
// formatter. Unparsed input and pasted TeX are never passed to the renderer.
type Term={tex:string,inner?:string,depth:number}
const parenthesize=(s:string)=>'\\left('+s+'\\right)'
const group=(t:Term)=>t.inner??t.tex
const factor=(t:Term)=>t.tex.startsWith('-')?parenthesize(t.tex):t.tex
const trig:Record<string,string>={asin:'arcsin',acos:'arccos',atan:'arctan'}
export class Notation{
  private readonly terms:Term[]=[]
  scalar(token:string){
    const [x,y]=token.split('e')
    const tex=token==='pi'?'\\pi':token==='e'?'e':y===undefined?x:parenthesize(x+'\\times 10^{'+y+'}')
    this.terms.push({tex,depth:0})
  }
  unary(op:string){
    const t=this.terms.pop()!,inside=group(t),depth=t.depth+1
    if(op==='group'){
      this.terms.push({tex:parenthesize(t.tex),inner:t.tex,depth})
      return
    }
    let tex:string
    switch(op){
      case '-':tex='-'+factor(t);break
      case '%':tex=t.tex+'\\%';break
      case 'sqrt':tex='\\sqrt{'+inside+'}';break
      case 'cbrt':tex='\\sqrt[3]{'+inside+'}';break
      case 'abs':tex='\\left|'+inside+'\\right|';break
      case 'log10':tex='\\log_{10}'+parenthesize(inside);break
      default:tex='\\operatorname{'+(trig[op]??op)+'}'+parenthesize(inside)
    }
    this.terms.push({tex,depth})
  }
  binary(op:'+'|'-'|'*'|'/'|'^'){
    const b=this.terms.pop()!,a=this.terms.pop()!
    const tex=op==='/'?'\\frac{'+group(a)+'}{'+group(b)+'}':
      op==='^'?'{'+a.tex+'}^{'+group(b)+'}':a.tex+(op==='*'?'\\cdot ':op)+factor(b)
    this.terms.push({tex,depth:Math.max(a.depth,b.depth)+Number(op==='/'||op==='^')})
  }
  formula(){
    const [t]=this.terms
    if(this.terms.length===1&&t.depth<=10&&t.tex.length<=650)return t.tex
  }
}
