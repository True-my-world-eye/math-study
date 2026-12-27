import {useLayoutEffect,useState} from 'react'
import {createSearchParams,useNavigationType,useSearchParams,type URLSearchParamsInit,type NavigateOptions} from 'react-router-dom'

// HashRouter commits navigations on a transition. A controlled search field
// needs its new value now, otherwise fast input can be replaced with an older
// query while the results render. Keep a short-lived local copy until the
// matching address is visible. Links and Back/Forward own their query.
export function useFilterParams(){
  const [url,navigate]=useSearchParams()
  const movement=useNavigationType()
  const [pending,edit]=useState<URLSearchParams>()
  useLayoutEffect(()=>{
    edit(current=>movement==='REPLACE'&&current&&current.toString()!==url.toString()?current:undefined)
  },[url,movement])
  function set(query:URLSearchParamsInit,opts:NavigateOptions={replace:true}){
    const next=createSearchParams(query)
    edit(next)
    navigate(next,opts)
  }
  return [pending??url,set] as const
}
