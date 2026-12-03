"use client"

import { usePathname } from "next/navigation"
import { Eye } from "lucide-react"
import { PanelButton } from "./ui"
import { PanelSidebar } from "./panel-sidebar"
import { PanelTopbar } from "./panel-topbar"
import { usePanel } from "./panel-provider"
import { mutateTeam, useTeam, viewerName } from "@/features/team/store"

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = usePanel()
  const pathname = usePathname()
  const team = useTeam()
  const viewing = viewerName(team)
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
        <main className="rp-content" id="main-content">
          <div key={pathname} className="rp-page">{children}</div>
        </main>
      </div>
    </div>
  )
}
