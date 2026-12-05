"use client"
import {useState} from "react"
import {Button} from "@/components/ui/button"
import {SelectMenu} from "@/components/ui/select-menu"
import {DataTable,TableFooter} from "@/components/shared/data-table"
import {TableSearch,TableToolbar,Pagination,Tabs} from "@/components/shared/table-controls"
import {ResultNotice} from "@/components/shared/result-notice"
import {EmptyState} from "@/components/shared/empty-state"
import {SurfaceCard,CardHeader} from "@/components/shared/surface-card"
import {CardGrid} from "@/components/patterns/data-views"
import {ResourceListLayout} from "@/components/patterns/page-layouts"
import {ViewModal,DetailGrid} from "@/components/shared/modal"
import {queryRows,validateView,type Row} from "@/lib/dynamic-ui/view-runtime"
import {labelFor,type FormDefinition,type ViewDefinition,type FieldValue} from "@/lib/dynamic-ui/definitions"
const form:FormDefinition={version:1,key:"demo",sections:[{key:"main",label:{ar:"البيانات"},fields:[{key:"name",kind:"text",label:{ar:"الاسم"}},{key:"count",kind:"integer",label:{ar:"الكمية"}},{key:"active",kind:"boolean",label:{ar:"متاح"}}]}]}
const columns=form.sections.flatMap(s=>s.fields.map(f=>({field:f.key,label:f.label})))
const sample:Row[]=Array.from({length:12},(_,i)=>({id:String(i+1),values:{name:"عنصر توضيحي "+(i+1),count:i*3,active:i%2===0}}))
const render=(value:FieldValue|undefined)=>value===null||value===undefined?"—":typeof value==="boolean"?(value?"نعم":"لا"):String(value)
export function DynamicViewPreview(){
 const [kind,setKind]=useState<"table"|"cards">("table"),[search,setSearch]=useState(""),[sort,setSort]=useState("name"),[direction,setDirection]=useState<"asc"|"desc">("asc"),[page,setPage]=useState(1),[size,setSize]=useState("5")
 const [visible,setVisible]=useState(columns.map(c=>c.field)),[selected,setSelected]=useState<Row|null>(null)
 const view:ViewDefinition={version:1,key:"demo_view",kind,columns:columns.filter(c=>visible.includes(c.field))}
 if(!validateView(view,form))return <ResultNotice tone="error" message="تعريف العرض غير صالح."/>
 const result=queryRows(sample,view,{search,sortField:sort,direction,page,pageSize:Number(size)})
 return <div className="arc-stack"><ResultNotice tone="info" message="عرض ديناميكي من تعريفات محلية وبيانات اصطناعية؛ لا توجد عمليات حفظ."/>
 <ResourceListLayout toolbar={<><TableToolbar><TableSearch value={search} onValueChange={v=>{setSearch(v);setPage(1)}}/><SelectMenu label="ترتيب حسب" value={sort} options={view.columns.map(c=>({value:c.field,label:labelFor(c.label)}))} onChange={v=>{setSort(v);setPage(1)}}/><Button variant="secondary" onClick={()=>{setDirection(d=>d==="asc"?"desc":"asc");setPage(1)}}>{direction==="asc"?"تصاعدي":"تنازلي"}</Button><SelectMenu label="عدد الصفوف" value={size} options={["5","10","20"]} onChange={v=>{setSize(v);setPage(1)}}/></TableToolbar><Tabs value={kind} items={[{value:"table",label:"جدول"},{value:"cards",label:"بطاقات"}]} onChange={setKind}/><div className="pref-options">{columns.map(c=><Button key={c.field} variant={visible.includes(c.field)?"default":"secondary"} aria-pressed={visible.includes(c.field)} disabled={visible.length===1&&visible.includes(c.field)} onClick={()=>{const next=visible.includes(c.field)?visible.filter(k=>k!==c.field):[...visible,c.field];setVisible(next);if(!next.includes(sort))setSort(next[0]);setPage(1)}}>{labelFor(c.label)}</Button>)}</div></>}>
 {!result.rows.length?<EmptyState kind="search"/>:kind==="table"?<DataTable label="العرض الديناميكي"><thead><tr>{view.columns.map(c=><th key={c.field} scope="col">{labelFor(c.label)}</th>)}<th scope="col">الإجراءات</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id}>{view.columns.map(c=><td key={c.field}>{render(row.values[c.field])}</td>)}<td><Button variant="view" size="sm" onClick={()=>setSelected(row)}>معاينة</Button></td></tr>)}</tbody></DataTable>:<CardGrid>{result.rows.map(row=><SurfaceCard key={row.id} className="workspace-panel arc-stack"><CardHeader title={"سجل "+row.id}/><DetailGrid items={view.columns.map(c=>({label:labelFor(c.label),value:render(row.values[c.field])}))}/><Button variant="view" onClick={()=>setSelected(row)}>معاينة</Button></SurfaceCard>)}</CardGrid>}
 <TableFooter summary={result.total+" سجل توضيحي"} pagination={<Pagination page={result.page} lastPage={result.lastPage} onChange={setPage}/>}/>
 </ResourceListLayout><ViewModal open={!!selected} title="تفاصيل السجل التوضيحي" onClose={()=>setSelected(null)}>{selected&&<DetailGrid items={columns.map(c=>({label:labelFor(c.label),value:render(selected.values[c.field])}))}/>}</ViewModal></div>
}
