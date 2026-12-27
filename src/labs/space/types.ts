import type {ReactNode} from 'react'
import type {Camera,Scene} from './scene'
import type {Findings} from '../common'

export type Field=[symbol:string,label:string,min:number,max:number,step:number,initial:number,display?:(v:number)=>string]
export type StudyView=Findings&{
  formula:string,scene:Scene,reading:string,
  line:string,trace?:ReactNode,drag?:(u:number,v:number)=>number[],
  steps?:{title:string,math:string,go:number[],active:boolean}[]
}
export interface SpaceModel{
  title:string,task:string,caption:string,angle:Camera,
  fields:Field[],modes:[string,string][],initial:string,
  examples:[string,number[],string?][],
  evaluate:(values:number[],mode:string)=>StudyView
}
