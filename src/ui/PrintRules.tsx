// Separate hairlines keep their spacing in Chromium PDFs and in PDF rasterizers.
export function PrintRules({space,writing=false}:{space:number,writing?:boolean}){
  const count=Math.max(1,Math.floor(space/((writing?9:8)*96/25.4)))
  return <div className="pr-rules" aria-hidden="true">
    {Array.from({length:count},(_,i)=><i key={i}/>)}
  </div>
}
