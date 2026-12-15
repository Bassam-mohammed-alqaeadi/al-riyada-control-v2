"use client"

// Panel settings kept in this browser for the design preview. They are never authority for permissions and are not
// sent to any server; the backend connection that will own them comes after the owner approves the structure.
import { useSyncExternalStore } from "react"
import { SETTINGS_KEY, decodeSettings, defaultSettings, normalizeSettings, type PanelSettings } from "./model"

const event = "riyada-panel-settings-change"
const SERVER_SNAPSHOT: PanelSettings = defaultSettings()
let cachedRaw: string | null | undefined
let cached: PanelSettings = SERVER_SNAPSHOT
let volatile: PanelSettings | null = null

function snapshot(): PanelSettings {
  if (volatile) return volatile
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (raw !== cachedRaw) {
      cachedRaw = raw
      cached = decodeSettings(raw) ?? SERVER_SNAPSHOT
    }
    return cached
  } catch { return cached }
}

function subscribe(notify: () => void) {
  const sync = (change: StorageEvent) => { if (change.key === null || change.key === SETTINGS_KEY) { volatile = null; cachedRaw = undefined; notify() } }
  window.addEventListener("storage", sync)
  window.addEventListener(event, notify)
  return () => { window.removeEventListener("storage", sync); window.removeEventListener(event, notify) }
}

const subscribePublished = () => () => {}
const publishedSnapshot = () => SERVER_SNAPSHOT
export function useSettings(published = false): PanelSettings {
  return useSyncExternalStore(published ? subscribePublished : subscribe, published ? publishedSnapshot : snapshot, publishedSnapshot)
}

/** Current settings outside React (event handlers and actions). */
export function getSettings(): PanelSettings {
  return snapshot()
}

/** Applies a change to the current settings. Returns false when the browser refused to store it (the change still applies for this tab). */
export function mutateSettings(update: (current: PanelSettings) => PanelSettings): boolean {
  const next = normalizeSettings(update(snapshot()))
  let saved = true
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
    volatile = null
    cachedRaw = undefined
  } catch {
    volatile = next
    saved = false
  }
  window.dispatchEvent(new Event(event))
  return saved
}

export function resetSettings(): boolean {
  return mutateSettings(() => defaultSettings())
}
