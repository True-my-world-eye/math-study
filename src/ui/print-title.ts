export function nameForPrint(s:string){
  const title=s.trim().replace(/\s+/g,' ')
  return title.length>42?title.slice(0,40)+'…':title
}
