export type Part={index:number,scale:number,height:number}
// Keep each problem intact. Among layouts with the fewest sheets, prefer
// comparable whitespace on adjacent pages over leaving a lone final problem.
export function paginate(heights:number[],capacity:number,breaks=new Set<number>()){
  if(!Number.isFinite(capacity)||capacity<=0||heights.some(n=>!Number.isFinite(n)||n<=0))throw Error('无法测量试卷内容')
  const parts=heights.map((n,index)=>({index,scale:Math.min(1,capacity/n),height:Math.min(capacity,n)}))
  const count=parts.length
  const cost:{pages:number,penalty:number,after:number}[]=new Array(count+1)
  cost[count]={pages:0,penalty:0,after:count}
  for(let i=count-1;i>=0;i--){
    let sum=0
    let best={pages:Infinity,penalty:Infinity,after:i+1}
    for(let j=i;j<count;j++){
      sum+=parts[j].height
      if((j>i&&breaks.has(j))||sum>capacity)break
      const tail=cost[j+1]
      const pages=tail.pages+1,penalty=tail.penalty+(capacity-sum)**2
      if(pages<best.pages||pages===best.pages&&penalty<best.penalty)best={pages,penalty,after:j+1}
    }
    cost[i]=best
  }
  const pages:Part[][]=[]
  for(let i=0;i<count;i=cost[i].after)pages.push(parts.slice(i,cost[i].after))
  return pages
}
