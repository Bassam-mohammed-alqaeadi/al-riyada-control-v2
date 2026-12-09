"use client"

// How many requests reached each stage of the work. It is plain markup with no chart library, so it is cheap to
// render anywhere in the panel.
import type { Stage } from "../model"

export function FunnelChart({ stages }: { stages: readonly Stage[] }) {
  return (
    <ol className="rp-funnel">
      {stages.map(stage => (
        <li key={stage.key}>
          <div className="rp-funnel-head"><strong>{stage.label}</strong><span className="rp-num">{stage.value} · {stage.rate}%</span></div>
          <div className="rp-kpi-bar" aria-hidden="true"><i style={{ width: Math.max(stage.rate, stage.value > 0 ? 2 : 0) + "%" }} /></div>
        </li>
      ))}
    </ol>
  )
}
