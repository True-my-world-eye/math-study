import index from '../../.generated/figures.json'
import {match} from './library'
import {chapterName} from './chapters'
import type {Topic} from './model'

export const kindsOfFigures=[['','全部'],['plot','平面图'],['space','空间图'],['board','逐步推演']] as const
export type FigureKind=typeof kindsOfFigures[number][0]
type Info={kind:Exclude<FigureKind,''>,title:string,controls:string[]}
const figures=index as Record<string,Info>
export function figureOf(id:string):Info|undefined{
  return Object.hasOwn(figures,id)?figures[id]:undefined
}
export function figureMatches(tp:Topic,kind:FigureKind,q:string){
  const info=figureOf(tp.id)
  return !!info&&(!kind||kind===info.kind)&&(!q||match([tp.title,tp.aliases,chapterName(tp.chapter),info.title,...info.controls].join(' '),q))
}
export const figureUrl=(id:string)=>'/topic/'+id+'?section=diagram'
export const figureBrowse=(id:string)=>'/study/figures?at='+id
