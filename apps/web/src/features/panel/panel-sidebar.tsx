"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { ChevronsLeft, ChevronsRight } from "lucide-react"
import { APP_NAME } from "@/lib/app-identity"
import { adminGroups, adminHome, adminHref, adminSections } from "@/features/admin/sections"
import { usePanel } from "./panel-provider"

export function PanelSidebar() {
  const pathname = usePathname()
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen, pilot } = usePanel()
  const close = mobileOpen ? () => setMobileOpen(false) : undefined
  const HomeIcon = adminHome.icon
  return (
    <>
      {mobileOpen && <button type="button" className="rp-scrim" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} tabIndex={-1} />}
      <aside id="panel-navigation" className={`rp-sidebar${mobileOpen ? " rp-open" : ""}`} aria-label="القائمة الجانبية">
        <Link className="rp-brand" href="/admin" onClick={close} aria-label={APP_NAME}>
          <span className="rp-brand-mark"><Image src="/brand/company-logo.webp" alt="" width={40} height={40} loading="eager" unoptimized /></span>
          <span className="rp-brand-copy"><strong>{APP_NAME}</strong><small>للخدمات البيئية</small></span>
        </Link>
        <nav className="rp-nav" aria-label="أقسام لوحة التحكم">
          <div className="rp-nav-group">
            <Link href={adminHome.href} className="rp-nav-item" aria-current={pathname === adminHome.href ? "page" : undefined} title={adminHome.label} onClick={close}>
              <HomeIcon size={19} strokeWidth={1.9} aria-hidden="true" />
              <span className="rp-nav-label">{adminHome.label}</span>
            </Link>
          </div>
          {adminGroups.map(group => {
            const items = adminSections.filter(section => section.group === group.id)
            return (
              <div key={group.id} className="rp-nav-group" aria-label={group.label}>
                <div className="rp-nav-caption">{group.label}</div>
                {items.map(section => {
                  const Icon = section.icon
                  const href = adminHref(section)
                  const active = pathname === href || pathname.startsWith(href + "/")
                  return (
                    <Link key={section.slug} href={href} className="rp-nav-item" aria-current={active ? "page" : undefined} title={section.label} onClick={close}>
                      <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                      <span className="rp-nav-label">{section.label}</span>
                      {section.state === "ready" ? <span className="rp-nav-live" aria-hidden="true" /> : <span className="rp-nav-soon">قريباً</span>}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>
        <div className="rp-side-foot">
          <div className="rp-mode-card" data-mode={pilot ? "pilot" : "preview"}>
            <strong><i aria-hidden="true" />{pilot ? "تجربة محلية" : "معاينة التصميم"}</strong>
            <span>{pilot ? "البيانات من قاعدة التجربة المعزولة." : "البيانات مؤقتة داخل المتصفح ولا تُرسل إلى الخادم."}</span>
          </div>
          <button type="button" className="rp-collapse" onClick={toggleCollapsed} aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}>
            {collapsed ? <ChevronsLeft size={17} /> : <ChevronsRight size={17} />}
            <span>طي القائمة</span>
          </button>
        </div>
      </aside>
    </>
  )
}
