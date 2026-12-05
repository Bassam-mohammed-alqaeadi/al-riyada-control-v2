import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { PanelProvider } from "@/features/panel/panel-provider"
import { PanelShell } from "@/features/panel/panel-shell"
import "@/features/panel/panel.css"

export const metadata: Metadata = { title: "لوحة التحكم | الريادة كنترول", robots: { index: false, follow: false } }

// The scaffold has no IAM yet, so a production build never exposes a nominal admin area.
// PANEL_DESIGN_PREVIEW is the single exception: it renders the panel with preview-only data and no
// backend so the design can be reviewed from a production build. It is not set in any deployment.
export const dynamic = "force-dynamic"
export default function PanelLayout({ children }: { children: ReactNode }) {
  const designPreview = process.env.PANEL_DESIGN_PREVIEW === "true"
  if (process.env.NODE_ENV !== "development" && !designPreview) notFound()
  const pilot = process.env.NODE_ENV === "development" && process.env.IDENTITY_PILOT === "true"
  return <PanelProvider pilot={pilot}><PanelShell>{children}</PanelShell></PanelProvider>
}
