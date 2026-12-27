import type {Track} from './model'

// Page bounds are also used for validating a backup when the PDF library is disconnected.
const pageLimits={wu27:235,wu26:308,select:115,drill:347,
  zc:586,zl:213,zp:173,fl:213,fp:226,z1q:193,z1a:568,z2q:135,z2a:400,z3q:177,z3a:517,
  j1c:276,j1l:106,j1p:107,j2l:144,j3q:247,j3a:244}
export const volumes:Record<string,number>=pageLimits
export const bookIds=Object.keys(pageLimits) as (keyof typeof pageLimits)[]
export const sectionSizes:Record<Track,Record<string,number>>={
  1:{
    bc00:16,bc01:23,bc02:12,bc03:15,bc04:18,bc05:24,bc06:22,bc07:5,bc08:25,bc09:36,bc10:19,bc11:11,bc12:7,bc13:24,bc14:24,bc15:21,bc16:19,bc17:14,bc18:16,
    bl01:11,bl02:19,bl03:15,bl04:17,bl05:23,bl06:27,
    bp01:14,bp02:11,bp03:14,bp04:21,bp05:8,bp06:24,
    sc01:38,sc02:11,sc03:22,sc04:16,sc05:33,sc06:21,sc07:3,sc08:19,sc09:28,sc10:26,sc11:9,sc12:5,sc13:40,sc14:41,sc15:40,sc16:40,sc17:15,sc18:29,
    sl01:7,sl02:4,sl03:10,sl04:8,sl05:15,sl06:11,sl07:9,sl08:21,sl09:27,
    sp01:6,sp02:9,sp03:7,sp04:7,sp05:12,sp06:21,sp07:4,sp08:12,sp09:30,
    t01:22,t02:22,t03:22,t04:22
  },
  2:{
    bc00:16,bc01:23,bc02:12,bc03:15,bc04:18,bc05:24,bc06:22,bc07:5,bc08:25,bc09:36,bc10:19,bc11:11,bc12:7,bc13:24,bc14:24,bc15:20,
    bl01:11,bl02:19,bl03:14,bl04:14,bl05:23,bl06:25,
    sc01:38,sc02:11,sc03:22,sc04:16,sc05:32,sc06:21,sc07:3,sc08:19,sc09:28,sc10:26,sc11:9,sc12:5,sc13:40,sc14:41,sc15:38,
    sl01:7,sl02:4,sl03:9,sl04:8,sl05:13,sl06:7,sl07:9,sl08:21,sl09:25,
    t01:22,t02:22,t03:22,t04:22
  },
  3:{
    bc00:16,bc01:23,bc02:12,bc03:15,bc04:14,bc05:21,bc06:22,bc07:6,bc08:24,bc09:36,bc10:13,bc11:11,bc12:4,bc13:25,bc14:24,bc15:24,bc16:16,
    bl01:11,bl02:19,bl03:14,bl04:14,bl05:23,bl06:25,
    bp01:14,bp02:11,bp03:14,bp04:21,bp05:8,bp06:17,
    sc01:38,sc02:11,sc03:21,sc04:14,sc05:30,sc06:21,sc07:7,sc08:19,sc09:28,sc10:20,sc11:8,sc12:3,sc13:40,sc14:41,sc15:39,sc16:36,
    sl01:7,sl02:4,sl03:9,sl04:8,sl05:13,sl06:7,sl07:9,sl08:21,sl09:24,
    sp01:6,sp02:9,sp03:7,sp04:7,sp05:12,sp06:21,sp07:3,sp08:12,sp09:21,
    t01:22,t02:22,t03:22,t04:22
  }
}
export function validWorkbookId(track:Track,id:string){
  const m=/^z([123])q-((?:[bs][clp]|t)\d\d)-([1-9]\d?)$/.exec(id)
  return !!m&&Number(m[1])===track&&Number(m[3])<=sectionSizes[track][m[2]]
}

export function printBookmark(track:Track,kind:'drill'|'workbook',id:string){
  if(kind==='drill'){
    if(!validDrillId(track,id)||(/^\d+$/.test(id)&&track!==2))return
    return {name:'660 题 · 第 '+id.split('-').at(-1)+' 题',info:(track===3?'2026':'2027')+' 年版 · 纸书页码与关联考点',path:'/textbooks?item='+id}
  }
  if(!validWorkbookId(track,id))return
  const [,group,no]=id.split('-')
  const label=group[0]==='t'?'综合篇 第 '+Number(group.slice(1))+' 套':
    (group[0]==='b'?'基础篇':'强化篇')+' '+(group[1]==='c'?'高数':group[1]==='l'?'线代':'概率')+' '+(group.endsWith('00')?'零基础':'第 '+Number(group.slice(2))+' 章')
  return {name:'1000 题 · '+label+' · 第 '+no+' 题',info:'2027 年版 · 纸书页码与关联考点',path:'/textbooks?item='+id}
}
export const drillBlocks={
  1:[['j1c',1,360],['j1l',361,510],['j1p',511,660]],
  2:[['drill',1,460],['j2l',461,660]],
  3:[['j3q',1,660]]
} as const
export const drillId=(book:string,no:number)=>book==='drill'?String(no):book+'-'+no
export function validDrillId(track:Track,id:string){
  // Numeric keys are the original math II calculus notes. Old profiles on other
  // tracks could also save these, so keep their original source unambiguous.
  if(/^[1-9]\d{0,2}$/.test(id))return +id<=460
  const no=Number(id.split('-')[1])
  return Number.isInteger(no)&&drillBlocks[track].some(([book,first,last])=>no>=first&&no<=last&&drillId(book,no)===id)
}
