import type { FieldDefinition, FormDefinition, FormValues, FieldValue } from "./definitions"
const safeKey=/^[a-z][a-z0-9_]{0,63}$/
const reserved=new Set(["constructor","prototype","__proto__"])
const validKey=(key:unknown):key is string=>typeof key==="string"&&safeKey.test(key)&&!reserved.has(key)
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
const label=(x:unknown)=>object(x)&&typeof x.ar==="string"&&!!x.ar.trim()&&x.ar.length<=200&&(x.en===undefined||typeof x.en==="string"&&x.en.length<=200)
const integer=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)
function validField(x:unknown):x is FieldDefinition{
 if(!object(x)||!validKey(x.key)||!label(x.label)||(x.required!==undefined&&typeof x.required!=="boolean"))return false
 switch(x.kind){
 case "text":return x.maxLength===undefined||integer(x.maxLength)&&x.maxLength>=1&&x.maxLength<=10000
 case "integer":return (x.min===undefined||integer(x.min))&&(x.max===undefined||integer(x.max))&&!(integer(x.min)&&integer(x.max)&&x.min>x.max)
 case "boolean":return true
 case "select":return Array.isArray(x.options)&&x.options.length>0&&x.options.length<=100&&x.options.every(o=>object(o)&&validKey(o.value)&&label(o.label))&&new Set(x.options.map(o=>o.value)).size===x.options.length
 default:return false
 }
}
export function parseFormDefinition(input:unknown):FormDefinition|null{
 if(!object(input)||input.version!==1||!validKey(input.key)||!Array.isArray(input.sections)||input.sections.length<1||input.sections.length>20)return null
 const sectionKeys=new Set<string>(),fieldKeys=new Set<string>()
 for(const section of input.sections){
  if(!object(section)||!validKey(section.key)||sectionKeys.has(section.key)||!label(section.label)||!Array.isArray(section.fields)||section.fields.length<1)return null
  sectionKeys.add(section.key)
  for(const field of section.fields){if(!validField(field)||fieldKeys.has(field.key)||fieldKeys.size>=100)return null;fieldKeys.add(field.key)}
 }
 return input as FormDefinition
}
export function validateValues(form:FormDefinition,values:FormValues):Record<string,string>{
 const errors:Record<string,string>=Object.create(null)
 const fields=form.sections.flatMap(s=>s.fields)
 for(const key of Object.keys(values))if(!fields.some(f=>f.key===key))errors[key]="حقل غير معرف"
 for(const f of fields){
  const v=Object.hasOwn(values,f.key)?values[f.key]:null
  if(v===null||v===undefined||typeof v==="string"&&!v.trim()){if(f.required)errors[f.key]="هذا الحقل مطلوب";continue}
  if(f.kind==="text"&&(typeof v!=="string"||v.length>(f.maxLength??10000)))errors[f.key]="نص غير صالح"
  if(f.kind==="integer"&&(!integer(v)||v<(f.min??Number.MIN_SAFE_INTEGER)||v>(f.max??Number.MAX_SAFE_INTEGER)))errors[f.key]="عدد صحيح خارج الحدود"
  if(f.kind==="boolean"&&typeof v!=="boolean")errors[f.key]="قيمة منطقية مطلوبة"
  if(f.kind==="select"&&!f.options.some(o=>o.value===v))errors[f.key]="خيار غير مسموح"
 }
 return Object.fromEntries(Object.entries(errors))
}
export function initialValues(form:FormDefinition):FormValues{
 return Object.fromEntries(form.sections.flatMap(s=>s.fields.map(f=>[f.key,null as FieldValue])))
}
