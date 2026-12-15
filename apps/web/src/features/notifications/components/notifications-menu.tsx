"use client"

// The bell of the panel: what needs attention now, and a history of what was shown before with what was read.
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Bell, ClipboardList, Clock, FileText, Package, X } from "lucide-react"
import { useBusiness } from "@/features/business/use-business"
import { usePreviewState } from "@/features/catalog/use-preview"
import { CATALOG_KINDS } from "@/features/settings/model"
import { accessFor, useTeam } from "@/features/team/store"
import { PanelMenu, useMenuClose } from "@/features/panel/menu"
import { PanelButton, PanelModal } from "@/features/panel/ui"
import { useIndicator } from "@/features/panel/use-indicator"
import { buildNotifications, relativeTime, unreadCount, type NotificationItem, type NotificationKind } from "../model"
import { clearNotifications, dismissNotification, markAllNotificationsRead, markNotificationRead, syncNotifications, useNotifications } from "../store"

const icons: Record<NotificationKind, typeof Bell> = { request: ClipboardList, quote: FileText, expiry: Clock, catalog: Package }

type Row = Omit<NotificationItem, "at" | "read" | "dismissed"> & { at?: string; read: boolean; dismissed: boolean; current: boolean }

export function NotificationsMenu() {
  const team = useTeam()
  const business = useBusiness()
  const catalog = usePreviewState()
  const state = useNotifications()
  const [tab, setTab] = useState<"current" | "history">("current")
  const [confirmClear, setConfirmClear] = useState(false)
  const [now, setNow] = useState(() => Date.now())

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

  const unread = unreadCount(state, current)
  const readOf = (id: string) => state.items.find(item => item.id === id)?.read ?? false
  const hiddenOf = (id: string) => state.items.find(item => item.id === id)?.dismissed ?? false
  const currentIds = new Set(current.map(entry => entry.id))
  const rows: Row[] = tab === "current"
    ? current.filter(entry => !hiddenOf(entry.id)).map(entry => ({ ...entry, read: readOf(entry.id), dismissed: false, current: true }))
    : state.items.map(item => ({ ...item, current: currentIds.has(item.id) }))

  return (
    <>
      <PanelMenu
        label="الإشعارات"
        menuClassName="rp-card rp-notifications"
        trigger={(
          <button type="button" className="rp-icon-btn rp-bell" aria-label={unread ? "الإشعارات: " + unread + " غير مقروءة" : "الإشعارات"}>
            <Bell size={18} />
            {unread > 0 && <span className="rp-bell-count rp-num" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
          </button>
        )}
      >
        <NotificationsList
          tab={tab}
          onTab={setTab}
          rows={rows}
          currentCount={current.length}
          unread={unread}
          historyCount={state.items.length}
          now={now}
          onConfirmClear={setConfirmClear}
        />
      </PanelMenu>
      <PanelModal
        open={confirmClear}
        size="sm"
        title="مسح سجل الإشعارات"
        onClose={() => setConfirmClear(false)}
        footer={(
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setConfirmClear(false)}>إلغاء</PanelButton>
            <PanelButton variant="danger" onClick={() => { clearNotifications(); setConfirmClear(false) }}>مسح السجل</PanelButton>
          </>
        )}
      >
        <p>يُمسح السجل من هذا المتصفح فقط.</p>
      </PanelModal>
    </>
  )
}

// The list itself lives inside the menu, so it can close the menu after a choice.
function NotificationsList({ tab, onTab, rows, currentCount, unread, historyCount, now, onConfirmClear }: {
  tab: "current" | "history"
  onTab: (tab: "current" | "history") => void
  rows: Row[]
  currentCount: number
  unread: number
  historyCount: number
  now: number
  onConfirmClear: (confirm: boolean) => void
}) {
  const close = useMenuClose()
  const marker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', tab)
  return (
    <>
      <div className="rp-notifications-head">
        <h3>الإشعارات</h3>
        <div ref={marker} className="rp-seg rp-seg-sm" role="group" aria-label="عرض الإشعارات">
          <button type="button" aria-pressed={tab === "current"} onClick={() => onTab("current")}>الحالية <b className="rp-num">{currentCount}</b></button>
          <button type="button" aria-pressed={tab === "history"} onClick={() => onTab("history")}>السجل</button>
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
                  <Link href={row.href} onClick={() => { markNotificationRead(row.id); close() }}>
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
      {tab === "history" && historyCount > 0 && (
        <button type="button" className="rp-link-btn" onClick={() => onConfirmClear(true)}>مسح السجل</button>
      )}
    </>
  )
}
