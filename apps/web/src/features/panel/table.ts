// Sorting and paging for the panel's tables. Pure functions with no React, so the Node test suite can load them.
//
// Sorting keeps empty cells at the bottom in both directions, so a column with missing values never pushes blanks to
// the top. Paging clamps the page into range instead of refusing it, so a filter that shrinks the list can never
// leave the table on a page that no longer exists.

export type SortDirection = "asc" | "desc"
export type SortState = { key: string; direction: SortDirection }
export type Page<T> = { rows: T[]; page: number; lastPage: number; total: number; from: number; to: number; size: number }

export const PAGE_SIZES = [10, 25, 50] as const
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]|$)/

const isEmpty = (value: unknown) => value === null || value === undefined || value === ""

/** Compares two cells: numbers by value, ISO dates by time, everything else as text with Arabic collation. */
export function compareCells(first: unknown, second: unknown): number {
  if (typeof first === "number" && typeof second === "number") return first - second
  if (typeof first === "boolean" && typeof second === "boolean") return Number(first) - Number(second)
  const firstText = String(first)
  const secondText = String(second)
  if (ISO_DATE.test(firstText) && ISO_DATE.test(secondText)) {
    const firstTime = Date.parse(firstText)
    const secondTime = Date.parse(secondText)
    if (!Number.isNaN(firstTime) && !Number.isNaN(secondTime)) return firstTime - secondTime
  }
  return firstText.localeCompare(secondText, "ar", { numeric: true, sensitivity: "base" })
}

/** A new list in the sorted order; the input is left as it is. Without a sort the order of the input is kept. */
export function sortRows<T>(rows: readonly T[], sort: SortState | null, valueOf: (row: T, key: string) => unknown): T[] {
  if (!sort) return [...rows]
  return [...rows].sort((first, second) => {
    const firstValue = valueOf(first, sort.key)
    const secondValue = valueOf(second, sort.key)
    if (isEmpty(firstValue) !== isEmpty(secondValue)) return isEmpty(firstValue) ? 1 : -1
    const result = compareCells(firstValue, secondValue)
    return sort.direction === "asc" ? result : -result
  })
}

/** One page of rows, with the page number pulled back into range. */
export function pageRows<T>(rows: readonly T[], page: number, size: number): Page<T> {
  const safeSize = Number.isInteger(size) && size >= 1 && size <= 100 ? size : PAGE_SIZES[0]
  const total = rows.length
  const lastPage = Math.max(1, Math.ceil(total / safeSize))
  const current = Number.isInteger(page) ? Math.min(lastPage, Math.max(1, page)) : 1
  const start = (current - 1) * safeSize
  return { rows: rows.slice(start, start + safeSize), page: current, lastPage, total, from: total === 0 ? 0 : start + 1, to: Math.min(total, start + safeSize), size: safeSize }
}

/** The next sort when a column header is pressed: ascending, then descending, then back to the stored order. */
export function toggleSort(current: SortState | null, key: string): SortState | null {
  if (!current || current.key !== key) return { key, direction: "asc" }
  return current.direction === "asc" ? { key, direction: "desc" } : null
}
