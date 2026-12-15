"use client"

// Shared state for the control panel shell: sidebar, theme, mode and transient notices.
// Theme and sidebar preferences are local preview preferences, never authority for business settings or permissions.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react"
import { updatePreferences, useEffectiveDark, usePreferences } from "@/lib/preferences/store"

export type ToastTone = "success" | "danger" | "info"
type Toast = { id: number; tone: ToastTone; message: string }
type PanelContextValue = {
  collapsed: boolean
  toggleCollapsed: () => void
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  dark: boolean
  toggleDark: () => void
  pilot: boolean
  toast: (tone: ToastTone, message: string) => void
}

const PanelContext = createContext<PanelContextValue | null>(null)

export function usePanel() {
  const value = useContext(PanelContext)
  if (!value) throw new Error("usePanel must be used inside PanelProvider")
  return value
}

const toastIcons: Record<ToastTone, typeof Info> = { success: CheckCircle2, danger: AlertCircle, info: Info }

export function PanelProvider({ pilot, children }: { pilot: boolean; children: ReactNode }) {
  const preferences = usePreferences()
  const dark = useEffectiveDark(preferences.theme)
  const collapsed = preferences.sidebarCollapsed
  const [mobileOpen, setMobileOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextToastId = useRef(0)

  const toast = useCallback((tone: ToastTone, message: string) => {
    const id = ++nextToastId.current
    setToasts(current => [...current.slice(-3), { id, tone, message }])
    window.setTimeout(() => setToasts(current => current.filter(entry => entry.id !== id)), 6500)
  }, [])
  const dismiss = useCallback((id: number) => setToasts(current => current.filter(entry => entry.id !== id)), [])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false) }
    const query = window.matchMedia("(min-width: 1025px)")
    const onChange = () => { if (query.matches) setMobileOpen(false) }
    window.addEventListener("keydown", onKey)
    query.addEventListener("change", onChange)
    return () => { window.removeEventListener("keydown", onKey); query.removeEventListener("change", onChange) }
  }, [mobileOpen])

  const value = useMemo<PanelContextValue>(() => ({
    collapsed,
    toggleCollapsed: () => updatePreferences({ sidebarCollapsed: !collapsed }),
    mobileOpen,
    setMobileOpen,
    dark,
    toggleDark: () => updatePreferences({ theme: dark ? "light" : "dark" }),
    pilot,
    toast,
  }), [collapsed, mobileOpen, dark, pilot, toast])

  return (
    <PanelContext.Provider value={value}>
      <div className={`rp${dark ? " rp-dark" : ""}`} data-motion={preferences.motion} data-density={preferences.density}>
        {children}
        <div className="rp-toasts" role="status" aria-live="polite">
          {toasts.map(entry => {
            const Icon = toastIcons[entry.tone]
            return (
              <div key={entry.id} className="rp-toast" data-tone={entry.tone}>
                <Icon size={18} aria-hidden="true" />
                <span>{entry.message}</span>
                <button type="button" aria-label="إغلاق التنبيه" onClick={() => dismiss(entry.id)}><X size={15} /></button>
              </div>
            )
          })}
        </div>
      </div>
    </PanelContext.Provider>
  )
}
