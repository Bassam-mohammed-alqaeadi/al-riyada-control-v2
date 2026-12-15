"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { ChevronsLeft, ChevronsRight, ExternalLink } from "lucide-react"
import { adminHome, adminSections, type AdminSection } from "@/features/admin/sections"
import { useSettings } from "@/features/settings/store"
import { accessFor, useTeam } from "@/features/team/store"
import { usePanel } from "./panel-provider"
import type { IdentityProfile } from "@/features/identity/api"
import { liveAdminAccess } from "@/features/admin/live-access"
import { useIndicator } from "./use-indicator"

// The sidebar lists the sections the owner chose to show, in his order, and hides what the current viewer may not open.
export function PanelSidebar({ liveProfile }: { liveProfile?: IdentityProfile }) {
  const pathname = usePathname()
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen, pilot } = usePanel()
  const settings = useSettings()
  const team = useTeam()
  const close = mobileOpen ? () => setMobileOpen(false) : undefined
  // One marker slides from the previous section to the current one.
  const nav = useIndicator<HTMLElement>('[aria-current="page"]', pathname)
  const HomeIcon = adminHome.icon
  const sections = liveProfile ? adminSections.filter(section => liveAdminAccess(liveProfile, section.id)) : settings.sections
    .filter(section => section.visible && accessFor(team, section.id) !== "none")
    .map(section => adminSections.find(entry => entry.id === section.id))
    .filter((entry): entry is AdminSection => Boolean(entry))
  return (
    <>
      {mobileOpen && <button type="button" className="rp-scrim" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} tabIndex={-1} />}
      <aside id="panel-navigation" className={`rp-sidebar${mobileOpen ? " rp-open" : ""}`} aria-label="القائمة الجانبية">
        <Link className="rp-brand" href="/admin" onClick={close} aria-label={liveProfile ? "الريادة كنترول" : settings.company.name}>
          <span className="rp-brand-mark"><Image src="/brand/company-logo.webp" alt="" width={40} height={40} loading="eager" unoptimized /></span>
          <span className="rp-brand-copy"><strong>{liveProfile ? "الريادة كنترول" : settings.company.name}</strong><small>{liveProfile ? "لوحة الإدارة" : settings.company.tagline}</small></span>
        </Link>
        <nav ref={nav} className="rp-nav" aria-label="أقسام لوحة التحكم">
          <div className="rp-nav-group">
            <Link href={adminHome.href} className="rp-nav-item" aria-current={pathname === adminHome.href ? "page" : undefined} data-label={adminHome.label} onClick={close}>
              <HomeIcon size={19} strokeWidth={1.9} aria-hidden="true" />
              <span className="rp-nav-label">{adminHome.label}</span>
            </Link>
            {sections.map(section => {
              const Icon = section.icon
              const active = pathname === section.href || pathname.startsWith(section.href + "/")
              return (
                <Link key={section.id} href={section.href} className="rp-nav-item" aria-current={active ? "page" : undefined} data-label={section.label} onClick={close}>
                  <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                  <span className="rp-nav-label">{section.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
        <div className="rp-sidebar-foot">
          <Link href="/" className="rp-side-link" onClick={close} title="معاينة الموقع الإلكتروني">
            <ExternalLink size={17} aria-hidden="true" />
            <span>معاينة الموقع</span>
          </Link>
          <div className="rp-mode-card" data-mode={pilot ? "pilot" : "preview"}>
            <strong><i aria-hidden="true" />{pilot ? "متصل بالخادم" : "معاينة التصميم"}</strong>
            <span>{pilot ? "العمليات المعروضة مرتبطة بالخادم." : "البيانات محفوظة في هذا المتصفح فقط ولا تُرسل إلى الخادم."}</span>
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
