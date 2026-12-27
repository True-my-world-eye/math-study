import {useSyncExternalStore} from 'react'
import {localDay} from '../core/history'

// Route changes and resumes can occur just after midnight, before the next
// timer tick. Read the day during render and subscribe for pages left open.
const currentDay=()=>localDay(Date.now())
function subscribe(update:()=>void){
  const timer=window.setInterval(update,30000)
  window.addEventListener('focus',update)
  document.addEventListener('visibilitychange',update)
  return ()=>{
    window.clearInterval(timer)
    window.removeEventListener('focus',update)
    document.removeEventListener('visibilitychange',update)
  }
}
export const useStudyDate=()=>useSyncExternalStore(subscribe,currentDay)
