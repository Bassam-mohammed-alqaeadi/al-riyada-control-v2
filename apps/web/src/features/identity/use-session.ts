"use client"

import { useCallback, useEffect, useState } from "react"
import { getIdentity, messageFor, profileIsValid, IdentityError, SESSION_EXPIRED_EVENT, type IdentityProfile } from "./api"

export type SessionState = { state: "loading" | "guest" | "error" | "ready"; profile?: IdentityProfile; message?: string }

// Resolves the current pilot session. The request is skipped entirely when the pilot is off.
export function useIdentitySession(enabled: boolean): SessionState & { retry: () => void } {
  const [session, setSession] = useState<SessionState>({ state: enabled ? "loading" : "ready" })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getIdentity<IdentityProfile>("auth/me", undefined, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!profileIsValid(data)) throw new IdentityError(502)
      setSession({ state: "ready", profile: data })
    }).catch(error => {
      if (controller.signal.aborted) return
      setSession({ state: error instanceof IdentityError && error.status === 401 ? "guest" : "error", message: messageFor(error) })
    })
    return () => controller.abort()
  }, [enabled, attempt])
  useEffect(() => {
    if (!enabled) return
    const expire = () => setSession({ state: "guest" })
    window.addEventListener(SESSION_EXPIRED_EVENT, expire)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expire)
  }, [enabled])
  const retry = useCallback(() => { setSession({ state: "loading" }); setAttempt(value => value + 1) }, [])
  return { ...session, retry }
}
