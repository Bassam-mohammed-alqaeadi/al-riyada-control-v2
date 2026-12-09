import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { PanelProvider } from "@/features/panel/panel-provider"
import { PanelShell } from "@/features/panel/panel-shell"
import "@/features/panel/panel.css"

export const metadata: Metadata = { title: "لوحة التحكم | الريادة كنترول", robots: { index: false, follow: false } }

// A production build exposes the panel only when it is explicitly switched on: IDENTITY_PILOT=true
// runs it against the real identity API (the hosted deployment), and PANEL_DESIGN_PREVIEW=true renders
// it with preview-only data and no backend so the design can be reviewed. With neither flag the panel
// stays hidden (404), exactly as before.
export const dynamic = "force-dynamic"
export default function PanelLayout({ children }: { children: ReactNode }) {
  const pilot = process.env.IDENTITY_PILOT === "true"
  const designPreview = process.env.PANEL_DESIGN_PREVIEW === "true"
  if (process.env.NODE_ENV !== "development" && !designPreview && !pilot) notFound()
  return <PanelProvider pilot={pilot}><PanelShell>{children}</PanelShell></PanelProvider>
}
