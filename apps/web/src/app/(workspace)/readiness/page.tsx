import { DiagnosticsView } from "@/features/diagnostics/components/diagnostics-view"
import { getDiagnostics } from "@/features/diagnostics/api"
export const dynamic = "force-dynamic"
export default async function Home() { return <DiagnosticsView {...await getDiagnostics()}/> }
