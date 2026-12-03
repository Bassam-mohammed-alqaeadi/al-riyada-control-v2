"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Menu, Moon, Search, Sun } from "lucide-react"
import { adminHome, adminSections } from "@/features/admin/sections"
import { useBusiness } from "@/features/business/use-business"
import { usePreviewState } from "@/features/catalog/use-preview"
import { CATALOG_KINDS } from "@/features/settings/model"
import { accessFor, useTeam, viewerName } from "@/features/team/store"
import { usePanel } from "./panel-provider"
import { PanelPalette } from "./panel-palette"

type Alert = { id: string; text: string; href: string }

export function PanelTopbar() {
  const pathname = usePathname()
  const { dark, toggleDark, mobileOpen, setMobileOpen, pilot } = usePanel()
  const team = useTeam()
  const business = useBusiness()
  const catalog = usePreviewState()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notifications = useRef<HTMLDivElement>(null)

  const section = adminSections.find(item => pathname === item.href || pathname.startsWith(item.href + "/"))
  const title = section?.label ?? adminHome.label
  const viewing = viewerName(team)
  const can = (id: Parameters<typeof accessFor>[1]) => accessFor(team, id) !== "none"
  const alerts = useMemo(() => {
    const list: Alert[] = []
    if (can("sales")) {
      for (const request of business.requests.filter(entry => entry.status === "new").slice(0, 3)) list.push({ id: "request-" + request.id, text: "طلب جديد " + request.reference + " من " + request.customer_name, href: "/admin/sales?tab=requests" })
      for (const quote of business.quotes.filter(entry => entry.status === "draft").slice(0, 2)) list.push({ id: "quote-" + quote.id, text: "عرض السعر " + quote.reference + " لم يُرسل للعميل", href: "/admin/sales?tab=quotes" })
    }
    if (can("catalog")) {
      const unpublished = CATALOG_KINDS.flatMap(kind => catalog[kind].items).filter(item => item.status !== "published").length
      if (unpublished > 0) list.push({ id: "catalog", text: unpublished + " عنصر غير منشور في الكتالوج", href: "/admin/catalog" })
    }
    return list.slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business, catalog, team])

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
        <div className="rp-crumbs"><small>لوحة التحكم</small><strong>{title}</strong></div>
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
          <button type="button" className="rp-icon-btn rp-bell" aria-label={alerts.length ? "الإشعارات: " + alerts.length : "الإشعارات"} aria-expanded={notificationsOpen} aria-controls="panel-notifications" onClick={() => setNotificationsOpen(open => !open)}>
            <Bell size={18} />
            {alerts.length > 0 && <span className="rp-bell-count rp-num" aria-hidden="true">{alerts.length}</span>}
          </button>
          {notificationsOpen && (
            <div id="panel-notifications" className="rp-pop rp-card">
              <h3>التنبيهات</h3>
              {alerts.length === 0
                ? <p>لا توجد تنبيهات جديدة.</p>
                : (
                  <ul className="rp-pop-list">
                    {alerts.map(alert => <li key={alert.id}><Link href={alert.href} onClick={() => setNotificationsOpen(false)}>{alert.text}</Link></li>)}
                  </ul>
                )}
            </div>
          )}
        </div>
        <Link href={can("settings") ? "/admin/settings" : "/admin"} className="rp-user" aria-label={viewing ? "تعاين كـ " + viewing : "حساب المالك"}>
          <span className="rp-avatar" aria-hidden="true">{(viewing ?? "المالك").charAt(0)}</span>
          <span className="rp-user-text"><span>{viewing ?? "المالك"}</span><small>{pilot ? "تجربة محلية" : "معاينة التصميم"}</small></span>
        </Link>
      </div>
      <PanelPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  )
}
