// Figures for the control panel, worked out from the data the panel already holds. No React and no chart library
// here, and only type imports, so the Node test suite can load this file on its own.
//
// Every figure answers one question the owner asks: how many, compared with the period before, and where the work
// is. Nothing here invents a number: a period without records gives zero, and a comparison without a previous
// period gives no percentage.

import type { BusinessState, Quote, SaleRequest } from "@/features/business/model"

/** A range of calendar days, both ends included, written as YYYY-MM-DD in the local time zone. */
export type Range = { from: string; to: string }
export type Preset = "7d" | "30d" | "90d" | "custom"
export type Period = Range & { preset: Preset; days: number; previousFrom: string; previousTo: string }
/** One slice of a breakdown: a key, its label, the figure, and how many records produced it. */
export type Total = { key: string; label: string; value: number; count: number }
/** One day of a series, with the same day of the previous period beside it. */
export type Point = { key: string; label: string; title: string; value: number; previous: number }
export type Change = { value: number; previous: number; percent: number | null }
export type Stage = { key: string; label: string; value: number; rate: number }

export const PRESETS: Preset[] = ["7d", "30d", "90d", "custom"]
export const MAX_RANGE_DAYS = 366
const DAY = 86_400_000

/** The local calendar day of a timestamp, or an empty string when it cannot be read. */
export function dayKey(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ""
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")
}

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/** A calendar day moved by whole days; the month and the year roll over on their own. */
export function addDays(day: string, amount: number): string {
  const [year, month, date] = day.split("-").map(Number)
  return dayKey(new Date(year, month - 1, date + amount))
}

/** How many calendar days a range covers, both ends included. */
export function daysBetween(from: string, to: string): number {
  if (!isDay(from) || !isDay(to) || from > to) return 0
  const [fromYear, fromMonth, fromDate] = from.split("-").map(Number)
  const [toYear, toMonth, toDate] = to.split("-").map(Number)
  return Math.round((Date.UTC(toYear, toMonth - 1, toDate) - Date.UTC(fromYear, fromMonth - 1, fromDate)) / DAY) + 1
}

/**
 * The period a preset stands for, with the period of the same length right before it.
 * A custom range is repaired rather than refused: its ends are put in order, a range longer than a year is cut to
 * a year, and a range that reaches into the future ends today.
 */
export function resolvePeriod(preset: Preset, now: Date, custom?: Partial<Range>): Period {
  const today = dayKey(now)
  let from: string
  let to: string
  if (preset === "custom" && isDay(custom?.from) && isDay(custom?.to)) {
    from = custom.from
    to = custom.to
    if (from > to) [from, to] = [to, from]
    if (to > today) to = today
    if (daysBetween(from, to) > MAX_RANGE_DAYS) from = addDays(to, -(MAX_RANGE_DAYS - 1))
  } else {
    const days = preset === "7d" ? 7 : preset === "90d" ? 90 : 30
    to = today
    from = addDays(today, -(days - 1))
  }
  const days = daysBetween(from, to)
  return { preset, from, to, days, previousTo: addDays(from, -1), previousFrom: addDays(from, -days) }
}

export function withinRange(value: Date | string, range: Range): boolean {
  const key = dayKey(value)
  return key !== "" && key >= range.from && key <= range.to
}

/** Where a timestamp falls: in the period, in the period before it, or in neither. */
export function placement(value: Date | string, period: Period): "current" | "previous" | null {
  if (withinRange(value, period)) return "current"
  if (withinRange(value, { from: period.previousFrom, to: period.previousTo })) return "previous"
  return null
}

/** The change from the previous period in percent, or null when the previous period had nothing to compare with. */
export function change(current: number, previous: number): Change {
  return { value: current, previous, percent: previous > 0 ? Math.round(((current - previous) / previous) * 100) : null }
}

/** A share in percent, rounded to one decimal; zero when there is nothing to divide by. */
export function rate(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0)
}

/** The value of a quote from its lines: quantity times unit price. */
export function quoteValue(quote: Quote): number {
  return sum(quote.lines.map(line => line.qty * Number(line.unit_price)))
}

const shortLabel = new Intl.DateTimeFormat("ar-YE-u-ca-gregory-nu-latn", { day: "numeric", month: "numeric", numberingSystem: "latn" })
const longLabel = new Intl.DateTimeFormat("ar-YE-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", numberingSystem: "latn" })
const dayDate = (day: string) => { const [year, month, date] = day.split("-").map(Number); return new Date(year, month - 1, date) }
export const shortDayLabel = (day: string) => shortLabel.format(dayDate(day))
export const longDayLabel = (day: string) => longLabel.format(dayDate(day))

/**
 * One point for every day of the period, oldest first, with the same day of the previous period beside it.
 * Days without records stay in the series with zero, so the line never skips a day.
 */
export function dailySeries(timestamps: readonly string[], period: Period): Point[] {
  const current = new Map<string, number>()
  const previous = new Map<string, number>()
  for (const value of timestamps) {
    const key = dayKey(value)
    if (!key) continue
    if (key >= period.from && key <= period.to) current.set(key, (current.get(key) ?? 0) + 1)
    else if (key >= period.previousFrom && key <= period.previousTo) previous.set(key, (previous.get(key) ?? 0) + 1)
  }
  const points: Point[] = []
  for (let index = 0; index < period.days; index++) {
    const day = addDays(period.from, index)
    const before = addDays(period.previousFrom, index)
    points.push({ key: day, label: shortDayLabel(day), title: longDayLabel(day), value: current.get(day) ?? 0, previous: previous.get(before) ?? 0 })
  }
  return points
}

/** Counts records per key; with an order, the slices come back in that order, unknown keys last. */
export function countBy<T>(rows: readonly T[], keyOf: (row: T) => string, labelOf: (key: string) => string, order?: readonly string[]): Total[] {
  return sumBy(rows, keyOf, () => 1, labelOf, order)
}

/** Adds a figure per key and keeps how many records produced it. */
export function sumBy<T>(rows: readonly T[], keyOf: (row: T) => string, valueOf: (row: T) => number, labelOf: (key: string) => string, order?: readonly string[]): Total[] {
  const totals = new Map<string, Total>()
  for (const row of rows) {
    const key = keyOf(row)
    const total = totals.get(key) ?? { key, label: labelOf(key), value: 0, count: 0 }
    total.value += Number.isFinite(valueOf(row)) ? valueOf(row) : 0
    total.count += 1
    totals.set(key, total)
  }
  const list = [...totals.values()]
  if (order) list.sort((first, second) => (order.indexOf(first.key) === -1 ? order.length : order.indexOf(first.key)) - (order.indexOf(second.key) === -1 ? order.length : order.indexOf(second.key)))
  return list
}

/** The largest slices first, at most `limit`; equal figures are ordered by label so the result never changes between renders. */
export function topBy<T>(rows: readonly T[], keyOf: (row: T) => string, valueOf: (row: T) => number, labelOf: (key: string) => string, limit = 6): Total[] {
  const list = sumBy(rows, keyOf, valueOf, labelOf)
  list.sort((first, second) => second.value - first.value || first.label.localeCompare(second.label, "ar", { numeric: true }))
  return list.slice(0, Math.max(1, limit))
}

// The order a request moves through. A request that reached a later status also reached every earlier one.
const STAGES: { key: string; reached: readonly string[] }[] = [
  { key: "new", reached: ["new", "reviewing", "quoted", "done"] },
  { key: "reviewing", reached: ["reviewing", "quoted", "done"] },
  { key: "quoted", reached: ["quoted", "done"] },
  { key: "done", reached: ["done"] },
]

/** How many requests of the period reached each stage, and what share of all requests that is. Cancelled requests are left out. */
export function conversion(requests: readonly SaleRequest[], labelOf: (key: string) => string): Stage[] {
  const live = requests.filter(request => request.status !== "cancelled")
  return STAGES.map(stage => {
    const value = live.filter(request => stage.reached.includes(request.status)).length
    return { key: stage.key, label: labelOf(stage.key), value, rate: rate(value, live.length) }
  })
}

export type Summary = {
  requests: Change
  quotes: Change
  quoteValue: Change
  approvedValue: number
  doneRate: number
  newCustomers: Change
}

/** The headline figures of a period, each beside the same figure for the period before it. */
export function summarize(business: BusinessState, period: Period): Summary {
  const split = <T extends { created_at: string }>(rows: readonly T[]) => ({
    current: rows.filter(row => placement(row.created_at, period) === "current"),
    previous: rows.filter(row => placement(row.created_at, period) === "previous"),
  })
  const requests = split(business.requests)
  const quotes = split(business.quotes)
  const customers = split(business.customers)
  const done = requests.current.filter(request => request.status === "done").length
  return {
    requests: change(requests.current.length, requests.previous.length),
    quotes: change(quotes.current.length, quotes.previous.length),
    quoteValue: change(sum(quotes.current.map(quoteValue)), sum(quotes.previous.map(quoteValue))),
    approvedValue: sum(quotes.current.filter(quote => quote.status === "approved").map(quoteValue)),
    doneRate: rate(done, requests.current.filter(request => request.status !== "cancelled").length),
    newCustomers: change(customers.current.length, customers.previous.length),
  }
}

/** The rows of a breakdown as CSV lines: label, figure, records. */
export function totalsToRows(totals: readonly Total[]): (string | number)[][] {
  return totals.map(total => [total.label, total.value, total.count])
}
