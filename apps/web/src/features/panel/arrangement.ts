// How a stored arrangement (order and hidden identifiers) applies to the cards or columns a screen knows about.
// Pure functions with no React, so the Node test suite can load them.
import type { Arrangement } from "@/lib/preferences/definition"

export type Arranged<T> = { id: string; item: T; hidden: boolean; locked: boolean }
export const emptyArrangement: Readonly<Arrangement> = Object.freeze({ order: [], hidden: [] })

/**
 * The known items in the stored order, each marked hidden or locked. An identifier the stored order does not mention
 * (a card or column added after the arrangement was saved) keeps its place at the end, so nothing is ever lost.
 */
export function arrange<T>(items: readonly T[], idOf: (item: T) => string, stored: Arrangement | undefined, locked: (item: T) => boolean = () => false): Arranged<T>[] {
  const order = stored?.order ?? []
  const hidden = new Set(stored?.hidden ?? [])
  const rank = (id: string) => { const index = order.indexOf(id); return index === -1 ? order.length : index }
  return items
    .map((item, index) => ({ item, id: idOf(item), index }))
    .sort((first, second) => rank(first.id) - rank(second.id) || first.index - second.index)
    .map(({ item, id }) => ({ id, item, locked: locked(item), hidden: !locked(item) && hidden.has(id) }))
}

/** The arrangement that shows every known identifier in the order the screen defines. */
export function defaultArrangement(ids: readonly string[]): Arrangement {
  return { order: [...ids], hidden: [] }
}

/** True when the stored arrangement is the default one (nothing was reordered or hidden). */
export function isDefaultArrangement(stored: Arrangement | undefined, ids: readonly string[]): boolean {
  if (!stored) return true
  const known = new Set(ids)
  if (stored.hidden.some(id => known.has(id))) return false
  const arranged = arrange(ids.map(id => ({ id })), entry => entry.id, stored).map(entry => entry.id)
  return arranged.every((id, index) => id === ids[index])
}

/** A copy of the arrangement with the identifier moved to a new position among the known identifiers. */
export function withMoved(stored: Arrangement, ids: readonly string[], id: string, toIndex: number): Arrangement {
  const current = arrange(ids.map(value => ({ id: value })), value => value.id, stored).map(entry => entry.id)
  const from = current.indexOf(id)
  if (from === -1) return stored
  const target = Math.min(current.length - 1, Math.max(0, toIndex))
  if (from === target) return stored
  const next = [...current]
  const [moved] = next.splice(from, 1)
  next.splice(target, 0, moved)
  return { order: next, hidden: stored.hidden }
}

/** A copy of the arrangement with the identifier shown or hidden. A locked identifier is always shown. */
export function withHidden(stored: Arrangement, id: string, hidden: boolean): Arrangement {
  const rest = stored.hidden.filter(entry => entry !== id)
  return { order: stored.order, hidden: hidden ? [...rest, id] : rest }
}
