"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"

type RefreshTarget = { run: () => void; busy: boolean }
type Register = (target: RefreshTarget) => () => void
const PageRefreshContext = createContext<Register | null>(null)

export function usePageRefreshController() {
  const [target, setTarget] = useState<RefreshTarget | null>(null)
  const register = useCallback<Register>((next) => {
    setTarget(next)
    return () => setTarget(current => current === next ? null : current)
  }, [])
  return { register, available: !!target, refreshing: target?.busy ?? false, refresh: () => { if (target && !target.busy) target.run() } }
}

export function PageRefreshProvider({ register, children }: { register: Register; children: ReactNode }) {
  return <PageRefreshContext.Provider value={register}>{children}</PageRefreshContext.Provider>
}

/** Register the current page's read-only reload action. Keep filters and local drafts intact. */
export function usePageRefresh(run: () => void, busy = false, enabled = true) {
  const register = useContext(PageRefreshContext)
  const latest = useRef(run)
  useEffect(() => { latest.current = run }, [run])
  useEffect(() => {
    if (!register || !enabled) return
    return register({ run: () => latest.current(), busy })
  }, [register, busy, enabled])
}
