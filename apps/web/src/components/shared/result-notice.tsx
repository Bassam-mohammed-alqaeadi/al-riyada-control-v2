"use client"

import { CheckCircle2, XCircle, Info, X } from "lucide-react"
import type { ReactNode } from "react"

type ResultTone = "success" | "error" | "info"

export function ResultNotice({ tone, message, title, onDismiss, actions }: {
  tone: ResultTone
  message: string
  title?: string
  onDismiss?: () => void
  actions?: ReactNode
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? XCircle : Info
  return <div className={`shared-result shared-result--${tone}`}>
    <span className="shared-result-icon" aria-hidden="true"><Icon size={23} strokeWidth={1.9} /></span>
    <div className="shared-result-copy" role={tone === "error" ? "alert" : "status"} aria-atomic="true">
      {title && <strong>{title}</strong>}
      <span>{message}</span>
    </div>
    {actions && <div className="shared-result-actions">{actions}</div>}
    {onDismiss && <button type="button" className="shared-result-close" aria-label="إغلاق الرسالة" onClick={onDismiss}><X size={17} /></button>}
  </div>
}
