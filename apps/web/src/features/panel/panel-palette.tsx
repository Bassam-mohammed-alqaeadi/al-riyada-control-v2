"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Moon, Search, Sun } from "lucide-react"
import { adminHome, adminSections, type AdminSection } from "@/features/admin/sections"
import { useSettings } from "@/features/settings/store"
import { visibleShortcuts, type ShortcutId } from "@/features/settings/model"
import { accessFor, useTeam } from "@/features/team/store"
import { usePanel } from "./panel-provider"

const shortcutInfo: Record<ShortcutId, { label: string; href: string }> = {
  "add-product": { label: "إضافة منتج", href: "/admin/catalog?tab=products&new=1" },
  "add-service": { label: "إضافة خدمة", href: "/admin/catalog?tab=services&new=1" },
  "add-bundle": { label: "إضافة باقة", href: "/admin/catalog?tab=bundles&new=1" },
  categories: { label: "تصنيفات الكتالوج", href: "/admin/settings?tab=categories" },
  company: { label: "بيانات الشركة", href: "/admin/settings?tab=company" },
  coverage: { label: "مناطق التغطية", href: "/admin/settings?tab=coverage" },
}

// Quick navigation only: it lists the sections and shortcuts the current viewer can reach.
export function PanelPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const { dark, toggleDark } = usePanel()
  const settings = useSettings()
  const team = useTeam()
  const [query, setQuery] = useState("")

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])

  const items = useMemo(() => {
    const sections = settings.sections
      .filter(section => section.visible && accessFor(team, section.id) !== "none")
      .map(section => adminSections.find(entry => entry.id === section.id))
      .filter((entry): entry is AdminSection => Boolean(entry))
    return [
      { id: "home", label: adminHome.label, hint: "لوحة التحكم", href: adminHome.href, icon: adminHome.icon },
      ...sections.map(section => ({ id: section.id, label: section.label, hint: "قسم", href: section.href, icon: section.icon })),
      ...visibleShortcuts(settings).filter(id => id === "categories" || id === "company" || id === "coverage" ? accessFor(team, "settings") !== "none" : accessFor(team, "catalog") === "edit").map(id => ({ id: "shortcut-" + id, label: shortcutInfo[id].label, hint: "اختصار", href: shortcutInfo[id].href, icon: adminHome.icon })),
    ]
  }, [settings, team])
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
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="انتقل إلى قسم أو مهمة…" aria-label="ابحث عن قسم" autoComplete="off" maxLength={80} />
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
