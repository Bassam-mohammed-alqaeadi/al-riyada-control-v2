"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Menu, Moon, Search, Sun } from "lucide-react"
import { adminGroups, adminHome, adminSections } from "@/features/admin/sections"
import { usePanel } from "./panel-provider"
import { PanelPalette } from "./panel-palette"

export function PanelTopbar() {
  const pathname = usePathname()
  const { dark, toggleDark, mobileOpen, setMobileOpen, pilot } = usePanel()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notifications = useRef<HTMLDivElement>(null)

  const section = adminSections.find(item => pathname === "/admin/" + item.slug)
  const group = adminGroups.find(item => item.id === section?.group)
  const title = section?.label ?? adminHome.label
  const context = section ? group?.label ?? "لوحة التحكم" : "لوحة التحكم"

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen(open => !open) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (!notificationsOpen) return
    const onPointer = (event: PointerEvent) => { if (!notifications.current?.contains(event.target as Node)) setNotificationsOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setNotificationsOpen(false) }
    document.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey) }
  }, [notificationsOpen])

  return (
    <header className="rp-topbar">
      <div className="rp-topbar-start">
        <button type="button" className="rp-icon-btn rp-menu-btn" aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"} aria-controls="panel-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>
          <Menu size={19} />
        </button>
        <div className="rp-crumbs"><small>{context}</small><strong>{title}</strong></div>
      </div>
      <button type="button" className="rp-search" aria-label="الانتقال السريع" onClick={() => setPaletteOpen(true)}>
        <Search size={17} aria-hidden="true" />
        <span>انتقل إلى قسم…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div className="rp-topbar-end">
        <button type="button" className="rp-icon-btn" aria-label={dark ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن"} aria-pressed={dark} onClick={toggleDark}>
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div ref={notifications} className="rp-pop-wrap">
          <button type="button" className="rp-icon-btn" aria-label="الإشعارات" aria-expanded={notificationsOpen} aria-controls="panel-notifications" onClick={() => setNotificationsOpen(open => !open)}>
            <Bell size={18} />
          </button>
          {notificationsOpen && (
            <div id="panel-notifications" className="rp-pop rp-card">
              <h3>الإشعارات</h3>
              <p>لا توجد إشعارات جديدة. تُربط خدمة الإشعارات مع وحدة الطلبات.</p>
            </div>
          )}
        </div>
        <Link href="/admin/settings" className="rp-user" aria-label="إعدادات المنصة">
          <span className="rp-avatar" aria-hidden="true">ر</span>
          <span className="rp-user-text"><span>{pilot ? "تجربة محلية" : "معاينة التصميم"}</span><small>إعدادات المنصة</small></span>
        </Link>
      </div>
      <PanelPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  )
}
