"use client"

// Whether the visitor asked for less motion: the device setting, or the panel's own reduced-motion setting
// (the owner chooses it for the whole preview in the panel). It is false on the server and until the browser
// answers, so the first paint never depends on it; components use it to skip a movement, not to hide content.
import { useSyncExternalStore } from "react"
import { usePreferences } from "@/lib/preferences/store"

const QUERY = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function useReducedMotion(): boolean {
  const device = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
  const { motion } = usePreferences()
  return device || motion === "reduced"
}
