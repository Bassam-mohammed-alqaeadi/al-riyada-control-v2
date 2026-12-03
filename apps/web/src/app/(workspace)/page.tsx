import { redirect } from "next/navigation"
import { DiagnosticsView } from "@/features/diagnostics/components/diagnostics-view"
import { getDiagnostics } from "@/features/diagnostics/api"

export const dynamic = "force-dynamic"

// In development, and when PANEL_DESIGN_PREVIEW is set at runtime, the root opens the control panel.
// Otherwise the root is the readiness diagnostics page, as the local smoke checks expect; /readiness serves it in every environment.
export default async function Home() {
  if (process.env.NODE_ENV === "development" || process.env.PANEL_DESIGN_PREVIEW === "true") redirect("/admin")
  return <DiagnosticsView {...await getDiagnostics()} />
}
