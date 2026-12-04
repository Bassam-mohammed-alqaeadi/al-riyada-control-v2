"use client"

// Small presentational primitives for the control panel. They are plain elements styled by panel.css; no component library is added.
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from "lucide-react"

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: "primary" | "ghost" | "soft" | "danger"; size?: "md" | "sm"; block?: boolean; icon?: boolean }

export function PanelButton({ variant = "primary", size = "md", block, icon, className = "", type = "button", ...props }: ButtonProps) {
  const classes = ["rp-btn", `rp-btn-${variant}`, size === "sm" ? "rp-btn-sm" : "", icon ? "rp-btn-icon" : "", block ? "rp-btn-block" : "", className].filter(Boolean).join(" ")
  return <button type={type} className={classes} {...props} />
}

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
type FormErrors = Record<string, { message: string; shake: "a" | "b" }>
type FormState = { errors: FormErrors; clear: (id: string) => void }
const FormContext = createContext<FormState>({ errors: {}, clear: () => {} })

// Plain-language reasons: the browser's own validation messages follow the system language, not Arabic.
function invalidReason(control: FormControl): string {
  const validity = control.validity
  if (validity.valueMissing) return control instanceof HTMLSelectElement ? "اختر قيمة من القائمة." : "هذا الحقل مطلوب."
  if (validity.typeMismatch) return control.type === "email" ? "أدخل بريداً إلكترونياً صحيحاً." : "أدخل قيمة صحيحة."
  if (validity.patternMismatch) return "أدخل القيمة بالصيغة المطلوبة."
  if (validity.tooLong) return "القيمة أطول من الحد المسموح."
  if (validity.tooShort) return "القيمة أقصر من الحد المسموح."
  if (validity.rangeUnderflow || validity.rangeOverflow || validity.stepMismatch) return "أدخل رقماً ضمن الحدود المسموحة."
  return "راجع هذه القيمة."
}

type FormProps = Omit<ComponentPropsWithoutRef<"form">, "onSubmit"> & { onSubmit: (event: FormEvent<HTMLFormElement>) => void }

// A form that checks its own constraints when it is submitted. Each invalid field gets a red border, one short message
// under it and a single shake; nothing the user typed is cleared, and the message goes away as soon as the field changes.
// The fields read the result from context, so a form only has to use this element instead of <form noValidate>.
export function PanelForm({ onSubmit, children, ...props }: FormProps) {
  const [errors, setErrors] = useState<FormErrors>({})
  const [attempt, setAttempt] = useState(0)
  const clear = useCallback((id: string) => setErrors(current => {
    if (!(id in current)) return current
    const next = { ...current }
    delete next[id]
    return next
  }), [])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    // Two identical keyframes, alternating, so a second failed submit shakes again.
    const shake = attempt % 2 === 0 ? "a" : "b"
    let index = 0
    for (const element of Array.from(event.currentTarget.elements)) {
      index += 1
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) continue
      if (element.disabled || !element.willValidate || element.checkValidity()) continue
      next[element.id || element.name || "control-" + index] = { message: invalidReason(element), shake }
    }
    setAttempt(current => current + 1)
    setErrors(next)
    if (Object.keys(next).length === 0) onSubmit(event)
  }
  // noValidate stops the browser's own validation (and its system-language bubble); the checks below replace it.
  return <FormContext.Provider value={{ errors, clear }}><form {...props} noValidate onSubmit={submit}>{children}</form></FormContext.Provider>
}

function RequiredMark() {
  return <><b className="rp-req" aria-hidden="true">*</b><i className="rp-req-text">مطلوب</i></>
}

type FieldProps = ComponentPropsWithoutRef<"input"> & { label: string; hint?: string }

export function PanelField({ label, hint, id, className = "", onChange, ...props }: FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const { errors, clear } = useContext(FormContext)
  const error = errors[fieldId]
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}{props.required && <RequiredMark />}</span>
      <input id={fieldId} className="rp-input" aria-invalid={error ? true : undefined} data-shake={error?.shake} onChange={event => { onChange?.(event); if (error) clear(fieldId) }} {...props} />
      {error && <small className="rp-field-error" role="alert">{error.message}</small>}
      {hint && <small>{hint}</small>}
    </label>
  )
}

type SelectProps = ComponentPropsWithoutRef<"select"> & { label: string; hint?: string }

export function PanelSelect({ label, hint, id, className = "", children, onChange, ...props }: SelectProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const { errors, clear } = useContext(FormContext)
  const error = errors[fieldId]
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}{props.required && <RequiredMark />}</span>
      <select id={fieldId} className="rp-select" aria-invalid={error ? true : undefined} data-shake={error?.shake} onChange={event => { onChange?.(event); if (error) clear(fieldId) }} {...props}>{children}</select>
      {error && <small className="rp-field-error" role="alert">{error.message}</small>}
      {hint && <small>{hint}</small>}
    </label>
  )
}

type TextareaProps = ComponentPropsWithoutRef<"textarea"> & { label: string; hint?: string }

export function PanelTextarea({ label, hint, id, className = "", onChange, ...props }: TextareaProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const { errors, clear } = useContext(FormContext)
  const error = errors[fieldId]
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}{props.required && <RequiredMark />}</span>
      <textarea id={fieldId} className="rp-textarea" aria-invalid={error ? true : undefined} data-shake={error?.shake} onChange={event => { onChange?.(event); if (error) clear(fieldId) }} {...props} />
      {error && <small className="rp-field-error" role="alert">{error.message}</small>}
      {hint && <small>{hint}</small>}
    </label>
  )
}

type Tone = "info" | "gold" | "danger" | "success"
const noteIcons: Record<Tone, typeof Info> = { info: Info, gold: Sparkles, danger: AlertCircle, success: CheckCircle2 }

export function PanelNote({ tone = "info", title, children, action }: { tone?: Tone; title?: string; children: ReactNode; action?: ReactNode }) {
  const Icon = noteIcons[tone]
  return (
    <div className="rp-note" data-tone={tone} role={tone === "danger" ? "alert" : undefined}>
      <Icon size={18} aria-hidden="true" />
      <div className="rp-note-text">{title && <b>{title}</b>}<span>{children}</span></div>
      {action && <div className="rp-note-actions">{action}</div>}
    </div>
  )
}

export function PanelEmpty({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rp-empty">
      <span className="rp-empty-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

// An on/off switch with a clear state for everyone: a real button with role="switch", a visible track, and the
// label beside it (clicking the label presses the switch). It is used where a setting turns something on for visitors.
export function PanelSwitch({ checked, onChange, label, hint, disabled, id }: { checked: boolean; onChange: (next: boolean) => void; label: string; hint?: string; disabled?: boolean; id?: string }) {
  const generated = useId()
  const switchId = id ?? generated
  const hintId = hint ? switchId + "-hint" : undefined
  return (
    <div className="rp-switch">
      <button type="button" id={switchId} role="switch" aria-checked={checked} aria-describedby={hintId} className="rp-switch-btn" disabled={disabled} onClick={() => onChange(!checked)}>
        <span className="rp-switch-track" aria-hidden="true"><span className="rp-switch-thumb" /></span>
      </button>
      <div className="rp-switch-text">
        <label htmlFor={switchId}>{label}</label>
        {hint && <small id={hintId}>{hint}</small>}
      </div>
    </div>
  )
}

export function PanelBadge({ tone, children }: { tone?: "success" | "info" | "warn" | "danger" | "gold" | "neutral"; children: ReactNode }) {
  return <span className="rp-badge" data-tone={tone === "neutral" ? undefined : tone}>{children}</span>
}

// Modal side sheet. The native dialog owns focus management, Escape and the backdrop.
export function PanelDrawer({ open, title, subtitle, onClose, footer, children }: { open: boolean; title: string; subtitle?: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeHandler = useRef(onClose)
  useEffect(() => { closeHandler.current = onClose })
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) {
      element.showModal()
      // Start in the field the sheet marks for it; otherwise on the sheet itself, not on its close button.
      const preferred = element.querySelector<HTMLElement>("[data-autofocus]")
      preferred?.focus()
      if (document.activeElement !== preferred) element.focus()
    } else if (!open && element.open) element.close()
  }, [open])
  // A native listener on this dialog only: React events travel through the React tree, so a sheet opened from inside
  // another drawer would otherwise close the drawer above it when the sheet closes.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const handler = (event: Event) => { if (event.target === element) closeHandler.current() }
    element.addEventListener("close", handler)
    return () => element.removeEventListener("close", handler)
  }, [])
  return (
    <dialog ref={dialog} className="rp-drawer" aria-label={title} tabIndex={-1}>
      <header className="rp-drawer-head">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <PanelButton variant="ghost" size="sm" icon aria-label="إغلاق" onClick={() => dialog.current?.close()}><X size={18} /></PanelButton>
      </header>
      <div className="rp-drawer-body">{children}</div>
      {footer && <div className="rp-drawer-foot">{footer}</div>}
    </dialog>
  )
}
