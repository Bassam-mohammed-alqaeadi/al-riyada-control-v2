"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import { APP_NAME } from "@/lib/app-identity"
import { workspaceGroups, workspaceHome, workspaceNavigation } from "./workspace-navigation"

export function WorkspaceSidebar({ collapsed, mobileOpen, onClose }: { collapsed: boolean; mobileOpen: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const nav = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const container = nav.current
    const active = container?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!container || !active) return
    const bounds = container.getBoundingClientRect(), item = active.getBoundingClientRect()
    if (item.bottom > bounds.bottom) container.scrollTop += item.bottom - bounds.bottom + 8
    else if (item.top < bounds.top) container.scrollTop -= bounds.top - item.top + 8
  }, [pathname, mobileOpen, collapsed])
  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => { previous?.focus() }
  }, [mobileOpen])
  return <>
    {mobileOpen && <button type="button" className="riyada-sidebar-scrim" aria-label="إغلاق القائمة" onClick={onClose} tabIndex={-1}/>}
    <aside id="workspace-navigation" className={`riyada-sidebar ${collapsed ? "riyada-sidebar--compact" : ""} ${mobileOpen ? "riyada-sidebar--open" : ""}`} aria-label="القائمة الجانبية">
      <div className="riyada-sidebar-brand">
        <Link className="riyada-brand-link" href={workspaceHome} aria-label={APP_NAME} onClick={mobileOpen ? onClose : undefined}>
          <span className="riyada-brand-mark"><Image className="riyada-brand-logo" src="/brand/company-logo.webp" alt="" width={40} height={40} loading="eager" unoptimized/></span>
          <span className="riyada-brand-copy"><strong className="riyada-brand-name">{APP_NAME}</strong><small>للخدمات البيئية</small></span>
        </Link>
        <button ref={closeRef} type="button" className="riyada-sidebar-close" aria-label="إغلاق القائمة" onClick={onClose}><X size={20}/></button>
      </div>
      <nav ref={nav} className="riyada-sidebar-nav" aria-label="القائمة الرئيسية">
        {workspaceGroups.map(group => {
          const items = workspaceNavigation.filter(item => item.group === group.id)
          if (!items.length) return null
          return <div key={group.id} className="riyada-nav-group" aria-label={group.label || undefined}>
            {group.label && <div className="riyada-nav-caption">{group.label}</div>}
            {items.map(({ label, icon: Icon, href }) => {
              const active = href === "/" || href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/")
              return <Link key={href} href={href} className={`riyada-nav-item${active ? " riyada-nav-active" : ""}`} aria-label={label} aria-current={active ? "page" : undefined} title={label} onClick={mobileOpen ? onClose : undefined}><Icon size={18} strokeWidth={1.85} aria-hidden="true"/><span className="riyada-nav-label">{label}</span></Link>
            })}
          </div>
        })}
      </nav>
      <div className="riyada-sidebar-bottom"><span className="riyada-sidebar-environment" aria-hidden="true"/><span className="riyada-nav-label">بيئة التطوير</span><span className="sr-only">مرحلة التأسيس</span></div>
    </aside>
  </>
}
