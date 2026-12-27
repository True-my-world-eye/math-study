export const mapPath='/study/map'
export function mapLink(goal:string,via?:string,trail:string[]=[],paper?:string){
  const p=new URLSearchParams({goal})
  if(trail.length)p.set('via',trail.join('.'))
  if(via)p.set('pick',via)
  if(paper)p.set('paper',paper)
  return mapPath+'?'+p.toString()
}
