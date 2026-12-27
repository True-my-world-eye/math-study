import {useEffect,useState} from 'react'

// A fresh tab can already use the server's build while another tab still
// owns the offline copy. Never interrupt a timed exam by reloading it here.
export function useInstalledUpdate(){
  const [worker,change]=useState<ServiceWorker>()
  useEffect(()=>{
    if(!import.meta.env.PROD||!navigator.serviceWorker)return
    const watch=new AbortController()
    const {signal}=watch
    void navigator.serviceWorker.ready.then(reg=>{
      if(signal.aborted)return
      const sync=()=>{
        const pending=reg.waiting
        change(pending?.state==='installed'&&reg.active?pending:undefined)
      }
      const observe=()=>{
        reg.installing?.addEventListener('statechange',sync,{signal})
        reg.waiting?.addEventListener('statechange',sync,{signal})
        sync()
      }
      reg.addEventListener('updatefound',observe,{signal})
      navigator.serviceWorker.addEventListener('controllerchange',sync,{signal})
      window.addEventListener('focus',observe,{signal})
      observe()
    }).catch(()=>{/* The offline panel reports unavailable browser storage. */})
    return ()=>watch.abort()
  },[])
  return worker
}
