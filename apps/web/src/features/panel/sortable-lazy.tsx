"use client"

// The drag-and-drop list, fetched on demand: its chunk is requested the first time the owner starts arranging cards
// or columns and never before. Until it arrives the same items are shown without dragging, so nothing jumps.
import { Suspense, lazy, type ReactNode } from "react"
import type { SortableEntry, SortableListProps } from "./sortable"

export type { DragHandle, ItemState, SortableEntry, SortableListProps } from "./sortable"

const Lazy = lazy(() => import("./sortable").then(module => ({ default: module.SortableList })))

export function SortableList<T extends SortableEntry>({ fallback, ...props }: SortableListProps<T> & { fallback: ReactNode }) {
  // The lazy component keeps the generic signature of the real one, which the cast restores for the type checker.
  const Component = Lazy as unknown as (props: SortableListProps<T>) => ReactNode
  return <Suspense fallback={fallback}><Component {...props} /></Suspense>
}
