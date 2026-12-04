"use client"

// The activity log of the design preview, kept in this browser. It records what the current viewer does in the
// panel so the owner can review it; it is not tamper-proof and the server will keep the authoritative log later.
import { useSyncExternalStore } from "react"
import { ACTIVITY_KEY, OWNER_ACTOR, decodeActivity, defaultActivity, normalizeActivity, type ActivitySection, type ActivityState } from "./model"
import { teamSnapshot, viewerName } from "@/features/team/store"

const event = "riyada-panel-activity-change"
const SERVER_SNAPSHOT: ActivityState = defaultActivity()
let cachedRaw: string | null | undefined
let cached: ActivityState = SERVER_SNAPSHOT
let volatile: ActivityState | null = null

function snapshot(): ActivityState {
  if (volatile) return volatile
  try {
    const raw = window.localStorage.getItem(ACTIVITY_KEY)
    if (raw !== cachedRaw) {
      cachedRaw = raw
      cached = decodeActivity(raw) ?? SERVER_SNAPSHOT
    }
    return cached
  } catch {
    return cached
  }
}

function subscribe(notify: () => void) {
  const sync = (change: StorageEvent) => { if (change.key === null || change.key === ACTIVITY_KEY) { volatile = null; cachedRaw = undefined; notify() } }
  window.addEventListener("storage", sync)
  window.addEventListener(event, notify)
  return () => { window.removeEventListener("storage", sync); window.removeEventListener(event, notify) }
}

export function useActivity(): ActivityState {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_SNAPSHOT)
}

export function activitySnapshot(): ActivityState {
  return snapshot()
}

function write(next: ActivityState): boolean {
  let saved = true
  try {
    window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next))
    volatile = null
    cachedRaw = undefined
  } catch {
    volatile = next
    saved = false
  }
  window.dispatchEvent(new Event(event))
  return saved
}

/** Records one action for the current viewer (the owner, or the member being previewed). Returns false when the browser refused to store it. */
export function recordActivity(section: ActivitySection, action: string, summary: string): boolean {
  if (typeof window === "undefined") return false
  const actor = viewerName(teamSnapshot()) ?? OWNER_ACTOR
  const entry = { id: crypto.randomUUID(), at: new Date().toISOString(), actor, section, action, summary: summary.slice(0, 300) }
  return write(normalizeActivity({ version: 1, entries: [entry, ...snapshot().entries] }))
}

export function clearActivity(): boolean {
  if (typeof window === "undefined") return false
  return write(defaultActivity())
}

/** Replaces the whole log, used when a backup is restored. */
export function replaceActivity(next: ActivityState): boolean {
  if (typeof window === "undefined") return false
  return write(normalizeActivity(next))
}
