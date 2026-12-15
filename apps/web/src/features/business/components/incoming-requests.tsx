"use client"

// Incoming visitor requests, read from the server (identity/requests) in the pilot/production panel.
// Nothing here comes from the browser preview store: the list, the details and every status change
// are the company's real requests, scoped by the server to the signed-in organization.
// Reading needs requests.read and changing a status needs requests.manage; the server decides both,
// and this screen only mirrors that honestly (a 403 is shown as no permission, never as empty data).
import { useEffect, useState } from "react"
import Link from "next/link"
import { ClipboardList, Lock, MessageCircle, Phone, RefreshCw, Search } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelNote, PanelSelect } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelTable } from "@/features/panel/data-table"
import type { PanelColumn } from "@/features/panel/columns"
import { PanelSide, PanelSplit } from "@/features/panel/side"
import { formatDate, formatDateLtr } from "@/lib/format"
import { getIdentity, mutateIdentity, messageFor, IdentityError, type VisitorRequest, type VisitorRequestStatus } from "@/features/identity/api"
import { useIdentitySession } from "@/features/identity/use-session"
import { whatsappUrl } from "../model"

export const VISITOR_REQUEST_STATUSES: VisitorRequestStatus[] = ["new", "contacted", "in_progress", "completed", "cancelled"]
export const visitorRequestStatusLabels: Record<VisitorRequestStatus, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  in_progress: "قيد التنفيذ",
  completed: "مكتمل",
  cancelled: "ملغي",
}
const statusTone = (status: VisitorRequestStatus) =>
  status === "new" ? "gold" : status === "contacted" ? "info" : status === "in_progress" ? "warn" : status === "completed" ? "success" : "neutral"
const kindLabels: Record<VisitorRequest["items"][number]["kind"], string> = { product: "منتج", service: "خدمة", bundle: "باقة" }
const shortDate = (value: string) => Number.isNaN(Date.parse(value)) ? "—" : formatDate(value, { dateStyle: "medium", timeStyle: "short" })
const shortDateLtr = (value: string) => Number.isNaN(Date.parse(value)) ? "—" : formatDateLtr(value, { dateStyle: "medium" })
const itemsSummary = (request: VisitorRequest) => {
  const names = request.items.map(item => item.name + " × " + item.quantity)
  if (request.custom) names.push(request.custom)
  return names.length === 0 ? "—" : names.length === 1 ? names[0] : names[0] + " و" + (names.length - 1) + " أخرى"
}
const isRequest = (value: unknown): value is VisitorRequest =>
  !!value && typeof value === "object" &&
  typeof (value as VisitorRequest).id === "string" &&
  typeof (value as VisitorRequest).name === "string" &&
  typeof (value as VisitorRequest).reference === "string" &&
  VISITOR_REQUEST_STATUSES.includes((value as VisitorRequest).status) &&
  Array.isArray((value as VisitorRequest).items)

const COLUMNS: PanelColumn<VisitorRequest>[] = [
  { key: "reference", label: "المرجع", numeric: true, priority: 2, card: "meta", render: request => <span className="rp-num">{request.reference}</span> },
  {
    key: "customer", label: "الزائر", priority: 1, card: "title",
    render: request => <div className="rp-cell-main"><div><strong>{request.name}</strong><small className="rp-num">{request.phone}</small></div></div>,
  },
  { key: "items", label: "المطلوب", priority: 2, card: "meta", render: request => itemsSummary(request) },
  { key: "area", label: "المنطقة", priority: 3, card: "meta", render: request => request.area || "—" },
  { key: "status", label: "الحالة", priority: 1, card: "badge", render: request => <PanelBadge tone={statusTone(request.status)}>{visitorRequestStatusLabels[request.status]}</PanelBadge> },
  { key: "date", label: "التاريخ", numeric: true, priority: 2, card: "meta", render: request => <span className="rp-num">{shortDateLtr(request.created_at)}</span> },
]

type ListState =
  | { kind: "loading"; rows: VisitorRequest[]; total: number; lastPage: number }
  | { kind: "ready"; rows: VisitorRequest[]; total: number; lastPage: number }
  | { kind: "error" | "forbidden"; rows: VisitorRequest[]; total: number; lastPage: number; message: string }
type DetailState =
  | { kind: "loading"; id: string }
  | { kind: "ready"; id: string; request: VisitorRequest }
  | { kind: "error"; id: string; message: string }

export function IncomingRequests({ open }: { open?: string }) {
  const session = useIdentitySession(true)
  if (session.state === "loading") {
    return (
      <div className="rp-page" aria-busy="true" aria-label="جاري التحميل">
        <span className="rp-skeleton rp-skeleton-title" />
        <span className="rp-skeleton rp-skeleton-card" />
      </div>
    )
  }
  if (session.state === "guest") {
    return <PanelEmpty icon={<Lock size={28} />} title="سجّل الدخول لعرض طلبات الزوار" description="طلبات الموقع تصل إلى حساب الشركة، وتحتاج جلسة مخوّلة لعرضها." action={<Link className="rp-btn rp-btn-primary" href="/identity">تسجيل الدخول</Link>} />
  }
  if (session.state === "error") {
    return <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={session.retry}>إعادة المحاولة</PanelButton>}>{session.message ?? "تعذر التحقق من الجلسة."}</PanelNote>
  }
  const profile = session.profile
  if (!profile || profile.must_change_password || !profile.permissions.includes("requests.read")) {
    return (
      <PanelEmpty
        icon={<Lock size={28} />}
        title="لا تملك صلاحية قراءة طلبات الزوار"
        description="يلزم منح حسابك صلاحية «قراءة طلبات الزوار» من مالك اللوحة. غيّر كلمة المرور المؤقتة أولاً إن وجدت."
        action={<Link className="rp-btn rp-btn-ghost" href="/identity">إدارة الحساب</Link>}
      />
    )
  }
  return <RequestsWorkspace key={profile.id} canManage={profile.permissions.includes("requests.manage")} open={open} />
}

function RequestsWorkspace({ canManage, open }: { canManage: boolean; open?: string }) {
  const { toast } = usePanel()
  // A link may name a request by its numeric id (details open at once) or by its reference (the list is searched for it).
  const openId = open && /^[1-9][0-9]{0,17}$/.test(open) ? open : null
  const [search, setSearch] = useState(open && !openId ? open : "")
  const [query, setQuery] = useState(open && !openId ? open : "")
  const [status, setStatus] = useState<"" | VisitorRequestStatus>("")
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  // Results carry the key of the request that produced them (the identity panels' pattern): a result whose
  // key no longer matches the current page/search/status is shown as loading, never as current data.
  const listKey = [page, query, status, attempt].join(":")
  const [listResult, setListResult] = useState<{ key: string; state: ListState } | null>(null)
  const list: ListState = listResult?.key === listKey
    ? listResult.state
    : { kind: "loading", rows: listResult?.state.rows ?? [], total: listResult?.state.total ?? 0, lastPage: listResult?.state.lastPage ?? 1 }
  const [selectedId, setSelectedId] = useState<string | null>(openId)
  const [detailAttempt, setDetailAttempt] = useState(0)
  const detailKey = selectedId ? selectedId + ":" + detailAttempt : null
  const [detailResult, setDetailResult] = useState<{ key: string; state: DetailState } | null>(null)
  const detail: DetailState | null = !selectedId ? null
    : detailResult?.key === detailKey ? detailResult.state
    : { kind: "loading", id: selectedId }
  const [savingStatus, setSavingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  // Typing searches the server (name, phone or reference), debounced so each keystroke is not a request.
  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 400)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    getIdentity<VisitorRequest[]>("identity/requests", page, controller.signal, { q: query || undefined, status: status || undefined })
      .then(({ data, meta }) => {
        if (controller.signal.aborted) return
        if (!Array.isArray(data) || !data.every(isRequest)) throw new IdentityError(502)
        setListResult({ key: listKey, state: { kind: "ready", rows: data, total: meta?.total ?? data.length, lastPage: Math.max(1, meta?.last_page ?? 1) } })
      })
      .catch(error => {
        if (controller.signal.aborted) return
        const forbidden = error instanceof IdentityError && error.status === 403
        setListResult({
          key: listKey,
          state: {
            kind: forbidden ? "forbidden" : "error",
            rows: [],
            total: 0,
            lastPage: 1,
            message: forbidden ? "رفض الخادم قراءة الطلبات لهذا الحساب. يلزم منحك صلاحية «قراءة طلبات الزوار»." : messageFor(error),
          },
        })
      })
    return () => controller.abort()
  }, [page, query, status, listKey])

  useEffect(() => {
    if (!selectedId || !detailKey) return
    const controller = new AbortController()
    getIdentity<VisitorRequest>("identity/requests/" + selectedId, undefined, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return
        if (!isRequest(data)) throw new IdentityError(502)
        setDetailResult({ key: detailKey, state: { kind: "ready", id: selectedId, request: data } })
      })
      .catch(error => {
        if (controller.signal.aborted) return
        setDetailResult({
          key: detailKey,
          state: {
            kind: "error",
            id: selectedId,
            message: error instanceof IdentityError && error.status === 404
              ? "هذا الطلب غير متاح في شركتك، أو حُذف منذ فتح القائمة."
              : error instanceof IdentityError && error.status === 403
                ? "لا تملك صلاحية قراءة هذا الطلب."
                : messageFor(error),
          },
        })
      })
    return () => controller.abort()
  }, [selectedId, detailKey])

  function select(id: string | null) { setStatusError(null); setSelectedId(id) }

  async function changeStatus(request: VisitorRequest, next: VisitorRequestStatus) {
    if (savingStatus || next === request.status) return
    setSavingStatus(true)
    setStatusError(null)
    try {
      const { data } = await mutateIdentity<VisitorRequest>("identity/requests/" + request.id, "PATCH", { status: next })
      if (!isRequest(data)) throw new IdentityError(502)
      if (detailKey) setDetailResult({ key: detailKey, state: { kind: "ready", id: data.id, request: data } })
      setListResult(current => {
        if (!current || current.key !== listKey) return current
        const rows = current.state.rows
          .map(row => row.id === data.id ? data : row)
          .filter(row => !status || row.status === status)
        return { key: current.key, state: { ...current.state, rows, total: Math.max(rows.length, current.state.total - (current.state.rows.length - rows.length)) } }
      })
      toast("success", "أصبح الطلب " + data.reference + " «" + visitorRequestStatusLabels[data.status] + "».")
    } catch (error) {
      setStatusError(error instanceof IdentityError && error.status === 403
        ? "لا تملك صلاحية تغيير حالة الطلبات. يلزم منحك صلاحية «إدارة طلبات الزوار»."
        : messageFor(error))
    } finally {
      setSavingStatus(false)
    }
  }

  const filtering = Boolean(query || status)
  const detailRequest = detail?.kind === "ready" ? detail.request : null
  const whatsapp = detailRequest
    ? whatsappUrl(detailRequest.phone, "مرحباً " + detailRequest.name + "، بخصوص طلبكم رقم " + detailRequest.reference + "، نود متابعة التفاصيل.")
    : null

  return (
    <PanelSplit
      open={!!selectedId}
      side={(
        <PanelSide
          open={!!selectedId}
          title="تفاصيل الطلب"
          subtitle="طلبات واردة من الموقع"
          onClose={() => select(null)}
          contentKey={selectedId ?? "closed"}
          footer={selectedId && (
            <>
              <span className="rp-spacer" />
              <PanelButton variant="ghost" onClick={() => select(null)}>إغلاق</PanelButton>
            </>
          )}
        >
          {detail?.kind === "loading" && <p role="status" className="rp-muted">جاري تحميل تفاصيل الطلب…</p>}
          {detail?.kind === "error" && (
            <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setDetailAttempt(value => value + 1)}>إعادة المحاولة</PanelButton>}>{detail.message}</PanelNote>
          )}
          {detailRequest && (
            <>
              <section className="rp-section">
                <div className="rp-card-head">
                  <div><h3>{detailRequest.name}</h3><p className="rp-num">{detailRequest.phone}</p></div>
                  <PanelBadge tone={statusTone(detailRequest.status)}>{visitorRequestStatusLabels[detailRequest.status]}</PanelBadge>
                </div>
                <dl className="rp-dl">
                  <div><dt>رقم الطلب</dt><dd className="rp-num">{detailRequest.reference}</dd></div>
                  <div><dt>المنطقة</dt><dd>{detailRequest.area || "—"}</dd></div>
                  <div><dt>تاريخ الطلب</dt><dd>{shortDate(detailRequest.created_at)}</dd></div>
                  <div><dt>آخر تحديث</dt><dd>{shortDate(detailRequest.updated_at)}</dd></div>
                </dl>
                {detailRequest.items.length > 0 && (
                  <ul className="rp-lines">
                    {detailRequest.items.map(item => (
                      <li key={item.kind + ":" + item.id}>
                        <span>{item.name} <small className="rp-muted">({kindLabels[item.kind]} · <span className="rp-num">{item.code}</span>)</small></span>
                        <b className="rp-num">× {item.quantity}</b>
                      </li>
                    ))}
                  </ul>
                )}
                {detailRequest.custom && <p><strong>طلب خاص:</strong> {detailRequest.custom}</p>}
                {detailRequest.notes && <p className="rp-muted">{detailRequest.notes}</p>}
                <div className="rp-row-actions rp-row-actions--start">
                  <a className="rp-btn rp-btn-soft" href={"tel:" + detailRequest.phone}><Phone size={16} />اتصال</a>
                  {whatsapp && <a className="rp-btn rp-btn-soft" href={whatsapp} target="_blank" rel="noreferrer noopener"><MessageCircle size={16} />تواصل عبر واتساب</a>}
                </div>
              </section>
              <section className="rp-section">
                <h3>متابعة الطلب</h3>
                {statusError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setStatusError(null)}>إخفاء</PanelButton>}>{statusError}</PanelNote>}
                {canManage ? (
                  <PanelSelect
                    label="الحالة"
                    value={detailRequest.status}
                    disabled={savingStatus}
                    onChange={event => void changeStatus(detailRequest, event.target.value as VisitorRequestStatus)}
                  >
                    {VISITOR_REQUEST_STATUSES.map(key => <option key={key} value={key}>{visitorRequestStatusLabels[key]}</option>)}
                  </PanelSelect>
                ) : (
                  <PanelNote tone="info">حسابك للقراءة فقط. تغيير الحالة يلزم صلاحية «إدارة طلبات الزوار».</PanelNote>
                )}
                {savingStatus && <p role="status" className="rp-muted">جاري حفظ الحالة على الخادم…</p>}
              </section>
            </>
          )}
        </PanelSide>
      )}
    >
      <section className="rp-card rp-table-card" aria-busy={list.kind === "loading"}>
        <div className="rp-table-toolbar">
          <label className="rp-search">
            <Search size={17} aria-hidden="true" />
            <input value={search} maxLength={100} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الهاتف أو رقم الطلب" aria-label="البحث في الطلبات الواردة" />
          </label>
          <select
            className="rp-select"
            aria-label="تصفية بالحالة"
            value={status}
            onChange={event => { setStatus(event.target.value as "" | VisitorRequestStatus); setPage(1) }}
          >
            <option value="">كل الحالات</option>
            {VISITOR_REQUEST_STATUSES.map(key => <option key={key} value={key}>{visitorRequestStatusLabels[key]}</option>)}
          </select>
          {(search || status) && <PanelButton variant="ghost" onClick={() => { setSearch(""); setStatus(""); setPage(1) }}>مسح</PanelButton>}
          <div className="rp-toolbar-end">
            <PanelButton variant="ghost" disabled={list.kind === "loading"} onClick={() => setAttempt(value => value + 1)}>
              <RefreshCw size={16} />تحديث
            </PanelButton>
          </div>
        </div>
        {list.kind === "loading" && list.rows.length === 0 && <p role="status" className="rp-muted rp-card-pad">جاري تحميل الطلبات الواردة من الخادم…</p>}
        {(list.kind === "error" || list.kind === "forbidden") && (
          <div className="rp-card-pad">
            <PanelEmpty
              icon={list.kind === "forbidden" ? <Lock size={30} /> : <ClipboardList size={30} />}
              title={list.kind === "forbidden" ? "لا تملك صلاحية قراءة الطلبات" : "تعذر تحميل الطلبات الواردة"}
              description={list.message}
              action={list.kind === "error" ? <PanelButton onClick={() => setAttempt(value => value + 1)}>إعادة المحاولة</PanelButton> : undefined}
            />
          </div>
        )}
        {list.kind !== "error" && list.kind !== "forbidden" && !(list.kind === "loading" && list.rows.length === 0) && (
          list.rows.length === 0
            ? (
              <div className="rp-card-pad">
                <PanelEmpty
                  icon={<ClipboardList size={30} />}
                  title={filtering ? "لا توجد طلبات مطابقة" : "لا توجد طلبات واردة بعد"}
                  description={filtering ? "جرّب تعديل البحث أو تصفية الحالة." : "عندما يرسل زائر طلباً من الموقع الإلكتروني سيظهر هنا برقمه المرجعي وبيانات التواصل."}
                  action={filtering ? <PanelButton variant="ghost" onClick={() => { setSearch(""); setStatus(""); setPage(1) }}>مسح البحث والتصفية</PanelButton> : undefined}
                />
              </div>
            )
            : (
              <>
                <PanelTable
                  caption="طلبات الزوار الواردة من الموقع"
                  rows={list.rows}
                  columns={COLUMNS}
                  rowKey={request => request.id}
                  rowLabel={request => request.reference}
                  activeKey={selectedId}
                  onOpen={request => select(request.id)}
                  actions={request => <PanelButton size="sm" variant="ghost" onClick={() => select(request.id)}>التفاصيل</PanelButton>}
                />
                <div className="rp-pager">
                  <span>
                    صفحة <b className="rp-num">{page}</b> من <b className="rp-num">{list.lastPage}</b>
                    {" · "}<b className="rp-num">{list.total}</b> طلب{filtering ? " مطابق" : ""}
                    {list.kind === "loading" ? " · جاري التحديث…" : ""}
                  </span>
                  <div className="rp-pager-buttons">
                    <PanelButton size="sm" variant="ghost" disabled={page <= 1 || list.kind === "loading"} onClick={() => setPage(value => Math.max(1, value - 1))}>السابق</PanelButton>
                    <PanelButton size="sm" variant="ghost" disabled={page >= list.lastPage || list.kind === "loading"} onClick={() => setPage(value => value + 1)}>التالي</PanelButton>
                  </div>
                </div>
              </>
            )
        )}
      </section>
    </PanelSplit>
  )
}
