"use client"

import { useEffect, useId, useRef, type FormEventHandler, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { OperationFeedback, type OperationResult } from "./operation-feedback"

type ModalProps = {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  busy?: boolean
  size?: "sm" | "md" | "lg"
}

function ModalShell({ open, title, description, onClose, children, busy = false, size = "md", glass = false }: ModalProps & { glass?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])

  return <dialog ref={dialog} className={`shared-modal shared-modal--${size}${glass ? " shared-modal--glass" : ""}`} dir="rtl"
    aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    {open && <>
      <header className={glass ? "sr-only" : "shared-modal-header"}>
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        {!glass && <button type="button" className="shared-modal-close" aria-label="إغلاق النافذة" disabled={busy} onClick={onClose}><X size={21} /></button>}
      </header>
      {children}
    </>}
  </dialog>
}

type FormModalProps = ModalProps & {
  onSubmit: FormEventHandler<HTMLFormElement>
  confirmLabel?: string
  busyLabel?: string
  confirmVariant?: "default" | "destructive" | "success"
  result?: OperationResult | null
  onResultDismiss?: () => void
  confirmation?: boolean
  submitDisabled?: boolean
}

export function FormModal({ children, onSubmit, confirmLabel = "حفظ", busyLabel = "جارٍ التنفيذ", confirmVariant = "default", busy = false, result, onResultDismiss, confirmation = false, submitDisabled = false, ...props }: FormModalProps) {
  const dismiss = onResultDismiss ?? props.onClose
  const feedback = busy || !!result
  const formRef = useRef<HTMLFormElement>(null)
  const wasBusy = useRef(false)
  useEffect(() => {
    if (wasBusy.current && !busy && !result) {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
      invalid?.focus({ preventScroll: true })
      invalid?.scrollIntoView({ block: "nearest" })
    }
    wasBusy.current = busy
  }, [busy, result])
  return <ModalShell {...props} glass={feedback || confirmation} busy={busy} onClose={result ? dismiss : props.onClose}>
    {feedback ? <OperationFeedback busy={busy} result={result} busyLabel={busyLabel} onDismiss={dismiss} /> : <form ref={formRef} className={`shared-modal-form${confirmation ? " shared-confirm-form" : ""}`} onSubmit={onSubmit} aria-busy={busy}
      onInvalidCapture={event => {
        if (event.target === event.currentTarget.querySelector(":invalid") && event.target instanceof HTMLElement) {
          event.target.focus({ preventScroll: true })
          event.target.scrollIntoView({ block: "nearest" })
        }
      }}>
      {confirmation ? <div className="shared-confirm-body">
        <div className="operation-symbol shared-confirm-symbol" aria-hidden="true">
          <svg viewBox="0 0 88 88" fill="none">
            <circle className="operation-ring-track" cx="44" cy="44" r="36" strokeWidth="3" />
            <circle className="operation-ring-result" cx="44" cy="44" r="36" strokeWidth="2.8" pathLength="100" />
            <path className="operation-mark" d="M33 32 C33 24 41 21 48 24 C58 27 59 37 51 43 C45 47 44 49 44 54" strokeWidth="4.5" strokeLinecap="round" pathLength="100" />
            <circle className="shared-confirm-dot" cx="44" cy="64" r="2.8" />
          </svg>
        </div>
        <h3>{props.title}</h3>
        <div className="shared-confirm-message">{children}</div>
      </div> : <div className="shared-modal-body shared-modal-fields">{children}</div>}
      <footer className="shared-modal-footer">
        <Button type="button" variant="secondary" disabled={busy} onClick={props.onClose}>إلغاء</Button>
        <Button type="submit" variant={confirmVariant} disabled={busy || submitDisabled}>{confirmLabel}</Button>
      </footer>
    </form>}
  </ModalShell>
}

export function ConfirmModal(props: Omit<FormModalProps, "confirmation">) {
  return <FormModal {...props} confirmation />
}

export function ViewModal({ children, ...props }: ModalProps) {
  return <ModalShell {...props}>
    <div className="shared-modal-body">{children}</div>
    <footer className="shared-modal-footer"><Button type="button" variant="secondary" onClick={props.onClose}>إغلاق</Button></footer>
  </ModalShell>
}

export function DetailGrid({ items }: { items: { label: string; value: ReactNode; wide?: boolean }[] }) {
  return <dl className="shared-detail-grid">{items.map((item, index) => <div key={index} className={`shared-detail-item${item.wide ? " shared-detail-wide" : ""}`}>
    <dt>{item.label}</dt><dd>{item.value ?? "—"}</dd>
  </div>)}</dl>
}
