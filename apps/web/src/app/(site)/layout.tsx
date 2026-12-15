import type { Metadata } from "next"
import type { ReactNode } from "react"
import { WorkspaceLayout } from "@/components/layout/workspace-layout"
import { SiteShell } from "@/features/site/components/site-shell"
import { sitePreviewEnabled } from "@/features/site/preview"
import "@/features/site/site.css"

export const dynamic = "force-dynamic"

// In the design preview every page below is the public website. In a normal production build the root stays the
// readiness diagnostics page inside the workspace shell, as the local smoke checks expect.
export function generateMetadata(): Metadata {
  return sitePreviewEnabled() ? { title: { default: "الريادة كنترول", template: "%s | الريادة كنترول" } } : {}
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  if (!sitePreviewEnabled()) return <WorkspaceLayout>{children}</WorkspaceLayout>
  return <SiteShell year={new Date().getFullYear()}>{children}</SiteShell>
}
