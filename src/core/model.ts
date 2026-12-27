export type Track = 1 | 2 | 3
export type Subject = 'c' | 'l' | 'p'
export type Scope = '1' | '2' | '3' | '12' | '13' | '23' | '123'
export type Kind = 'choice' | 'fill' | 'written' | 'judge'
export const tracks: Track[] = [1,2,3]
export const names = {1:'数一',2:'数二',3:'数三'} as const
export const longNames = {1:'数学一',2:'数学二',3:'数学三'} as const
export const subjects = {c:'高等数学',l:'线性代数',p:'概率论与数理统计'} as const
export const subjectName = (s:Subject,t:Track) => s==='c'&&t===3?'微积分':subjects[s]
export const kinds={choice:'单选题',fill:'填空题',written:'解答题',judge:'判断题'} as const
export const inTrack = (x:{scope:string},t:Track) => x.scope.includes(String(t))
export const scopeName = (scope:string) => scope==='123'?'三卷通用':tracks.filter(n=>scope.includes(String(n))).map(n=>names[n]).join('、')
export interface Chapter {
  id: string
  title: string
  subject: Subject
  scope: Scope
  goal: string
}
export type Replay={lab:string,args:string[],note:string}
export interface Walk {
  replay?:Replay
  links:string[]
  prompt:string
  hint:string
  steps:string[]
  takeaway:string
}
export type Insight={title:string,body:string[],question:string,answer:string}
export interface Topic {
  walk?:Walk
  id:string
  chapter:string
  scope:Scope
  title:string
  aliases:string
  page:number
  intuition:string
  formula:string
  guide:string
  trap:string
}
export type Segment=[page:number,height:number,width:number]
export interface Annual {
  // A web paper has a complete typeset stem and no desktop scans.
  typeset?:true
  diagrams?:string[]
  track:Track
  year:number
  no:number
  label:string
  variant:string
  q:Segment[]
  a:Segment[]
  text:string
  stemVersion?:string
  printedPoints?:number
  tag:string
  group?:string
  related?:string[]
  debated?:boolean
  outside?:boolean
  correction?:string
}
export interface Method {
  id:string
  title:string
  scope:Scope
  subject:Subject
  cue:string
  guide:[string,string][]
  trap:string
  items:string[]
  topics:string[]
}
export const stages=['起步','进阶','综合'] as const
export interface MethodExercise {
  method:string
  stage:number
  title:string
  hint:string
  related:string[]
  credits:number[]
}
export interface Question {
  personal?:{source:string,created:number,archived?:true}
  id:string
  topic:string
  chapter:string
  scope:Scope
  kind:Kind
  points:number
  prompt:string
  options?:string[]
  answer?:string
  steps:string[]
  focus?:MethodExercise
  paper?:Annual
  teaching?:import('./teaching').Coaching
  replay?:Replay
}
export type FormulaRow={id:number,topic:string,label:string,formula:string,condition:string}
export type Sheet={id:string,subject:Subject,title:string,aliases:string,intro:string,rows:FormulaRow[]}
export type Collection={topics:Topic[],questions:Question[]}
export type StudyGuide={first:number[],refs:number[][],positions:[number,number,number,number,number,number][]}
export type WorkbookSet={
  id:string,title:string,chapters:string[],fromPage:number,toPage:number,
  answerFrom:number,answerTo:number,items:StudyGuide['positions']
}
export type PracticeSection={
  chapter:string,title:string,start:number,end:number,kind:'填空'|'选择',stage:0|1|2,bStart?:number
}
export type SubjectPractice={
  sections:PracticeSection[],positions:StudyGuide['positions'],answerEnds:number[],quizzes?:[string,number,number][]
}
export type ShelfData={
  practice?:SubjectPractice
  author:string,scope:Scope,subject:Subject|'mixed',short:string,cover:[string,string],
  ranges:[number,number,number][],chapters:Record<string,number[]>,topics?:Record<string,number>,sets?:WorkbookSet[]
}
export type Book={tags?:string[][],shelf?:ShelfData,guide?:StudyGuide,id:string,title:string,edition:string,kind:string,count:number,toc:[number,string,number][],hash:string}
export type TextRow=[book:string,page:number,text:string]
export const answerLetters=['A','B','C','D']
export const introYears=1997
export const currentYear=2027
export function origin(q:Question) {
  if(q.personal)return '我的题目 · '+(q.personal.source||kinds[q.kind])
  const p=q.paper
  return p ? p.year+' '+names[p.track]+(p.variant?' '+p.variant+' 卷':'')+' · '+(p.year<2009?kinds[q.kind]+' ':'')+'第 '+p.label+' 题'+(p.year===2027?'（回忆版）':'') : q.focus?'专题 · '+stages[q.focus.stage]+' · '+q.focus.title:'原创 · '+kinds[q.kind]
}
export function examTitle(t:Track,y:number) {
  return y+' '+longNames[t]+(y===2027?' · 回忆版':y<introYears?' · 早年选题':' · 历年真题')
}
export const picture=(q:Question,part:'q'|'a',i:number)=>'/local/papers/'+q.paper?.track+'/'+q.id+'-'+part+i+'.webp'
