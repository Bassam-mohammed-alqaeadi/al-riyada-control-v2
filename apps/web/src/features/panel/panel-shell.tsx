"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { getIdentity } from "@/features/identity/api"
import { AlertTriangle, Eye, Sparkles } from "lucide-react"
import { PanelButton } from "./ui"
import { PanelSidebar } from "./panel-sidebar"
import { PanelTopbar } from "./panel-topbar"
import { usePanel } from "./panel-provider"
import { mutateTeam, useTeam, viewerName } from "@/features/team/store"
import { usePreviewPersistence, usePreviewSaveState } from "@/features/preview/persist"
import { hasDemoItems, useDemoAutoload } from "@/features/catalog/demo"
import { usePreviewState } from "@/features/catalog/use-preview"

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed, pilot } = usePanel()
  const router = useRouter()
  // In the hosted deployment the panel is for signed-in staff only: a guest
  // never sees the preview panel. Design preview (pilot=false) stays open
  // for local review only and is never enabled on the hosted build.
  const [session, setSession] = useState<"checking" | "in" | "out">(pilot ? "checking" : "in")
  useEffect(() => {
    if (!pilot) return
    let live = true
    getIdentity("auth/me")
      .then(() => { if (live) setSession("in") })
      .catch(() => { if (live) { setSession("out"); router.replace("/identity") } })
    return () => { live = false }
  }, [pilot, router])
  const pathname = usePathname()
  const team = useTeam()
  const viewing = viewerName(team)
  usePreviewPersistence()
  useDemoAutoload()
  const catalog = usePreviewState()
  const saveState = usePreviewSaveState()
  if (session !== "in") {
    return <main className="rp-content" id="main-content"><p role="status">جارٍ التحقق من الجلسة…</p></main>
  }
  return (
    <div className={`rp-shell${collapsed ? " rp-collapsed" : ""}`}>
      <PanelSidebar />
      <div className="rp-main">
        <PanelTopbar />
        {hasDemoItems(catalog) && (
          <div className="rp-banner rp-banner--quiet">
            <Sparkles size={18} aria-hidden="true" />
            <span>بيانات تجريبية للمعاينة، وتُمسح من زر «مسح بيانات المعاينة».</span>
          </div>
        )}
        {viewing && (
          <div className="rp-banner" role="status">
            <Eye size={18} aria-hidden="true" />
            <span>تعاين اللوحة الآن كما يراها <b>{viewing}</b>.</span>
            <PanelButton size="sm" variant="soft" onClick={() => mutateTeam(current => ({ ...current, viewer: null }))}>العودة إلى عرض المالك</PanelButton>
          </div>
        )}
        {saveState === "failed" && (
          <div className="rp-banner" role="alert" data-tone="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>تعذر حفظ البيانات في هذا المتصفح (التخزين محجوب أو ممتلئ). ما تدخله الآن سيُفقد عند إعادة التحميل؛ صدّر نسخة احتياطية من «الإعدادات ← البيانات».</span>
          </div>
        )}
        <main className="rp-content" id="main-content">
          <div key={pathname} className="rp-page">{children}</div>
        </main>
      </div>
    </div>
  )
}
