import { Skeleton } from "@/components/ui/skeleton"
import { DataTable, TableFooter } from "./data-table"
export function TableSkeleton({columns,rows=6,label="جارٍ تحميل البيانات"}:{columns:string[];rows?:number;label?:string}) {
  return <div role="status" aria-busy="true" className="shared-table-loading"><span className="sr-only">{label}</span><div aria-hidden="true"><DataTable label={label}><thead><tr>{columns.map((name,i)=><th key={i} scope="col">{name}</th>)}</tr></thead><tbody>{Array.from({length:Math.max(1,Math.min(15,rows))},(_,i)=><tr key={i}>{columns.map((_,j)=><td key={j}><Skeleton className="loading-line"/></td>)}</tr>)}</tbody></DataTable><TableFooter summary={<Skeleton className="loading-line loading-summary"/>}/></div></div>
}
export function LoadingBlock({label="جارٍ تحميل البيانات",rows=3}:{label?:string;rows?:number}) {
 return <div role="status" aria-busy="true" className="space-y-3 p-3"><span className="sr-only">{label}</span>{Array.from({length:rows},(_,i)=><Skeleton key={i} className="h-9 w-full"/>)}</div>
}
