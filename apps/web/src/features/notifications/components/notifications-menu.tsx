"use client"

// The bell of the panel: what needs attention now, and a history of what was shown before with what was read.
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Bell, ClipboardList, Clock, FileText, Package, X } from "lucide-react"
import { useBusiness } from "@/features/business/use-business"
import { usePreviewState } from "@/features/catalog/use-preview"
import { CATALOG_KINDS } from "@/features/settings/model"
import { accessFor, useTeam } from "@/features/team/store"
import { buildNotifications, relativeTime, unreadCount, type NotificationItem, type NotificationKind } from "../model"
import { clearNotifications, dismissNotification, markAllNotificationsRead, markNotificationRead, syncNotifications, useNotifications } from "../store"

const icons: Record<NotificationKind, typeof Bell> = { request: ClipboardList, quote: FileText, expiry: Clock, catalog: Package }

export function NotificationsMenu() {
  const team = useTeam()
  const business = useBusiness()
  const catalog = usePreviewState()
  const state = useNotifications()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<"current" | "history">("current")
  const [confirmClear, setConfirmClear] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const wrap = useRef<HTMLDivElement>(null)

  // The clock moves once a minute, so "since five minutes" stays true and a quote that expires tonight is noticed.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const unpublished = useMemo(() => CATALOG_KINDS.flatMap(kind => catalog[kind].items).filter(item => item.status !== "published").length, [catalog])
  const current = useMemo(() => buildNotifications({
    business,
    unpublished,
    can: section => accessFor(team, section) !== "none",
    now: new Date(now),
  }), [business, unpublished, team, now])
  useEffect(() => { syncNotifications(current) }, [current])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false) }
    document.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey) }
  }, [open])

  const unread = unreadCount(state, current)
  const readOf = (id: string) => state.items.find(item => item.id === id)?.read ?? false
  const hiddenOf = (id: string) => state.items.find(item => item.id === id)?.dismissed ?? false
  const currentIds = new Set(current.map(entry => entry.id))
  const rows: (Omit<NotificationItem, "at" | "read" | "dismissed"> & { at?: string; read: boolean; dismissed: boolean; current: boolean })[] = tab === "current"
    ? current.filter(entry => !hiddenOf(entry.id)).map(entry => ({ ...entry, read: readOf(entry.id), dismissed: false, current: true }))
    : state.items.map(item => ({ ...item, current: currentIds.has(item.id) }))

  return (
    <div ref={wrap} className="rp-pop-wrap">
      <button type="button" className="rp-icon-btn rp-bell" aria-label={unread ? "الإشعارات: " + unread + " غير مقروءة" : "الإشعارات"} aria-expanded={open} aria-controls="panel-notifications" onClick={() => { setOpen(value => !value); setConfirmClear(false) }}>
        <Bell size={18} />
        {unread > 0 && <span className="rp-bell-count rp-num" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div id="panel-notifications" className="rp-pop rp-card rp-notifications">
          <div className="rp-notifications-head">
            <h3>الإشعارات</h3>
            <div className="rp-seg rp-seg-sm" role="group" aria-label="عرض الإشعارات">
              <button type="button" aria-pressed={tab === "current"} onClick={() => setTab("current")}>الحالية <b className="rp-num">{current.length}</b></button>
              <button type="button" aria-pressed={tab === "history"} onClick={() => setTab("history")}>السجل</button>
            </div>
          </div>
          {tab === "current" && unread > 0 && (
            <button type="button" className="rp-link-btn" onClick={() => markAllNotificationsRead()}>تعليم الكل كمقروء</button>
          )}
          {rows.length === 0
            ? <p>{tab === "current" ? "لا توجد تنبيهات جديدة." : "لا يوجد سجل بعد."}</p>
            : (
              <ul className="rp-notifications-list">
                {rows.map(row => {
                  const Icon = row.kind === "expiry" && row.tone === "danger" ? AlertTriangle : icons[row.kind]
                  return (
                    <li key={row.id} data-unread={!row.read && !row.dismissed} data-current={row.current} data-dismissed={row.dismissed} data-tone={row.tone}>
                      <Link href={row.href} onClick={() => { markNotificationRead(row.id); setOpen(false) }}>
                        <span className="rp-notification-icon" aria-hidden="true"><Icon size={16} /></span>
                        <span className="rp-notification-body">
                          <strong>{row.title}</strong>
                          <small>{row.text}</small>
                          {row.at && <time dateTime={row.at}>{relativeTime(row.at, new Date(now))}</time>}
                        </span>
                      </Link>
                      {row.dismissed
                        ? <span className="rp-notification-hidden">أُخفي</span>
                        : <button type="button" className="rp-notification-dismiss" aria-label={"إخفاء: " + row.title} onClick={() => dismissNotification(row.id)}><X size={14} /></button>}
                    </li>
                  )
                })}
              </ul>
            )}
          {tab === "history" && state.items.length > 0 && (
            confirmClear
              ? (
                <div className="rp-notifications-confirm">
                  <span>يُمسح السجل من هذا المتصفح فقط.</span>
                  <button type="button" className="rp-link-btn" onClick={() => { clearNotifications(); setConfirmClear(false) }}>مسح السجل</button>
                  <button type="button" className="rp-link-btn" onClick={() => setConfirmClear(false)}>إلغاء</button>
                </div>
              )
              : <button type="button" className="rp-link-btn" onClick={() => setConfirmClear(true)}>مسح السجل</button>
          )}
        </div>
      )}
    </div>
  )
}
