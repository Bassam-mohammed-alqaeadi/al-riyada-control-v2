// What the bell shows. The notifications are worked out from the data the panel already holds, so there is nothing
// to send and nothing to fetch; this file only decides what deserves attention and remembers what was read.
//
// Only type imports, so the Node test suite can load this file on its own.

import type { BusinessState } from "@/features/business/model"

export const NOTIFICATIONS_KEY = "riyada-panel-notifications-v1"
export const NOTIFICATIONS_VERSION = 1
export const MAX_NOTIFICATIONS = 100
export const MAX_CURRENT = 12

export type NotificationKind = "request" | "quote" | "expiry" | "catalog"
export type NotificationTone = "gold" | "info" | "warn" | "danger" | "neutral"
export type NotificationItem = { id: string; kind: NotificationKind; tone: NotificationTone; title: string; text: string; href: string; at: string; read: boolean; dismissed: boolean }
/** A notification as the data shows it now, before it is recorded with a time and a read state. */
export type CurrentNotification = Omit<NotificationItem, "at" | "read" | "dismissed">
export type NotificationState = { version: typeof NOTIFICATIONS_VERSION; items: NotificationItem[] }

export type NotificationInput = {
  business: BusinessState
  /** How many catalog items are not published. */
  unpublished: number
  can: (section: "sales" | "catalog") => boolean
  now: Date
}

const DAY = 86_400_000
const KINDS: NotificationKind[] = ["request", "quote", "expiry", "catalog"]
const TONES: NotificationTone[] = ["gold", "info", "warn", "danger", "neutral"]
const cut = (value: string, max: number) => value.length <= max ? value : value.slice(0, max - 1).trimEnd() + "…"
const dayText = (day: string) => { const [year, month, date] = day.split("-").map(Number); return new Intl.DateTimeFormat("ar-YE-u-ca-gregory-nu-latn", { day: "numeric", month: "long", numberingSystem: "latn" }).format(new Date(year, month - 1, date)) }

/**
 * The notifications the data calls for right now, most urgent first:
 * new requests, then quotes about to expire, then quotes never sent, then unpublished items.
 * A member only sees what belongs to a section he may open.
 */
export function buildNotifications({ business, unpublished, can, now }: NotificationInput): CurrentNotification[] {
  const list: CurrentNotification[] = []
  if (can("sales")) {
    const waiting = now.getTime() - DAY
    const requests = business.requests.filter(request => request.status === "new").sort((first, second) => second.created_at.localeCompare(first.created_at)).slice(0, 5)
    for (const request of requests) {
      const late = Date.parse(request.created_at) <= waiting
      list.push({
        id: "request-" + request.id,
        kind: "request",
        tone: late ? "warn" : "gold",
        title: late ? "طلب جديد لم يُراجع — " + request.reference : "طلب جديد " + request.reference,
        text: cut(request.customer_name + " — " + request.lines.map(line => line.name).join("، "), 160),
        href: "/admin/sales?tab=requests&open=" + encodeURIComponent(request.reference),
      })
    }
    const soon = dayKey(now, 3)
    const today = dayKey(now, 0)
    const expiring = business.quotes.filter(quote => quote.status === "sent" && !!quote.valid_until && quote.valid_until <= soon).sort((first, second) => first.valid_until.localeCompare(second.valid_until)).slice(0, 3)
    for (const quote of expiring) {
      const ended = quote.valid_until < today
      list.push({
        id: "expiry-" + quote.id,
        kind: "expiry",
        tone: ended ? "danger" : "warn",
        title: ended ? "انتهت صلاحية عرض سعر" : "عرض سعر ينتهي قريباً",
        text: cut(quote.reference + " — " + quote.customer_name + " — " + dayText(quote.valid_until), 160),
        href: "/admin/sales?tab=quotes&open=" + encodeURIComponent(quote.reference),
      })
    }
    const drafts = business.quotes.filter(quote => quote.status === "draft").sort((first, second) => second.created_at.localeCompare(first.created_at)).slice(0, 3)
    for (const quote of drafts) {
      list.push({
        id: "quote-" + quote.id,
        kind: "quote",
        tone: "info",
        title: "عرض سعر لم يُرسل",
        text: cut(quote.reference + " — " + quote.customer_name, 160),
        href: "/admin/sales?tab=quotes&open=" + encodeURIComponent(quote.reference),
      })
    }
  }
  if (can("catalog") && unpublished > 0) {
    list.push({ id: "catalog-unpublished", kind: "catalog", tone: "neutral", title: "عناصر غير منشورة", text: unpublished + " عنصر لا يظهر في الموقع", href: "/admin/catalog" })
  }
  return list.slice(0, MAX_CURRENT)
}

function dayKey(now: Date, offset: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")
}

export function defaultNotifications(): NotificationState {
  return { version: NOTIFICATIONS_VERSION, items: [] }
}

/**
 * Records the current notifications in the history. A notification seen before keeps its time and its read state;
 * one that is still unread takes the newer wording, and one that was hidden comes back unread when what it says
 * changes. The same state object comes back when nothing changed, so the panel does not re-render for nothing.
 */
export function mergeNotifications(state: NotificationState, current: readonly CurrentNotification[], now: Date): NotificationState {
  const known = new Map(state.items.map(item => [item.id, item]))
  let changed = false
  const recorded = current.map(entry => {
    const existing = known.get(entry.id)
    if (!existing) { changed = true; return { ...entry, at: now.toISOString(), read: false, dismissed: false } }
    const reworded = existing.title !== entry.title || existing.text !== entry.text || existing.href !== entry.href || existing.tone !== entry.tone
    if (reworded && (existing.dismissed || !existing.read)) {
      changed = true
      return { ...existing, title: entry.title, text: entry.text, href: entry.href, tone: entry.tone, read: false, dismissed: false }
    }
    return existing
  })
  const currentIds = new Set(current.map(entry => entry.id))
  const past = state.items.filter(item => !currentIds.has(item.id))
  const items = [...recorded, ...past].sort((first, second) => second.at.localeCompare(first.at)).slice(0, MAX_NOTIFICATIONS)
  // Nothing new, nothing reworded and the same items in the same order: the same object comes back.
  if (!changed && items.length === state.items.length && items.every((item, index) => item === state.items[index])) return state
  return { version: NOTIFICATIONS_VERSION, items }
}

/**
 * How many of the notifications that need attention now the member has not read and has not hidden. The number is
 * the one the bell shows, so it always equals the unread rows of the current list; what is only in the history
 * (a request that was deleted, a quote that was answered) no longer counts.
 */
export function unreadCount(state: NotificationState, current: readonly CurrentNotification[]): number {
  const known = new Map(state.items.map(item => [item.id, item]))
  return current.filter(entry => { const item = known.get(entry.id); return item ? !item.read && !item.dismissed : true }).length
}

export function markRead(state: NotificationState, id: string): NotificationState {
  if (!state.items.some(item => item.id === id && !item.read)) return state
  return { ...state, items: state.items.map(item => item.id === id ? { ...item, read: true } : item) }
}

export function markAllRead(state: NotificationState): NotificationState {
  if (!state.items.some(item => !item.read && !item.dismissed)) return state
  return { ...state, items: state.items.map(item => item.read || item.dismissed ? item : { ...item, read: true }) }
}

/** Hides one notification: it leaves the bell's list and stays in the history until what it says changes. */
export function dismiss(state: NotificationState, id: string): NotificationState {
  if (!state.items.some(item => item.id === id && !item.dismissed)) return state
  return { ...state, items: state.items.map(item => item.id === id ? { ...item, dismissed: true } : item) }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === "string" && value.length > 0 && value.length <= max ? value : null

/** A stored history, with anything that does not fit the record shape dropped. */
export function normalizeNotifications(value: unknown): NotificationState {
  if (!isRecord(value) || value.version !== NOTIFICATIONS_VERSION || !Array.isArray(value.items)) return defaultNotifications()
  const seen = new Set<string>()
  const items: NotificationItem[] = []
  for (const entry of value.items) {
    if (!isRecord(entry) || items.length >= MAX_NOTIFICATIONS) continue
    const id = text(entry.id, 120)
    const title = text(entry.title, 160)
    const body = text(entry.text, 200)
    const href = text(entry.href, 300)
    const at = typeof entry.at === "string" && !Number.isNaN(Date.parse(entry.at)) ? new Date(entry.at).toISOString() : null
    if (!id || !title || !body || !href || !at || seen.has(id) || !KINDS.includes(entry.kind as NotificationKind) || !TONES.includes(entry.tone as NotificationTone) || !href.startsWith("/admin")) continue
    seen.add(id)
    items.push({ id, kind: entry.kind as NotificationKind, tone: entry.tone as NotificationTone, title, text: body, href, at, read: entry.read === true, dismissed: entry.dismissed === true })
  }
  return { version: NOTIFICATIONS_VERSION, items }
}

export function decodeNotifications(raw: string | null): NotificationState | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isRecord(parsed) && parsed.version === NOTIFICATIONS_VERSION ? normalizeNotifications(parsed) : null
  } catch { return null }
}

/** Arabic wording for how long ago something happened: "الآن", "منذ دقيقتين", "منذ 3 أيام". */
export function relativeTime(at: string, now: Date): string {
  const seconds = Math.floor((now.getTime() - Date.parse(at)) / 1000)
  if (!Number.isFinite(seconds) || seconds < 60) return "الآن"
  const plural = (count: number, one: string, two: string, few: string, many: string) => count === 1 ? one : count === 2 ? two : count >= 3 && count <= 10 ? few.replace("#", String(count)) : many.replace("#", String(count))
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return "منذ " + plural(minutes, "دقيقة", "دقيقتين", "# دقائق", "# دقيقة")
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return "منذ " + plural(hours, "ساعة", "ساعتين", "# ساعات", "# ساعة")
  const days = Math.floor(hours / 24)
  if (days < 7) return "منذ " + plural(days, "يوم", "يومين", "# أيام", "# يوماً")
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return "منذ " + plural(weeks, "أسبوع", "أسبوعين", "# أسابيع", "# أسبوعاً")
  const months = Math.floor(days / 30)
  return "منذ " + plural(months, "شهر", "شهرين", "# أشهر", "# شهراً")
}
