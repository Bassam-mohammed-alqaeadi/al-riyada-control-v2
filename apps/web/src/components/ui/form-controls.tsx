"use client"
import { useId,useState,type ComponentPropsWithoutRef } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Field, FieldError } from "./field"
import { cn } from "@/lib/utils"

export function Checkbox({className,...props}:Omit<ComponentPropsWithoutRef<"input">,"type">) {
  return <input {...props} type="checkbox" className={cn("shared-checkbox",className)}/>
}
export function TextareaField({label,error,id,description,className,onChange,onInvalid,...props}:ComponentPropsWithoutRef<"textarea">&{label:string;error?:string;description?:string}) {
  const generated=useId();const fieldId=id??generated;const [localError,setLocalError]=useState("")
  const message=error||localError;const describedBy=[props["aria-describedby"],message||description?fieldId+"-description":undefined].filter(Boolean).join(" ")||undefined
  return <div className="ui-field"><label htmlFor={fieldId}>{label}</label><textarea {...props} id={fieldId} className={cn("ui-input shared-textarea",className)} aria-invalid={message?true:props["aria-invalid"]} aria-describedby={describedBy} onChange={e=>{setLocalError("");onChange?.(e)}} onInvalid={e=>{if(e.currentTarget.closest(".shared-modal-form")){e.preventDefault();setLocalError(e.currentTarget.validity.valueMissing?"هذا الحقل مطلوب.":"تحقق من القيمة المدخلة.")}onInvalid?.(e)}}/>{message?<FieldError id={fieldId+"-description"} message={message}/>:description&&<small id={fieldId+"-description"}>{description}</small>}</div>
}
export function PasswordField({className,...props}:Omit<React.ComponentProps<typeof Field>,"type">) {
  const [visible,setVisible]=useState(false)
  return <div className="shared-password-field"><Field {...props} type={visible?"text":"password"} className={cn("shared-password-input",className)}/><button type="button" className="shared-password-toggle" aria-label={visible?"إخفاء كلمة المرور":"إظهار كلمة المرور"} aria-pressed={visible} disabled={props.disabled} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={17} aria-hidden="true"/>:<Eye size={17} aria-hidden="true"/>}</button></div>
}
