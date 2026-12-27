import {useLayoutEffect,useRef,type PointerEvent as ReactPointerEvent} from 'react'
import {packPoint,readPoint,padWidth as width,padHeight as height,type Pen,type Point} from '../core/pads'

type Context=CanvasRenderingContext2D
const colors={k:'#1f2d39',b:'#155aca',r:'#bf3428',e:'#000'}
function brush(c:Context,tool:Pen){
  c.globalCompositeOperation=tool==='e'?'destination-out':'source-over'
  c.lineCap='round';c.lineJoin='round'
  c.lineWidth=tool==='e'?32:3.8
  c.strokeStyle=colors[tool]
}
function draw(c:Context,p:Point,to:Point){
  c.beginPath()
  c.moveTo(p.x,p.y)
  c.lineTo(to.x===p.x&&to.y===p.y?to.x+.01:to.x,to.y)
  c.stroke()
}
const ratio=2
function replay(canvas:HTMLCanvasElement,strokes:string[]){
  const ctx=canvas.getContext('2d')!
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,width,height)
  for(const stroke of strokes){
    brush(ctx,stroke[0] as Pen)
    let p=readPoint(stroke,1)
    if(stroke.length===5)draw(ctx,p,p)
    else{
      ctx.beginPath();ctx.moveTo(p.x,p.y)
      for(let j=5;j<stroke.length;j+=4){
        p=readPoint(stroke,j);ctx.lineTo(p.x,p.y)
      }
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation='source-over'
}
export function downloadPage(strokes:string[],page:number){
  const canvas=document.createElement('canvas')
  canvas.width=width*ratio;canvas.height=height*ratio
  replay(canvas,strokes)
  const ctx=canvas.getContext('2d')!
  ctx.globalCompositeOperation='destination-over'
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height)
  canvas.toBlob(blob=>{
    if(!blob)return
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download='演算草稿-第'+(page+1)+'页.png'
    document.body.append(link);link.click();link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(link.href),20000)
  },'image/png')
}
type Paint={id:number,point:Point,stroke:string}
type Input={strokes:string[],tool:Pen,readonly:boolean,penOnly:boolean,commit:(v:string)=>void}
export function PadCanvas({strokes,tool,readonly,penOnly,commit}:Input){
  const ref=useRef<HTMLCanvasElement>(null),current=useRef<Paint|null>(null)
  useLayoutEffect(()=>{
    current.current=null
    replay(ref.current!,strokes)
  },[strokes,readonly])
  const point=(e:PointerEvent,box:DOMRect)=>({
    x:Math.min(width,Math.max(0,(e.clientX-box.left)*width/box.width)),
    y:Math.min(height,Math.max(0,(e.clientY-box.top)*height/box.height))
  })
  const start=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    if(readonly||current.current||(e.button!==0&&!(e.pointerType==='pen'&&e.button===5))||penOnly&&e.pointerType==='touch')return
    e.preventDefault()
    const canvas=e.currentTarget
    canvas.setPointerCapture(e.pointerId)
    const p=point(e.nativeEvent,canvas.getBoundingClientRect())
    const pen=e.pointerType==='pen'&&(e.buttons&32)?'e':tool
    current.current={id:e.pointerId,point:p,stroke:pen+packPoint(p)}
    const ctx=canvas.getContext('2d')!
    brush(ctx,pen)
    draw(ctx,p,p)
  }
  const move=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    const a=current.current
    if(readonly||!a||a.id!==e.pointerId)return
    const canvas=e.currentTarget,ctx=canvas.getContext('2d')!,box=canvas.getBoundingClientRect()
    const samples=e.nativeEvent.getCoalescedEvents?.()
    for(const ev of samples?.length?samples:[e.nativeEvent]){
      const next=point(ev,box)
      if(Math.hypot(a.point.x-next.x,a.point.y-next.y)<.85)continue
      draw(ctx,a.point,next)
      a.stroke+=packPoint(next);a.point=next
    }
  }
  const end=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
    const a=current.current
    if(!a||a.id!==e.pointerId)return
    if(e.type==='pointerup')move(e)
    current.current=null
    if(!readonly)commit(a.stroke)
  }
  return <canvas className="pad-canvas" ref={ref} width={width*ratio} height={height*ratio}
    aria-label={readonly?'演算记录':'演算书写区'} data-tool={readonly?'locked':tool}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
    onContextMenu={e=>e.preventDefault()}/>
}
