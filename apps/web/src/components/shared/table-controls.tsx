"use client"
import { Search, X } from "lucide-react"
import type { ReactNode, ComponentPropsWithoutRef } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export function TableSearch({value,onValueChange,label="بحث",placeholder=label,...props}:Omit<ComponentPropsWithoutRef<"input">,"value"|"onChange"> & {value:string;onValueChange:(value:string)=>void;label?:string}) {
  return <div className="table-search"><Search size={17} aria-hidden="true"/><Input {...props} aria-label={label} placeholder={placeholder} value={value} onChange={e=>onValueChange(e.target.value)}/>{value&&<button type="button" className="clear-table-search" aria-label="مسح البحث" onClick={()=>onValueChange("")}><X size={15}/></button>}</div>
}
export function TableToolbar({children}:{children:ReactNode}) {return <div className="shared-table-toolbar">{children}</div>}
export function Pagination({page,lastPage,onChange}:{page:number;lastPage:number;onChange:(page:number)=>void}) {
  const last=Math.max(1,lastPage)
  return <nav aria-label="ترقيم الصفحات" className="shared-pagination"><Button type="button" variant="secondary" disabled={page<=1} onClick={()=>onChange(Math.max(1,page-1))}>السابق</Button><bdi dir="ltr" aria-live="polite">{page} / {last}</bdi><Button type="button" variant="secondary" disabled={page>=last} onClick={()=>onChange(Math.min(last,page+1))}>التالي</Button></nav>
}
export function Tabs<T extends string>({value,items,onChange,label="التبويبات"}:{value:T;items:{value:T;label:ReactNode;disabled?:boolean}[];onChange:(value:T)=>void;label?:string}) {
  return <div className="shared-tabs" role="group" aria-label={label}>{items.map(item=><Button type="button" key={item.value} variant={item.value===value?"default":"secondary"} aria-pressed={item.value===value} disabled={item.disabled} onClick={()=>onChange(item.value)}>{item.label}</Button>)}</div>
}
