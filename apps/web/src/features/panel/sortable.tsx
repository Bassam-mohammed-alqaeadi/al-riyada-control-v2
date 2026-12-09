"use client"

// Drag-and-drop ordering for the home cards and the table columns, on top of the drag kit the media manager already
// uses (approved in M13). It is fetched only when the owner starts arranging, so ordinary visits never load it.
import { useState, type CSSProperties, type ReactElement, type ReactNode } from "react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

export type DragHandle = {
  /** Spread on the button that starts the drag; the keyboard works too (space, then the arrow keys). */
  ref: (node: HTMLElement | null) => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}
export type SortableEntry = { id: string }
export type ItemState = { handle: DragHandle; dragging: boolean; /** Spread on the element of the item itself: it carries the ref and the movement while it is dragged. */ node: { ref: (node: HTMLElement | null) => void; style: CSSProperties } }
export type SortableListProps<T extends SortableEntry> = {
  items: readonly T[]
  onReorder: (ids: string[]) => void
  /** Returns the element of the item itself, with `node` spread on it. */
  renderItem: (item: T, state: ItemState) => ReactElement
  className?: string
  grid?: boolean
  /** Marks the container while the owner is arranging, so the styles can show the tools. */
  editing?: boolean
}

function SortableNode<T extends SortableEntry>({ item, renderItem }: { item: T; renderItem: SortableListProps<T>["renderItem"] }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  return renderItem(item, {
    handle: { ref: setActivatorNodeRef, ...attributes, ...listeners },
    dragging: isDragging,
    node: { ref: setNodeRef, style: { transform: CSS.Transform.toString(transform), transition } },
  })
}

/** A list or a grid whose items can be dragged into a new order. */
export function SortableList<T extends SortableEntry>({ items, onReorder, renderItem, className = "", grid = false, editing = false }: SortableListProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const ids = items.map(item => item.id)
  function dragged(event: DragEndEvent) {
    setActiveId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id)), to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(ids, from, to))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={event => setActiveId(String(event.active.id))} onDragCancel={() => setActiveId(null)} onDragEnd={dragged}>
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        <div className={className} data-dragging={activeId ?? undefined} data-editing={editing || undefined}>
          {items.map(item => <SortableNode key={item.id} item={item} renderItem={renderItem} />)}
        </div>
      </SortableContext>
    </DndContext>
  )
}

export type Fallback = ReactNode
