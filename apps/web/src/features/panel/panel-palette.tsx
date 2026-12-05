"use client"

// Quick navigation and record search: the sections and shortcuts the current viewer can reach, and, once a term is
// typed, the requests, quotes, customers and catalog items that answer it. Opening a record goes straight to it.
import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ClipboardList, FileText, Moon, Package, Search, Sun, Users } from "lucide-react"
import { adminHome, adminSections, type AdminSection } from "@/features/admin/sections"
import { useSettings } from "@/features/settings/store"
import { CATALOG_KINDS, visibleShortcuts, type ShortcutId } from "@/features/settings/model"
import { accessFor, useTeam } from "@/features/team/store"
import { useBusiness } from "@/features/business/use-business"
import { customerKindLabels, quoteStatusLabels, requestStatusLabels } from "@/features/business/model"
import { usePreviewState } from "@/features/catalog/use-preview"
import { kindLabels } from "@/features/catalog/model"
import { compactSearch, matchesSearch, normalizeSearch } from "@/lib/search"
import { usePanel } from "./panel-provider"

const shortcutInfo: Record<ShortcutId, { label: string; href: string }> = {
  "add-product": { label: "إضافة منتج", href: "/admin/catalog?tab=products&new=1" },
  "add-service": { label: "إضافة خدمة", href: "/admin/catalog?tab=services&new=1" },
  "add-bundle": { label: "إضافة باقة", href: "/admin/catalog?tab=bundles&new=1" },
  categories: { label: "تصنيفات الكتالوج", href: "/admin/settings?tab=categories" },
  company: { label: "بيانات الشركة", href: "/admin/settings?tab=company" },
  coverage: { label: "مناطق التغطية", href: "/admin/settings?tab=coverage" },
}

const MAX_RECORDS = 8

export function PanelPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const { dark, toggleDark } = usePanel()
  const settings = useSettings()
  const team = useTeam()
  const business = useBusiness()
  const catalog = usePreviewState()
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

  // Every record the viewer may open, with the words he is likely to type for it.
  const records = useMemo(() => {
    const list: { id: string; label: string; hint: string; href: string; icon: typeof ClipboardList; search: string }[] = []
    if (accessFor(team, "sales") !== "none") {
      for (const request of business.requests) {
        list.push({ id: "request-" + request.id, label: request.reference + " — " + request.customer_name, hint: "طلب · " + requestStatusLabels[request.status], href: "/admin/sales?tab=requests&open=" + encodeURIComponent(request.reference), icon: ClipboardList, search: [request.reference, request.customer_name, request.phone, request.area, ...request.lines.map(line => line.name)].join(" ") })
      }
      for (const quote of business.quotes) {
        list.push({ id: "quote-" + quote.id, label: quote.reference + " — " + quote.customer_name, hint: "عرض سعر · " + quoteStatusLabels[quote.status], href: "/admin/sales?tab=quotes&open=" + encodeURIComponent(quote.reference), icon: FileText, search: [quote.reference, quote.customer_name, quote.phone, ...quote.lines.map(line => line.description)].join(" ") })
      }
    }
    if (accessFor(team, "customers") !== "none") {
      for (const customer of business.customers) {
        list.push({ id: "customer-" + customer.id, label: customer.name, hint: "عميل · " + customerKindLabels[customer.kind], href: "/admin/customers?open=" + encodeURIComponent(customer.id), icon: Users, search: [customer.name, customer.phone, customer.area].join(" ") })
      }
    }
    if (accessFor(team, "catalog") !== "none") {
      for (const kind of CATALOG_KINDS) {
        for (const item of catalog[kind].items) {
          list.push({ id: "item-" + item.id, label: item.name, hint: kindLabels[kind], href: "/admin/catalog?tab=" + (kind === "product" ? "products" : kind === "service" ? "services" : "bundles") + "&open=" + encodeURIComponent(item.id), icon: Package, search: item.name })
        }
      }
    }
    return list
  }, [business, catalog, team])

  const term = query.trim()
  const compact = compactSearch(term)
  const needle = normalizeSearch(term)
  const matches = term ? items.filter(item => matchesSearch(item.label + " " + item.hint, term)) : items
  // A record whose name begins with what was typed comes before one that only mentions it.
  const rankOf = (label: string) => { const text = normalizeSearch(label); return text.startsWith(needle) ? 0 : text.includes(needle) ? 1 : 2 }
  const recordMatches = term
    ? records.filter(record => matchesSearch(record.search, term) || (compact.length > 1 && compactSearch(record.search).includes(compact)))
      .sort((first, second) => rankOf(first.label) - rankOf(second.label))
      .slice(0, MAX_RECORDS)
    : []
  const first = matches[0] ?? recordMatches[0]

  function go(href: string) {
    setQuery("")
    onClose()
    router.push(href)
  }

  return (
    <dialog ref={dialog} className="rp-palette" aria-label="الانتقال السريع" onClose={() => { setQuery(""); onClose() }}>
      <form className="rp-palette-input" onSubmit={event => { event.preventDefault(); if (first) go(first.href) }}>
        <Search size={18} aria-hidden="true" />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="ابحث عن قسم أو طلب أو عميل أو عنصر…" aria-label="ابحث عن قسم أو سجل" autoComplete="off" maxLength={80} />
      </form>
      <div className="rp-palette-list">
        {matches.length === 0 && recordMatches.length === 0 && <p className="rp-palette-empty">لا يوجد قسم أو سجل مطابق.</p>}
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
        {recordMatches.length > 0 && <p className="rp-palette-group">السجلات</p>}
        {recordMatches.map(record => {
          const Icon = record.icon
          return (
            <button key={record.id} type="button" className="rp-palette-item" onClick={() => go(record.href)}>
              <Icon size={18} aria-hidden="true" />
              <span>{record.label}</span>
              <small>{record.hint}</small>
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
