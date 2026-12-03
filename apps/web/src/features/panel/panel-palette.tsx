"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Moon, Search, Sun } from "lucide-react"
import { adminHome, adminHref, adminSections } from "@/features/admin/sections"
import { usePanel } from "./panel-provider"

// Quick navigation only: it lists the same sections as the sidebar and never exposes an action the section does not have.
export function PanelPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const { dark, toggleDark } = usePanel()
  const [query, setQuery] = useState("")

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])

  const items = useMemo(() => [
    { id: "home", label: adminHome.label, hint: "لوحة التحكم", href: adminHome.href, icon: adminHome.icon },
    ...adminSections.map(section => ({ id: section.slug, label: section.label, hint: section.state === "ready" ? "متاح" : "قيد التطوير", href: adminHref(section), icon: section.icon })),
  ], [])
  const term = query.trim()
  const matches = term ? items.filter(item => item.label.includes(term) || item.hint.includes(term)) : items

  function go(href: string) {
    setQuery("")
    onClose()
    router.push(href)
  }

  return (
    <dialog ref={dialog} className="rp-palette" aria-label="الانتقال السريع" onClose={() => { setQuery(""); onClose() }}>
      <form className="rp-palette-input" onSubmit={event => { event.preventDefault(); if (matches[0]) go(matches[0].href) }}>
        <Search size={18} aria-hidden="true" />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="انتقل إلى قسم…" aria-label="ابحث عن قسم" autoComplete="off" maxLength={80} />
      </form>
      <div className="rp-palette-list">
        {matches.length === 0 && <p className="rp-palette-empty">لا يوجد قسم مطابق.</p>}
        {matches.map(item => {
          const Icon = item.icon
          return (
            <button key={item.id} type="button" className="rp-palette-item" onClick={() => go(item.href)}>
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
              <small>{item.hint}</small>
            </button>
          )
        })}
        <button type="button" className="rp-palette-item" onClick={() => { toggleDark(); setQuery(""); onClose() }}>
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          <span>{dark ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن"}</span>
          <small>المظهر</small>
        </button>
      </div>
    </dialog>
  )
}
