import type { ReactNode } from "react"
import { SurfaceCard } from "./surface-card"
import { ArrowUpLeft } from "lucide-react"
import { latinNumericText } from "@/lib/format"

export function MetricCard({ label, value, unit, change, icon, color, note, showTrend = true }: { label: string; value: string; unit: string; change: string; icon: ReactNode; color: string; note: string; showTrend?: boolean }) {
  return <SurfaceCard className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${color}`}>{icon}</span></div><div className="metric-value"><strong className="tabular-nums"><bdi dir="ltr">{latinNumericText(value)}</bdi></strong><span>{latinNumericText(unit)}</span></div><div className="metric-foot"><span className={showTrend ? "trend-positive" : "metric-caption"}>{showTrend && <ArrowUpLeft size={14} />}<bdi>{latinNumericText(change)}</bdi></span><span title={latinNumericText(note)}>{latinNumericText(note)}</span></div></SurfaceCard>
}
