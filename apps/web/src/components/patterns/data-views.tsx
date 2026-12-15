import type { ReactNode } from "react"
import { SurfaceCard } from "@/components/shared/surface-card"
export function CardGrid({ children }: { children: ReactNode }) { return <div className="arc-card-grid">{children}</div> }
export function BoardView({ columns }: { columns: readonly { id: string; title: string; children: ReactNode }[] }) {
  return <div className="arc-board">{columns.map(column=><SurfaceCard key={column.id} className="arc-pane"><h3>{column.title}</h3>{column.children}</SurfaceCard>)}</div>
}
export function TimelineView({ items }: { items: readonly { id: string; title: string; detail: ReactNode; time?: string }[] }) {
  return <ol className="arc-timeline">{items.map(item=><li key={item.id}><strong>{item.title}</strong>{item.time && <small>{item.time}</small>}<div>{item.detail}</div></li>)}</ol>
}
