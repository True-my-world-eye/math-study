import type {Book,TextRow} from './model'
import type {PageWindows} from './windows'

// A tab-scoped file, never serialized into IndexedDB, Cache Storage, router
// state or the study backup. A detached library cannot serve new requests.
export type ShelfReader={
  books:Book[]
  page:(id:string,page:number)=>Promise<Blob>
  windows:(id:string)=>Promise<PageWindows>
  text:()=>Promise<TextRow[]>
}
let reader:ShelfReader|undefined
export const localReader=()=>reader
export function setReader(next?:ShelfReader){reader=next}
