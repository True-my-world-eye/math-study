import type {CSSProperties} from 'react'
import {loadWindows} from './library'
import type {Book} from './model'
import type {BookItem} from './practice'

// Coordinates refer to the uncropped page. Some book diagrams need a stepped cut.
export type Clip=[number,number,number,number,number,number,number,...number[]]
export type PageWindows={hash:string,clips:Record<string,Clip[][]>}
const pending=new WeakMap<Book,Promise<PageWindows>>()
function validClip(value:unknown,count:number):value is Clip{
  if(!Array.isArray(value)||![7,13].includes(value.length)||!value.every(Number.isInteger))return false
  const [p,x,y,r,b,w,h,m,l,u,n,d,e]=value
  return p>=1&&p<=count&&x>=0&&x<r&&r<=w&&y>=0&&y<b&&b<=h&&
    (value.length===7||x<=m&&m<=r&&x<=n&&n<=r&&y<=l&&l<=d&&d<=b&&y<=u&&u<=e&&e<=b)
}
export function clipList(windows:PageWindows,b:Book,v:BookItem,answer:boolean){
  const work='group'in v
  const name=work?v.group.id:answer?'a':'q'
  const list=windows?.clips?.[name]?.[work?v.no-1:v.slot]
  const start=answer?v.answer.page:v.question.page
  const end=work?(answer?v.group.answerTo:v.group.toPage):(answer?v.answerEnd:v.question.page)
  if(!work&&(b!==(answer?v.a:v.q)||!Array.isArray(list)||answer&&v.q.id!=='drill'&&list.at(-1)?.[0]!==end))throw Error('练习分册或题号与原页不符')
  if(b.hash!==windows?.hash||!Array.isArray(list)||!list.length||list[0]?.[0]!==start||
    !list.every((c,j)=>validClip(c,b.count)&&c[0]<=end&&(!j||list[j-1][0]<c[0])))throw Error('原页与单题位置不匹配')
  return list
}
export async function pageClips(b:Book,v:BookItem,answer:boolean){
  const result=pending.get(b)??loadWindows(b.id)
  pending.set(b,result)
  try{
    return clipList(await result,b,v,answer)
  }catch(e){
    if(pending.get(b)===result)pending.delete(b)
    throw e
  }
}
export function clipCss([,x,y,r,b,w,h,m,l,u,n,d,e]:Clip):CSSProperties{
  const clipPath=m===undefined?undefined:'polygon('+[[x,l],[m,l],[m,u],[r,u],[r,e],[n,e],[n,d],[x,d]]
    .map(([a,z])=>a*100/w+'% '+z*100/h+'%').join(',')+')'
  return {left:-x*100/(r-x)+'%',top:-y*100/(b-y)+'%',width:w*100/(r-x)+'%',height:h*100/(b-y)+'%',clipPath}
}

/** Padding for narrow screens. Only remove blank columns from inside a
 * rectangular snippet. A stepped boundary always keeps its original shape. */
export function fitColumns(c:Clip,rgba:Uint8ClampedArray,width:number,height:number):Clip{
  const [page,x,y,r,b,w,h]=c
  if(c.length!==7||!width||!height||rgba.length!==width*height*4)return c
  let left=width,right=-1
  for(let i=0;i<rgba.length;i+=4){
    const low=Math.min(rgba[i],rgba[i+1],rgba[i+2])
    if(low>196)continue
    const col=(i/4)%width
    left=Math.min(left,col)
    right=Math.max(right,col)
    if(right-left>width*.88)return c
  }
  if(right<left)return c
  const unit=(r-x)/width
  const length=Math.ceil(Math.max((right+1-left)*unit+90,Math.min(665,(r-x)*.5),(b-y)*.55))
  if(length>=(r-x)*.92)return c
  const l=Math.max(x,Math.min(r-length,Math.floor(x+unit*left-38)))
  return [page,l,y,l+length,b,w,h]
}
export function fitImage(c:Clip,img:HTMLImageElement):Clip{
  const [,x,y,r,b,w,h]=c
  if(c.length!==7||img.naturalWidth!==w||img.naturalHeight!==h)return c
  try{
    const canvas=document.createElement('canvas')
    const width=canvas.width=Math.min(840,r-x)
    const height=canvas.height=Math.ceil((b-y)*width/(r-x))
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    if(!ctx)return c
    ctx.drawImage(img,x,y,r-x,b-y,0,0,width,height)
    return fitColumns(c,ctx.getImageData(0,0,width,height).data,width,height)
  }catch{return c}
}
