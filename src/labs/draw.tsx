import type {ReactNode} from 'react'
import {gold,mint,type World} from './Graphs'
import type {Findings} from './common'
export type SliderSpec=[symbol:string,label:string,from:number,to:number,step:number,initial:number]
export type View=Findings&{picture:ReactNode,formula?:string}
export type Diagram={
  formula:string,task:string,inputs:SliderSpec[],presets:[label:string,values:number[]][],
  render:(...v:number[])=>View,
  scrub?:(u:number,v:number,current:number[])=>[number,number][]
}
export function Curve({w,lo,hi,f,color=mint,dash=false,steps=220,width=2.5}:{w:World,lo:number,hi:number,f:(x:number)=>number,color?:string,dash?:boolean,steps?:number,width?:number}){
  return <path d={w.path(lo,hi,f,steps)} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={dash?'6 4':undefined}/>
}
export function Line({w,a,b,color=gold,dash=false,width=1.8}:{w:World,a:[number,number],b:[number,number],color?:string,dash?:boolean,width?:number}){
  return <path d={'M'+w.pt(...a)+'L'+w.pt(...b)} stroke={color} strokeWidth={width} fill="none" strokeDasharray={dash?'5 4':undefined} strokeLinecap="round"/>
}
export function Poly({w,points,color=mint,fill=false,dash=false,width=2}:{w:World,points:number[][],color?:string,fill?:boolean,dash?:boolean,width?:number}){
  return <path d={points.map(([a,b],i)=>(i?'L':'M')+w.pt(a,b)).join('')+(fill?'Z':'')} stroke={color} strokeWidth={width} strokeLinejoin="round" fill={fill?color:'none'} fillOpacity=".16" strokeDasharray={dash?'5 4':undefined}/>
}
export function Vector({w,u,v,color=mint,start=[0,0]}:{w:World,u:number,v:number,color?:string,start?:number[]}){
  const x=w.x(u),y=w.y(v),a=w.x(start[0]),b=w.y(start[1]),len=Math.hypot(x-a,y-b)
  if(len<1)return null
  return <g transform={'translate('+a+' '+b+') rotate('+Math.atan2(y-b,x-a)*180/Math.PI+')'}>
    <path d={'M0 0H'+Math.max(0,len-6)} stroke={color} strokeWidth="2.5"/>
    <path transform={'translate('+len+' 0) scale('+Math.min(1,len/9)+')'} d="M0 0 -10 -4 -8 0 -10 4Z" fill={color}/>
  </g>
}
export const rad=(deg:number)=>deg*Math.PI/180
export const pos=(r:number,theta:number)=>[r*Math.cos(theta),r*Math.sin(theta)]
