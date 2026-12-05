"use client"

// Team data for the design preview, kept in this browser. The viewer switch lets the owner see the panel exactly as a
// staff member would; it is a preview aid, not a security control.
import { useSyncExternalStore } from "react"
import type { SectionId } from "@/features/settings/model"
import { TEAM_KEY, accessFor, decodeTeam, defaultTeam, normalizeTeam, type AccessLevel, type TeamState } from "./model"

export { accessFor, viewerName } from "./model"

const event = "riyada-panel-team-change"
const SERVER_SNAPSHOT: TeamState = defaultTeam()
let cachedRaw: string | null | undefined
let cached: TeamState = SERVER_SNAPSHOT
let volatile: TeamState | null = null

function snapshot(): TeamState {
  if (volatile) return volatile
  try {
    const raw = window.localStorage.getItem(TEAM_KEY)
    if (raw !== cachedRaw) {
      cachedRaw = raw
      cached = decodeTeam(raw) ?? SERVER_SNAPSHOT
    }
    return cached
  } catch { return cached }
}

function subscribe(notify: () => void) {
  const sync = (change: StorageEvent) => { if (change.key === null || change.key === TEAM_KEY) { volatile = null; cachedRaw = undefined; notify() } }
  window.addEventListener("storage", sync)
  window.addEventListener(event, notify)
  return () => { window.removeEventListener("storage", sync); window.removeEventListener(event, notify) }
}

/** The current team state outside React (event handlers and actions). */
export function teamSnapshot(): TeamState {
  return snapshot()
}

export function useTeam(): TeamState {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_SNAPSHOT)
}

export function mutateTeam(update: (current: TeamState) => TeamState): boolean {
  const next = normalizeTeam(update(snapshot()))
  let saved = true
  try {
    window.localStorage.setItem(TEAM_KEY, JSON.stringify(next))
    volatile = null
    cachedRaw = undefined
  } catch {
    volatile = next
    saved = false
  }
  window.dispatchEvent(new Event(event))
  return saved
}

export function useAccess(section: SectionId): AccessLevel {
  return accessFor(useTeam(), section)
}
