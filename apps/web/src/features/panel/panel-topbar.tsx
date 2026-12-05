"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Moon, Search, Sun } from "lucide-react"
import { adminHome, adminSections } from "@/features/admin/sections"
import { accessFor, useTeam, viewerName } from "@/features/team/store"
import { NotificationsMenu } from "@/features/notifications/components/notifications-menu"
import { usePanel } from "./panel-provider"
import { PanelPalette } from "./panel-palette"

export function PanelTopbar() {
  const pathname = usePathname()
  const { dark, toggleDark, mobileOpen, setMobileOpen, pilot } = usePanel()
  const team = useTeam()
  const [paletteOpen, setPaletteOpen] = useState(false)

  const section = adminSections.find(item => pathname === item.href || pathname.startsWith(item.href + "/"))
  const title = section?.label ?? adminHome.label
  const viewing = viewerName(team)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen(open => !open) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <header className="rp-topbar">
      <div className="rp-topbar-start">
        <button type="button" className="rp-icon-btn rp-menu-btn" aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"} aria-controls="panel-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>
          <Menu size={19} />
        </button>
        <div className="rp-crumbs"><small>لوحة التحكم</small><strong>{title}</strong></div>
      </div>
      <button type="button" className="rp-search" aria-label="الانتقال السريع والبحث في السجلات" onClick={() => setPaletteOpen(true)}>
        <Search size={17} aria-hidden="true" />
        <span>ابحث عن قسم أو طلب أو عميل…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div className="rp-topbar-end">
        <button type="button" className="rp-icon-btn" aria-label={dark ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن"} aria-pressed={dark} onClick={toggleDark}>
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <NotificationsMenu />
        <Link href={accessFor(team, "settings") !== "none" ? "/admin/settings" : "/admin"} className="rp-user" aria-label={viewing ? "تعاين كـ " + viewing : "حساب المالك"}>
          <span className="rp-avatar" aria-hidden="true">{(viewing ?? "المالك").charAt(0)}</span>
          <span className="rp-user-text"><span>{viewing ?? "المالك"}</span><small>{pilot ? "تجربة محلية" : "معاينة التصميم"}</small></span>
        </Link>
      </div>
      <PanelPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  )
}
