"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { IdentityProfile } from "@/features/identity/api"
import { usePathname } from "next/navigation"
import { Menu, Search } from "lucide-react"
import { adminHome, adminSections } from "@/features/admin/sections"
import { accessFor, useTeam, viewerName } from "@/features/team/store"
import { NotificationsMenu } from "@/features/notifications/components/notifications-menu"
import { usePanel } from "./panel-provider"
import { PanelPalette } from "./panel-palette"
import { PanelDisplayMenu } from "./display-menu"

export function PanelTopbar({ liveProfile }: { liveProfile?: IdentityProfile }) {
  const pathname = usePathname()
  const { mobileOpen, setMobileOpen, pilot } = usePanel()
  const team = useTeam()
  const [paletteOpen, setPaletteOpen] = useState(false)

  const section = adminSections.find(item => pathname === item.href || pathname.startsWith(item.href + "/"))
  const title = section?.label ?? adminHome.label
  const viewing = viewerName(team)

  useEffect(() => {
    if (liveProfile) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen(open => !open) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [liveProfile])

  return (
    <header className="rp-topbar">
      <div className="rp-topbar-start">
        <button type="button" className="rp-icon-btn rp-menu-btn" aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"} aria-controls="panel-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>
          <Menu size={19} />
        </button>
        <nav className="rp-crumbs" aria-label="مسار الصفحة">
          <ol>
            <li><Link href="/admin">لوحة التحكم</Link></li>
            <li><span aria-current="page">{title}</span></li>
          </ol>
        </nav>
      </div>
      {!liveProfile && <button type="button" className="rp-search" aria-label="الانتقال السريع والبحث في السجلات" onClick={() => setPaletteOpen(true)}>
        <Search size={17} aria-hidden="true" />
        <span>ابحث عن قسم أو طلب أو عميل…</span>
        <kbd>Ctrl K</kbd>
      </button>}
      <div className="rp-topbar-end">
        <PanelDisplayMenu />
        {!liveProfile && <NotificationsMenu />}
        <Link href={liveProfile ? "/identity" : accessFor(team, "settings") !== "none" ? "/admin/settings" : "/admin"} className="rp-user" aria-label={liveProfile ? "إدارة حساب " + liveProfile.name : viewing ? "تعاين كـ " + viewing : "حساب المالك"}>
          <span className="rp-avatar" aria-hidden="true">{(liveProfile?.name ?? viewing ?? "المالك").charAt(0)}</span>
          <span className="rp-user-text"><span>{liveProfile?.name ?? viewing ?? "المالك"}</span><small>{pilot ? "إدارة الحساب" : "معاينة التصميم"}</small></span>
        </Link>
      </div>
      {!liveProfile && <PanelPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />}
    </header>
  )
}
