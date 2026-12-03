import type { FormDefinition, FormValues, ViewDefinition, FieldValue } from "./definitions"
export type Row = {id:string;values:FormValues}
export type ViewQuery = {search:string;sortField:string;direction:"asc"|"desc";page:number;pageSize:number}
export function validateView(view:ViewDefinition,form:FormDefinition):boolean{
 const fields=new Set(form.sections.flatMap(s=>s.fields.map(f=>f.key)))
 return view.version===1&&(view.kind==="table"||view.kind==="cards")&&view.columns.length>0&&view.columns.length<=30&&new Set(view.columns.map(c=>c.field)).size===view.columns.length&&view.columns.every(c=>fields.has(c.field)&&typeof c.label.ar==="string"&&!!c.label.ar.trim())
}
function display(v:FieldValue|undefined){return v===null||v===undefined?"":typeof v==="boolean"?(v?"نعم":"لا"):String(v)}
export function queryRows(rows:readonly Row[],view:ViewDefinition,query:ViewQuery){
 const keys=view.columns.map(c=>c.field)
 const term=query.search.trim().toLocaleLowerCase("ar")
 const filtered=rows.filter(row=>keys.some(k=>display(row.values[k]).toLocaleLowerCase("ar").includes(term)))
 if(keys.includes(query.sortField)){
  const key=query.sortField
  filtered.sort((a,b)=>{
   const x=a.values[key],y=b.values[key]
   if(x===null||x===undefined)return y===null||y===undefined?0:1
   if(y===null||y===undefined)return -1
   const cmp=typeof x==="number"&&typeof y==="number"?x-y:display(x).localeCompare(display(y),"ar",{numeric:true})
   return query.direction==="desc"?-cmp:cmp
  })
 }
 const size=Number.isSafeInteger(query.pageSize)?Math.min(100,Math.max(1,query.pageSize)):20
 const lastPage=Math.max(1,Math.ceil(filtered.length/size))
 const page=Number.isSafeInteger(query.page)?Math.max(1,Math.min(lastPage,query.page)):1
 return {rows:filtered.slice((page-1)*size,page*size),total:filtered.length,page,lastPage}
}
