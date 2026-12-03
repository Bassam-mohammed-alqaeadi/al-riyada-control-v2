"use client"

// Small presentational primitives for the control panel. They are plain elements styled by panel.css; no component library is added.
import { useEffect, useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from "lucide-react"

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: "primary" | "ghost" | "soft" | "danger"; size?: "md" | "sm"; block?: boolean; icon?: boolean }

export function PanelButton({ variant = "primary", size = "md", block, icon, className = "", type = "button", ...props }: ButtonProps) {
  const classes = ["rp-btn", `rp-btn-${variant}`, size === "sm" ? "rp-btn-sm" : "", icon ? "rp-btn-icon" : "", block ? "rp-btn-block" : "", className].filter(Boolean).join(" ")
  return <button type={type} className={classes} {...props} />
}

type FieldProps = ComponentPropsWithoutRef<"input"> & { label: string; hint?: string }

export function PanelField({ label, hint, id, className = "", ...props }: FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}</span>
      <input id={fieldId} className="rp-input" {...props} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

type SelectProps = ComponentPropsWithoutRef<"select"> & { label: string; hint?: string }

export function PanelSelect({ label, hint, id, className = "", children, ...props }: SelectProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}</span>
      <select id={fieldId} className="rp-select" {...props}>{children}</select>
      {hint && <small>{hint}</small>}
    </label>
  )
}

type TextareaProps = ComponentPropsWithoutRef<"textarea"> & { label: string; hint?: string }

export function PanelTextarea({ label, hint, id, className = "", ...props }: TextareaProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <label className={`rp-field${className ? " " + className : ""}`} htmlFor={fieldId}>
      <span>{label}</span>
      <textarea id={fieldId} className="rp-textarea" {...props} />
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

export function PanelBadge({ tone, children }: { tone?: "success" | "info" | "warn" | "danger" | "gold" | "neutral"; children: ReactNode }) {
  return <span className="rp-badge" data-tone={tone === "neutral" ? undefined : tone}>{children}</span>
}

// Modal side sheet. The native dialog owns focus management, Escape and the backdrop.
export function PanelDrawer({ open, title, subtitle, onClose, footer, children }: { open: boolean; title: string; subtitle?: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])
  return (
    <dialog ref={dialog} className="rp-drawer" aria-label={title} onClose={onClose}>
      <header className="rp-drawer-head">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <PanelButton variant="ghost" size="sm" icon aria-label="إغلاق" onClick={() => dialog.current?.close()}><X size={18} /></PanelButton>
      </header>
      <div className="rp-drawer-body">{children}</div>
      {footer && <div className="rp-drawer-foot">{footer}</div>}
    </dialog>
  )
}
