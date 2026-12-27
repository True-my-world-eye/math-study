import {project,type Scene,type Camera,type Vec,type Hue} from './scene'

type Palette=Record<Hue,Vec>
const day:Palette={
  jade:[13,139,112],sand:[221,132,31],sky:[46,131,202],slate:[91,111,122],
  ink:[17,38,47],rose:[195,76,61],pearl:[245,250,248]
}
const night:Palette={
  jade:[108,218,178],sand:[255,188,94],sky:[109,177,246],slate:[155,182,192],
  ink:[234,245,249],rose:[254,145,137],pearl:[21,28,31]
}
const css=(p:Vec)=>'rgb('+p.join(',')+')'
const cache=new WeakMap<HTMLCanvasElement,{depth:Float32Array,picture:ImageData}>()
function frame(ctx:CanvasRenderingContext2D,w:number,h:number){
  let render=cache.get(ctx.canvas)
  if(!render||render.picture.width!==w||render.picture.height!==h){
    render={depth:new Float32Array(w*h),picture:ctx.createImageData(w,h)}
    cache.set(ctx.canvas,render)
  }
  render.depth.fill(-Infinity)
  render.picture.data.fill(0)
  return render
}

/** Orthographic, z-buffered software rendering also works without GPU acceleration. */
export function draw(canvas:HTMLCanvasElement,s:Scene,angles:Camera,light:boolean,active=false){
  // Keep strokes and the software depth buffer on the same rendering backend through resizes.
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const rect=canvas.getBoundingClientRect()
  if(!ctx||rect.width<1||rect.height<1)return
  const d=Math.min(active?1.25:2.25,Math.sqrt(1450000/(rect.width*rect.height)))
  const w=Math.round(rect.width*d),h=Math.round(rect.height*d)
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
  const {depth,picture}=frame(ctx,w,h)
  const palette=light?day:night
  const data=picture.data
  const place=project(s,angles,w,h)
  function face(p:Vec,q:Vec,r:Vec,color:Vec,glass:boolean){
    const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2]
    const bx=r[0]-p[0],by=r[1]-p[1],bz=r[2]-p[2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    if(Math.abs(nz)<1e-6)return
    const l=Math.sign(nz)/Math.hypot(nx,ny,nz)
    const diffuse=Math.max(0,(-.36*nx-.72*ny+.59*nz)*l)
    const highlight=22*Math.pow(Math.max(0,(-.24*nx-.42*ny+.875*nz)*l),14)
    const t=glass ? .92 : .55+.41*diffuse+.04*(1-nz*l)
    const extra=light?17:2
    const red=Math.min(255,t*color[0]+highlight+extra)
    const green=Math.min(255,t*color[1]+highlight+extra)
    const blue=Math.min(255,t*color[2]+highlight+extra+4)
    const x0=Math.max(0,Math.ceil(Math.min(p[0],q[0],r[0])))
    const x1=Math.min(w-1,Math.floor(Math.max(p[0],q[0],r[0])))
    const y0=Math.max(0,Math.ceil(Math.min(p[1],q[1],r[1])))
    const y1=Math.min(h-1,Math.floor(Math.max(p[1],q[1],r[1])))
    const su=by/nz,sv=-ay/nz
    for(let y=y0;y<=y1;y++){
      const dy=y-p[1]
      let u=((x0-p[0])*by-dy*bx)/nz
      let v=(dy*ax-(x0-p[0])*ay)/nz
      for(let x=x0,j=y*w+x;x<=x1;x++,j++,u+=su,v+=sv){
        if(u< -1e-8||v< -1e-8||u+v>1+1e-8)continue
        const z=p[2]+u*az+v*bz
        if(z<=depth[j]+1e-7)continue
        const k=j*4
        if(glass){
          const base=data[k+3]/255*.68,weight=base+.32
          data[k]=(data[k]*base+red*.32)/weight
          data[k+1]=(data[k+1]*base+green*.32)/weight
          data[k+2]=(data[k+2]*base+blue*.32)/weight
          data[k+3]=Math.round(255*weight)
        }else{
          depth[j]=z
          data[k]=red;data[k+1]=green;data[k+2]=blue;data[k+3]=255
        }
      }
    }
  }
  for(const glass of [false,true])for(const patch of s.surfaces){
    if(!!patch.glass!==glass)continue
    const color=palette[patch.hue]
    const grid=patch.grid.map(row=>row.map(place))
    for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){
      const a=grid[i-1][j-1],b=grid[i][j-1],c=grid[i][j],e=grid[i-1][j]
      face(a,b,c,color,glass);face(a,c,e,color,glass)
    }
  }
  ctx.putImageData(picture,0,0)
  const visible=(x:number,y:number,z:number)=>{
    const i=Math.round(x),j=Math.round(y)
    return i<0||j<0||i>=w||j>=h||z+1.7*d>=depth[i+j*w]
  }
  ctx.lineCap='round';ctx.lineJoin='round'
  for(const trace of s.wires){
    const points=trace.path.map(place)
    ctx.beginPath()
    ctx.strokeStyle=css(palette[trace.hue])
    ctx.lineWidth=d*trace.width
    ctx.globalAlpha=trace.alpha??1
    ctx.setLineDash(trace.dash?[4*d,5*d]:[])
    let on=false
    for(let i=1;i<points.length;i++){
      const [x,y,z]=points[i-1],next=points[i]
      const dx=next[0]-x,dy=next[1]-y,dz=next[2]-z
      const n=trace.through?1:Math.max(1,Math.ceil(Math.hypot(dx,dy)/1.3))
      // Subdivide only at visibility changes to keep line dashes continuous.
      let u=x,v=y
      for(let j=0;j<=n;j++){
        const curX=x+dx*j/n,curY=y+dy*j/n
        const ok=!!trace.through||visible(curX,curY,z+dz*j/n)
        if(!ok&&on)ctx.lineTo(u,v)
        if(ok&&!on)ctx.moveTo(curX,curY)
        on=ok;u=curX;v=curY
      }
      if(on)ctx.lineTo(next[0],next[1])
    }
    ctx.stroke()
  }
  ctx.globalAlpha=1
  ctx.setLineDash([])
  ctx.font='600 '+d*(rect.width<380?12.5:14)+'px "DM Sans Variable", "Microsoft YaHei", sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const {point,hue,radius,text} of s.pins){
    const [x,y,z]=place(point)
    ctx.fillStyle=css(palette[hue])
    ctx.strokeStyle=css(palette.pearl)
    ctx.lineWidth=1.5*d
    if(radius>0&&(!text||visible(x,y,z))){
      ctx.beginPath();ctx.arc(x,y,d*radius,0,2*Math.PI);ctx.fill();ctx.stroke()
    }
    if(text&&rect.width>182&&visible(x,y,z)){
      const pad=ctx.measureText(text).width/2+3*d
      const px=Math.max(pad,Math.min(w-pad,x+(x<w/2?-1:1)*pad*.6))
      const py=Math.max(9*d,Math.min(h-9*d,y+(y<h*.6?-1:1)*(radius+11)*d))
      ctx.lineWidth=4*d
      ctx.strokeText(text,px,py);ctx.fillText(text,px,py)
    }
  }
}
