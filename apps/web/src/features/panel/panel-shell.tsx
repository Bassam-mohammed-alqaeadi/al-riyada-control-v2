"use client"

import { usePathname } from "next/navigation"
import { PanelSidebar } from "./panel-sidebar"
import { PanelTopbar } from "./panel-topbar"
import { usePanel } from "./panel-provider"

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = usePanel()
  const pathname = usePathname()
  return (
    <div className={`rp-shell${collapsed ? " rp-collapsed" : ""}`}>
      <PanelSidebar />
      <div className="rp-main">
        <PanelTopbar />
        <main className="rp-content" id="main-content">
          <div key={pathname} className="rp-page">{children}</div>
        </main>
      </div>
    </div>
  )
}
