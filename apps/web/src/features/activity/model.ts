// The activity log in the owner's language: who did what, in which section, and when. In the design preview it is
// local browser data; the authoritative log will be kept by the server once it is connected.
// This module has no runtime imports so it can be loaded by the Node test suite.

export const ACTIVITY_VERSION = 1
export const ACTIVITY_KEY = "riyada-panel-activity-v1"
export const MAX_ACTIVITY = 500

export type ActivitySection = "sales" | "customers" | "catalog" | "website" | "team" | "settings" | "site" | "data"
export type ActivityEntry = { id: string; at: string; actor: string; section: ActivitySection; action: string; summary: string }
export type ActivityState = { version: typeof ACTIVITY_VERSION; entries: ActivityEntry[] }

export const ACTIVITY_SECTIONS: ActivitySection[] = ["sales", "customers", "catalog", "website", "team", "settings", "site", "data"]
export const activitySectionLabels: Record<ActivitySection, string> = {
  sales: "المبيعات",
  customers: "العملاء",
  catalog: "الكتالوج",
  website: "الموقع الإلكتروني",
  team: "الفريق",
  settings: "الإعدادات",
  site: "طلبات الموقع",
  data: "البيانات والنسخ الاحتياطي",
}
export const OWNER_ACTOR = "مالك اللوحة"

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : ""

export function defaultActivity(): ActivityState {
  return { version: ACTIVITY_VERSION, entries: [] }
}

/** Keeps only well-formed entries, newest first, and never more than MAX_ACTIVITY. */
export function normalizeActivity(value: unknown): ActivityState {
  if (!isRecord(value) || value.version !== ACTIVITY_VERSION || !Array.isArray(value.entries)) return defaultActivity()
  const entries: ActivityEntry[] = []
  const seen = new Set<string>()
  for (const entry of value.entries) {
    if (!isRecord(entry)) continue
    const id = text(entry.id, 80)
    if (!id || seen.has(id)) continue
    if (typeof entry.at !== "string" || Number.isNaN(Date.parse(entry.at))) continue
    if (!ACTIVITY_SECTIONS.includes(entry.section as ActivitySection)) continue
    const actor = text(entry.actor, 120).trim()
    const action = text(entry.action, 80).trim()
    if (!actor || !action) continue
    seen.add(id)
    entries.push({ id, at: new Date(entry.at).toISOString(), actor, section: entry.section as ActivitySection, action, summary: text(entry.summary, 300) })
    if (entries.length === MAX_ACTIVITY) break
  }
  return { version: ACTIVITY_VERSION, entries }
}

export function decodeActivity(raw: string | null): ActivityState | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== ACTIVITY_VERSION) return null
    return normalizeActivity(parsed)
  } catch {
    return null
  }
}

/** Entries that match a free-text query (actor, action, summary or section label) and the chosen filters. */
export function filterActivity(entries: ActivityEntry[], query: string, section: ActivitySection | "", actor: string): ActivityEntry[] {
  const needle = query.trim().toLowerCase()
  return entries.filter(entry => {
    if (section && entry.section !== section) return false
    if (actor && entry.actor !== actor) return false
    if (!needle) return true
    return [entry.actor, entry.action, entry.summary, activitySectionLabels[entry.section]].some(value => value.toLowerCase().includes(needle))
  })
}

const localDayKey = (value: string): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")
}

/**
 * Entries whose local calendar day falls inside the range, both ends included. A null range keeps every entry;
 * an end that is not a calendar day is ignored, so a half-filled custom range never hides the whole log.
 */
export function filterActivityRange(entries: ActivityEntry[], range: { from: string; to: string } | null): ActivityEntry[] {
  if (!range) return [...entries]
  const from = /^\d{4}-\d{2}-\d{2}$/.test(range.from) ? range.from : ""
  const to = /^\d{4}-\d{2}-\d{2}$/.test(range.to) ? range.to : ""
  if (!from && !to) return [...entries]
  return entries.filter(entry => {
    const day = localDayKey(entry.at)
    if (!day) return false
    if (from && day < from) return false
    if (to && day > to) return false
    return true
  })
}

/** Groups entries by calendar day, newest day first, keeping the order inside each day. */
export function groupByDay(entries: ActivityEntry[], now: Date = new Date()): { key: string; label: string; entries: ActivityEntry[] }[] {
  const dayKey = (date: Date) => date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")
  const today = dayKey(now)
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const groups: { key: string; label: string; entries: ActivityEntry[] }[] = []
  for (const entry of entries) {
    const date = new Date(entry.at)
    const key = dayKey(date)
    let group = groups.find(item => item.key === key)
    if (!group) {
      group = { key, label: key === today ? "اليوم" : key === yesterday ? "أمس" : new Intl.DateTimeFormat("ar-YE-u-ca-gregory-nu-latn", { dateStyle: "full" }).format(date), entries: [] }
      groups.push(group)
    }
    group.entries.push(entry)
  }
  return groups
}
