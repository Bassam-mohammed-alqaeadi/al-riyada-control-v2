"use client"

import { useId, useState, type ComponentPropsWithoutRef } from "react"
import { AlertCircle } from "lucide-react"
import { Input } from "./input"

type FieldProps = ComponentPropsWithoutRef<"input"> & {
  label: string
  description?: string
  error?: string
}

function nativeError(input: HTMLInputElement): string {
  const { validity } = input
  if (validity.valueMissing) return "هذا الحقل مطلوب."
  if (validity.typeMismatch && input.type === "email") return "أدخل بريدًا إلكترونيًا صحيحًا."
  if (validity.tooShort) return `يجب ألا يقل النص عن ${input.minLength} أحرف.`
  if (validity.tooLong) return `يجب ألا يتجاوز النص ${input.maxLength} حرفًا.`
  if (validity.rangeUnderflow) return `يجب ألا تقل القيمة عن ${input.min}.`
  if (validity.rangeOverflow) return `يجب ألا تتجاوز القيمة ${input.max}.`
  return "تحقق من صيغة القيمة المدخلة."
}

export function FieldError({ id, message }: { id?: string; message: string }) {
  return <small id={id} className="ui-field-error" role="alert"><AlertCircle size={14} aria-hidden="true" /><span>{message}</span></small>
}

export function Field({ label, description, error, id, onChange, onInvalid, ...props }: FieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const [localError, setLocalError] = useState("")
  const message = error || localError
  const descriptionId = description || message ? `${fieldId}-description` : undefined
  const describedBy = [props["aria-describedby"], descriptionId].filter(Boolean).join(" ") || undefined

  return (
    <div className="ui-field">
      <label htmlFor={fieldId}>{label}</label>
      <Input {...props} id={fieldId} aria-invalid={message ? true : props["aria-invalid"]} aria-describedby={describedBy}
        onChange={event => { setLocalError(""); onChange?.(event) }}
        onInvalid={event => {
          if (event.currentTarget.closest(".shared-modal-form")) {
            event.preventDefault()
            setLocalError(nativeError(event.currentTarget))
          }
          onInvalid?.(event)
        }} />
      {message ? <FieldError id={descriptionId} message={message} /> : descriptionId && <small id={descriptionId}>{description}</small>}
    </div>
  )
}
