"use client"

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { usePreferences, updatePreferences, useEffectiveDark } from "@/lib/preferences/store"
import { WorkspaceHeader } from "./workspace-header"
import { WorkspaceSidebar } from "./workspace-sidebar"
import { PageRefreshProvider, usePageRefreshController } from "./page-refresh"

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname(); const router = useRouter()
  const preferences = usePreferences()
  const collapsed = preferences.sidebarCollapsed
  const [mobileOpen, setMobileOpen] = useState(false)
  const dark = useEffectiveDark(preferences.theme)
  const compact = preferences.density === "compact"
  const [refreshing, startRefresh] = useTransition()
  const pageRefresh = usePageRefreshController()
  const contentScroll = useRef<HTMLDivElement>(null)
  useEffect(() => { if (contentScroll.current) contentScroll.current.scrollTop = 0 }, [pathname])
  useEffect(() => {
    if (!mobileOpen) return
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false) }
    window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close)
  }, [mobileOpen])
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 700px)")
    const change = () => { if (!mq.matches) setMobileOpen(false) }
    mq.addEventListener("change", change)
    return () => mq.removeEventListener("change", change)
  }, [])
  function toggleDensity() { updatePreferences({density:compact?"comfortable":"compact"}) }
  function toggleMenu() {
    if (window.matchMedia("(max-width: 700px)").matches) setMobileOpen(open => !open)
    else updatePreferences({sidebarCollapsed:!collapsed})
  }
  return <div className={`app-shell ${dark ? "dark-theme dark" : ""}`} dir="rtl" data-motion={preferences.motion} data-density={compact ? "compact" : "comfortable"}>
    <PageRefreshProvider register={pageRefresh.register}>
      <WorkspaceSidebar collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}/>
      <div className={`app-main riyada-workspace-main ${collapsed ? "main-expanded" : ""}`} inert={mobileOpen}>
        <WorkspaceHeader onRefresh={() => pageRefresh.available ? pageRefresh.refresh() : startRefresh(() => router.refresh())} refreshAvailable refreshing={refreshing || pageRefresh.refreshing} onMenu={toggleMenu} menuOpen={mobileOpen} collapsed={collapsed} dark={dark} compact={compact} onDensity={toggleDensity}/>
        <div ref={contentScroll} className="riyada-content-scroll" role="region" aria-label="محتوى الصفحة" tabIndex={0}>
          <main className="workspace" id="main-content"><div key={pathname} className="arc-motion-page">{children}</div></main>
        </div>
      </div>
    </PageRefreshProvider>
  </div>
}
