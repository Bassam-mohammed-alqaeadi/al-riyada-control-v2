"use client"
import { useState } from "react"
import { Field } from "@/components/ui/field"
import { Checkbox } from "@/components/ui/form-controls"
import { SelectMenu } from "@/components/ui/select-menu"
import { Button } from "@/components/ui/button"
import { ResultNotice } from "@/components/shared/result-notice"
import { FormLayout, FormSection } from "@/components/patterns/page-layouts"
import { labelFor,type FormDefinition,type FormValues,type FieldValue } from "@/lib/dynamic-ui/definitions"
import { parseFormDefinition,initialValues,validateValues } from "@/lib/dynamic-ui/validation"
const examples:readonly FormDefinition[]=[
 {version:1,key:"equipment",sections:[{key:"basic",label:{ar:"معدات — مثال"},fields:[{key:"name",label:{ar:"الاسم"},kind:"text",required:true,maxLength:100},{key:"warranty",label:{ar:"الضمان بالأشهر"},kind:"integer",min:0,max:120,required:true},{key:"available",label:{ar:"متاح"},kind:"boolean"}]}]},
 {version:1,key:"service",sections:[{key:"basic",label:{ar:"خدمة — مثال"},fields:[{key:"name",label:{ar:"اسم الخدمة"},kind:"text",required:true,maxLength:100},{key:"coverage",label:{ar:"التغطية"},kind:"select",required:true,options:[{value:"city",label:{ar:"داخل المدينة"}},{value:"other",label:{ar:"حسب الاتفاق"}}]},{key:"duration",label:{ar:"المدة بالدقائق"},kind:"integer",min:1,max:1440}]}]}
]
function Preview({definition}:{definition:FormDefinition}){
 const [values,setValues]=useState<FormValues>(()=>initialValues(definition))
 const [errors,setErrors]=useState<Record<string,string>>({})
 const [success,setSuccess]=useState(false)
 function change(key:string,value:FieldValue){setValues(old=>({...old,[key]:value}));setErrors(old=>{const next={...old};delete next[key];return next});setSuccess(false)}
 return <FormLayout onSubmit={e=>{e.preventDefault();const result=validateValues(definition,values);setErrors(result);setSuccess(!Object.keys(result).length)}} actions={<><Button type="button" variant="secondary" onClick={()=>{setValues(initialValues(definition));setErrors({});setSuccess(false)}}>إعادة ضبط</Button><Button type="submit">تحقق من المثال</Button></>}>
 {definition.sections.map(section=><FormSection key={section.key} title={labelFor(section.label)}>{section.fields.map(f=>{
 const label=labelFor(f.label),v=values[f.key],error=errors[f.key]
 if(f.kind==="boolean")return <div key={f.key}><label className="pref-check"><Checkbox checked={v===true} onChange={e=>change(f.key,e.target.checked)}/>{label}</label>{error&&<p role="alert">{error}</p>}</div>
 if(f.kind==="select")return <SelectMenu key={f.key} field label={label} value={typeof v==="string"?v:""} options={f.options.map(o=>({value:o.value,label:labelFor(o.label)}))} onChange={value=>change(f.key,value)} error={error} required={f.required}/>
 return <Field key={f.key} label={label} type={f.kind==="integer"?"number":"text"} value={v===null||v===undefined?"":String(v)} required={f.required} min={f.kind==="integer"?f.min:undefined} max={f.kind==="integer"?f.max:undefined} step={f.kind==="integer"?1:undefined} maxLength={f.kind==="text"?f.maxLength:undefined} error={error} onChange={e=>change(f.key,f.kind==="integer"?(e.target.value===""?null:e.target.valueAsNumber):e.target.value)}/>
 })}</FormSection>)}
 {success&&<ResultNotice tone="success" message="نجح التحقق المحلي من المثال فقط؛ لا توجد عملية حفظ أو نشر."/>}
 </FormLayout>
}
export function DynamicFormPreview(){
 const [index,setIndex]=useState(0)
 const definition=parseFormDefinition(examples[index])
 return <div className="arc-stack"><ResultNotice tone="info" message="نموذجان توضيحيان يولدان من تعريفات مشتركة؛ لا تخزين أو صلاحيات أو API."/><div className="pref-options">{examples.map((example,i)=><Button key={example.key} variant={index===i?"default":"secondary"} aria-pressed={index===i} onClick={()=>setIndex(i)}>{i===0?"معدات":"خدمة"}</Button>)}</div>{definition?<Preview key={definition.key} definition={definition}/>:<ResultNotice tone="error" message="تعريف غير مدعوم"/>}</div>
}
