export type ChoiceGuide={text:string,why:string,correct:boolean,back?:string}
export type Probe={ask:string,choices:ChoiceGuide[]}
export type Reading=Probe&{
  stamp:string
  alternate?:Probe
  needs:string[]
  title:string
  body:string[]
}
export type Step={title:string,body:string,points?:number}
export type StemExtra={source:string,lines:string[]}
export type StemCrop=[index:number,x:number,y:number,width:number,height:number]
export type StemText={paragraphs:string[],options?:string[],illustration?:boolean,crops?:StemCrop[]}
/** In an illustrated choice item the last four crops are aligned to A, B, C and D. */
export function figureOptions(data?:StemText){
  const {crops,options}=data??{}
  return crops&&options?.length===4&&crops.length>=4&&options.every((s,i)=>s==='图 '+'ABCD'[i])?crops.slice(-4):undefined
}
export type Comparison={
  id:string
  title:string
  ask:string
  parts:{keys:string[],tag:string,why:string}[]
  rule:string
  question:string
  answer:string
  versions:Record<string,string>
  extended?:boolean
  also?:string[]
}
export type StepCard=Probe&{stamp:string,at:number}
export type Coaching={
  card?:StepCard
  foundation?:{id:string,text:string,at:number}
  twins?:string[]
  comparisons?:Comparison[]
  stem?:StemText
  supplement?:StemExtra
  title:string
  cue:string
  setup:string
  steps:Step[]
  verify:string
  alternative?:string
  transfer?:[string,string]
  transferStamp?:string
  transferPrevious?:string
  options?:Record<string,string>
}
export type Attached={version:string,topic:string,kind:string,points:number,answer:string,guide:Coaching}
export type ByTrack=Record<string,Attached>
export function readingText(x:Reading){
  return [x.title,...x.body,probeText(x),...(x.alternate?[probeText(x.alternate)]:[])].join(' ')
}
export function probeText(x:Probe){
  return [x.ask,...x.choices.flatMap(c=>[c.text,c.why])].join(' ')
}
export type Connection={from:string,why:string,ask:string,answer:string}
