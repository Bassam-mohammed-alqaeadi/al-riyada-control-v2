"use client"

import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"

export type OperationResult = { tone: "success" | "error"; message: string; details?: string[] }

export function OperationFeedback({ busy, result, busyLabel = "جارٍ التنفيذ", onDismiss }: {
  busy: boolean
  result?: OperationResult | null
  busyLabel?: string
  onDismiss: () => void
}) {
  const state = busy ? "loading" : result?.tone
  const panel = useRef<HTMLDivElement>(null)
  const dismiss = useRef(onDismiss)
  useEffect(() => { dismiss.current = onDismiss }, [onDismiss])
  useEffect(() => {
    if (!state) return
    if (state === "error") panel.current?.querySelector("button")?.focus({ preventScroll: true })
    else panel.current?.focus({ preventScroll: true })
    if (state === "success") {
      const timeout = window.setTimeout(() => dismiss.current(), 1800)
      return () => window.clearTimeout(timeout)
    }
  }, [state])
  if (!state) return null
  return <div className={`operation-feedback operation-feedback--${state}`} aria-busy={busy} ref={panel} tabIndex={-1}>
    <div className="operation-symbol" key={state} aria-hidden="true">
      <svg viewBox="0 0 88 88" fill="none">
        <circle className="operation-ring-track" cx="44" cy="44" r="36" strokeWidth="4" />
        {state === "loading" ? <circle className="operation-ring-spinner" cx="44" cy="44" r="36" strokeWidth="4" strokeLinecap="round" /> : <>
          <circle className="operation-ring-result" cx="44" cy="44" r="36" strokeWidth="3" pathLength="100" />
          {state === "success" ? <path className="operation-mark" d="M27 44 L39 56 L62 32" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength="100" /> : <path className="operation-mark" d="M32 32 L56 56 M56 32 L32 56" strokeWidth="4.5" strokeLinecap="round" pathLength="100" />}
        </>}
      </svg>
    </div>
    <div className="operation-copy" role={state === "error" ? "alert" : "status"} aria-atomic="true">
      <h3>{state === "loading" ? busyLabel : state === "success" ? "تمت العملية بنجاح" : "تعذر إتمام العملية"}</h3>
      {state === "error" && result && <p>{result.message}</p>}
      {state === "error" && !!result?.details?.length && <ul>{result.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul>}
    </div>
    {state === "error" && <Button type="button" variant="secondary" onClick={onDismiss}>العودة</Button>}
  </div>
}
