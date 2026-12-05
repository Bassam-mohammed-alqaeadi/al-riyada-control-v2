"use client"

// The notification history of the design preview, kept in this browser. It is a convenience for the preview: what
// was read and what was dismissed is a personal preference, not business data, so it is not part of the backup and
// the server will keep its own record later.
import { useSyncExternalStore } from "react"
import { NOTIFICATIONS_KEY, decodeNotifications, defaultNotifications, dismiss, markAllRead, markRead, mergeNotifications, type CurrentNotification, type NotificationState } from "./model"

const event = "riyada-panel-notifications-change"
const SERVER_SNAPSHOT: NotificationState = defaultNotifications()
let cachedRaw: string | null | undefined
let cached: NotificationState = SERVER_SNAPSHOT
let volatile: NotificationState | null = null

function snapshot(): NotificationState {
  if (volatile) return volatile
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY)
    if (raw !== cachedRaw) {
      cachedRaw = raw
      cached = decodeNotifications(raw) ?? SERVER_SNAPSHOT
    }
    return cached
  } catch {
    return cached
  }
}

function subscribe(notify: () => void) {
  const sync = (change: StorageEvent) => { if (change.key === null || change.key === NOTIFICATIONS_KEY) { volatile = null; cachedRaw = undefined; notify() } }
  window.addEventListener("storage", sync)
  window.addEventListener(event, notify)
  return () => { window.removeEventListener("storage", sync); window.removeEventListener(event, notify) }
}

export function useNotifications(): NotificationState {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_SNAPSHOT)
}

function write(next: NotificationState): boolean {
  let saved = true
  try {
    window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next))
    volatile = null
    cachedRaw = undefined
  } catch {
    volatile = next
    saved = false
  }
  window.dispatchEvent(new Event(event))
  return saved
}

/** Records what the data shows now. Returns false when the browser refused to store it. */
export function syncNotifications(current: readonly CurrentNotification[], now: Date = new Date()): boolean {
  if (typeof window === "undefined") return true
  const state = snapshot()
  const next = mergeNotifications(state, current, now)
  return next === state ? true : write(next)
}

export function markNotificationRead(id: string): boolean {
  if (typeof window === "undefined") return false
  const state = snapshot()
  const next = markRead(state, id)
  return next === state ? true : write(next)
}

export function markAllNotificationsRead(): boolean {
  if (typeof window === "undefined") return false
  const state = snapshot()
  const next = markAllRead(state)
  return next === state ? true : write(next)
}

export function dismissNotification(id: string): boolean {
  if (typeof window === "undefined") return false
  const state = snapshot()
  const next = dismiss(state, id)
  return next === state ? true : write(next)
}

export function clearNotifications(): boolean {
  if (typeof window === "undefined") return false
  const state = snapshot()
  return state.items.length === 0 ? true : write(defaultNotifications())
}
