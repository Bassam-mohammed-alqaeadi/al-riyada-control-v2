"use client"

import { usePathname } from "next/navigation"
import { AlertTriangle, Eye } from "lucide-react"
import { PanelButton } from "./ui"
import { PanelSidebar } from "./panel-sidebar"
import { PanelTopbar } from "./panel-topbar"
import { usePanel } from "./panel-provider"
import { mutateTeam, useTeam, viewerName } from "@/features/team/store"
import { usePreviewPersistence, usePreviewSaveState } from "@/features/preview/persist"

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = usePanel()
  const pathname = usePathname()
  const team = useTeam()
  const viewing = viewerName(team)
  usePreviewPersistence()
  const saveState = usePreviewSaveState()
  return (
    <div className={`rp-shell${collapsed ? " rp-collapsed" : ""}`}>
      <PanelSidebar />
      <div className="rp-main">
        <PanelTopbar />
        {viewing && (
          <div className="rp-banner" role="status">
            <Eye size={18} aria-hidden="true" />
            <span>تعاين اللوحة الآن كما يراها <b>{viewing}</b>.</span>
            <PanelButton size="sm" variant="soft" onClick={() => mutateTeam(current => ({ ...current, viewer: null }))}>العودة إلى عرض المالك</PanelButton>
          </div>
        )}
        {saveState === "failed" && (
          <div className="rp-banner" role="alert">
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
