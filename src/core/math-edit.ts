export const mathKeys=[
  '7','8','9','÷','√','xⁿ',
  '4','5','6','×','π','e',
  '1','2','3','−','ln','|x|',
  '0','.','⌫','+','(',')',
  'sin','cos','tan','←','→','撤销',
] as const
export type MathKey=typeof mathKeys[number]
export type Field={text:string,start:number,end:number}
const fn:Partial<Record<MathKey,string>>={'√':'√',ln:'ln','|x|':'abs',sin:'sin',cos:'cos',tan:'tan','(':''}
const lastChar=(s:string)=>[...s].pop()??''
const firstChar=(s:string)=>[...s][0]??''
export function moveField({text,start:startAt,end:endAt}:Field,key:Exclude<MathKey,'撤销'>):Field{
  const start=Math.max(0,Math.min(startAt,text.length)),end=Math.max(start,Math.min(endAt,text.length))
  const left=text.slice(0,start),right=text.slice(end),part=text.slice(start,end)
  const edit=(value:string,pos:number):Field=>({text:value,start:pos,end:pos})
  const before=lastChar(left),after=firstChar(right)
  if(key==='←')return edit(text,part?start:start-before.length)
  if(key==='→')return edit(text,part?end:end+after.length)
  if(key===')'&&after===')'&&!part)return edit(text,end+1)
  if(key==='⌫'){
    if(part)return edit(left+right,start)
    const empty=after===')'&&left.match(/(?:\^|√|abs|sin|cos|tan|ln)?\($/)?.[0]
    if(empty)return edit(left.slice(0,-empty.length)+right.slice(1),start-empty.length)
    return edit(left.slice(0,start-before.length)+right,start-before.length)
  }
  // Make multiplication explicit so that a tapped e never becomes an exponent marker.
  let token=String(key),offset=0
  const atom=key==='π'||key==='e'||fn[key]!==undefined
  const endsValue=/[\dπe)%²³⁴⁵⁶⁷⁸⁹]$|pi$/i.test(left)
  const startsValue=/^(?:\d|π|e|pi|√|ln|abs|sin|cos|tan|\()/i.test(right)
  if(fn[key]!==undefined){
    token=fn[key]+'('+part+')'
    offset=part?0:1
  }else if(key==='xⁿ'){
    token=(part?'('+part+')':'')+'^()'
    offset=1
  }
  if((atom&&endsValue)||(/^[.0-9]$/.test(key)&&/(?:π|pi|e|\))$/i.test(left)))token='×'+token
  const cursor=start+token.length-offset
  if(((atom||key==='xⁿ'||key===')')&&startsValue)||(/^[.0-9]$/.test(key)&&/^[Ee]/.test(right)))token+='×'
  return edit(left+token+right,cursor)
}
