import { DiagnosticsView } from "@/features/diagnostics/components/diagnostics-view"
import { getDiagnostics } from "@/features/diagnostics/api"
import { SiteHome } from "@/features/site/components/home-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"

// Development and the design preview open the public website at the root. A normal production build keeps the
// readiness diagnostics page here; /readiness serves it in every environment.
export default async function Home() {
  if (sitePreviewEnabled()) return <SiteHome />
  return <DiagnosticsView {...await getDiagnostics()} />
}
