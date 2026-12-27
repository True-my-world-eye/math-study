import type {Track} from './model'

// Injected only by scripts/web.mjs. A website must not probe the hosting
// origin for the desktop library or assume that it owns the origin root.
export type WebFile={path:string,integrity:string,count:number}
declare const __MATH_WEB__:Partial<Record<Track,WebFile>>|undefined
export const webFiles=typeof __MATH_WEB__==='undefined'?undefined:__MATH_WEB__
export const website=webFiles!==undefined
export const withExams=!!webFiles?.[1]
export const edition=website?withExams?'个人学习网站':'通用网站':'本机学习版'

// HTTP on a private network can lack randomUUID and service workers.
// Keep local study records usable there. Never use these IDs for authentication.
export function newId(){
  if(crypto.randomUUID)return crypto.randomUUID()
  const b=crypto.getRandomValues(new Uint8Array(16))
  b[6]=(b[6]&15)|64
  b[8]=(b[8]&63)|128
  return Array.from(b,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('')
}
