export type CatalogKind = "product" | "service" | "bundle"
export type CatalogStatus = "draft" | "ready" | "archived"
export type AttributeValue = string | number | boolean | null
export type CatalogField = { key:string; label:string; kind:"text"|"integer"|"boolean"|"select"; required:boolean; options?:{value:string;label:string}[] }
export type CatalogType = { id:string; key:string; name:string; version:number; fields:CatalogField[] }
export type CatalogItem = { id:string; type_id:string; code:string; name:string; name_en:string|null; category:string|null; description:string|null; price_mode:"fixed"|"quote"; amount:string|null; currency_code:string; status:CatalogStatus; attributes:Record<string,AttributeValue>; revision:number }
export type CatalogDraft = Omit<CatalogItem,"id"|"currency_code"|"revision">
export type CatalogFilters = {q:string;status:""|CatalogStatus;sort:"newest"|"name"|"code"}
export const kindLabels:Record<CatalogKind,string> = {product:"المنتجات",service:"الخدمات",bundle:"الباقات"}
export const statusLabels:Record<CatalogStatus,string> = {draft:"مسودة",ready:"جاهز للمراجعة",archived:"مؤرشف"}
export const validKey=(key:string)=>/^[a-z][a-z0-9_]{0,63}$/.test(key)&&!["constructor","prototype","__proto__"].includes(key)
export const validAmount=(amount:string)=>/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(amount)
export function validateType(key:string,name:string,fields:CatalogField[]):string|null{
 if(!validKey(key)||!name.trim()||name.length>160||fields.length>20)return "تحقق من اسم النوع ومفتاحه وعدد الحقول."
 if(new Set(fields.map(f=>f.key)).size!==fields.length)return "مفاتيح الحقول يجب أن تكون فريدة."
 for(const f of fields){
  if(!validKey(f.key)||!f.label.trim()||f.label.length>160||!["text","integer","boolean","select"].includes(f.kind))return "تحقق من مفتاح الحقل واسمه ونوعه."
  if(f.kind==="select"&&(!f.options?.length||f.options.length>30||new Set(f.options.map(o=>o.value)).size!==f.options.length||f.options.some(o=>!validKey(o.value)||!o.label.trim()||o.label.length>160)))return "حدد خيارات صالحة وفريدة لكل حقل اختيار."
 }
 return null
}
export function validateDraft(d:CatalogDraft,t:CatalogType):string|null{
 if(d.type_id!==t.id||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(d.code)||!d.name.trim()||d.name.length>160||(d.name_en?.length??0)>160||(d.category?.length??0)>120||(d.description?.length??0)>5000)return "تحقق من البيانات الأساسية."
 if(d.price_mode==="fixed"?(d.amount===null||!validAmount(d.amount)):d.price_mode!=="quote"||d.amount!==null)return "حدد سعراً صحيحاً أو اختر طلب عرض."
 if(!["draft","ready","archived"].includes(d.status))return "حالة غير صالحة."
 if(Object.keys(d.attributes).some(key=>!t.fields.some(f=>f.key===key)))return "خاصية غير معرفة."
 for(const f of t.fields){
  const v=Object.hasOwn(d.attributes,f.key)?d.attributes[f.key]:null
  if(v==null||(typeof v==="string"&&!v.trim())){if(f.required)return "الحقل مطلوب: "+f.label;continue}
  if(f.kind==="text"&&(typeof v!=="string"||v.length>1000)||f.kind==="integer"&&(typeof v!=="number"||!Number.isInteger(v)||v< -2147483648||v>2147483647)||f.kind==="boolean"&&typeof v!=="boolean"||f.kind==="select"&&!f.options?.some(o=>o.value===v))return "قيمة غير صالحة: "+f.label
 }
 return null
}
export function filterItems(items:CatalogItem[],filters:CatalogFilters){
 const q=filters.q.trim().toLowerCase()
 const result=items.filter(r=>(!filters.status||r.status===filters.status)&&[r.name,r.name_en,r.code,r.category].some(v=>(v??"").toLowerCase().includes(q)))
 if(filters.sort==="name")result.sort((a,b)=>a.name.localeCompare(b.name,"ar"))
 if(filters.sort==="code")result.sort((a,b)=>a.code.localeCompare(b.code))
 return result
}
