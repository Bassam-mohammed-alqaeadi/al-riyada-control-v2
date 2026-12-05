"use client"

// Operations: the daily view of the work. It shows the same requests and quotes as the sales section, arranged by
// where each one stands, and the sent quotes whose validity is about to end. It adds no data of its own.
import Link from "next/link"
import { useMemo } from "react"
import { CalendarClock, ClipboardList, FileText, History, MessageCircle } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelNote, PanelSelect } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelCount } from "@/features/panel/motion"
import { recordActivity, useActivity } from "@/features/activity/store"
import { useAccess } from "@/features/team/store"
import { useSettings } from "@/features/settings/store"
import { formatDate } from "@/lib/format"
import { loadPreviewDemo } from "@/features/catalog/demo"
import { useBusiness } from "@/features/business/use-business"
import { updateBusiness } from "@/features/business/preview-store"
import { REQUEST_STATUSES, businessIsEmpty, channelLabels, money, quoteTotal, requestStatusLabels, type RequestStatus, type SaleRequest } from "@/features/business/model"

const columns: { status: RequestStatus; title: string; hint: string }[] = [
  { status: "new", title: "طلبات جديدة", hint: "بانتظار المراجعة" },
  { status: "reviewing", title: "قيد المراجعة", hint: "حدد السعر أو أنشئ عرضاً" },
  { status: "quoted", title: "عروض مُرسلة", hint: "بانتظار رد العميل" },
  { status: "done", title: "مكتمل", hint: "أُنجز العمل" },
]
const requestTone = (status: RequestStatus) => status === "new" ? "gold" : status === "reviewing" ? "info" : status === "quoted" ? "warn" : status === "done" ? "success" : "neutral"
const day = (date: Date) => date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0")

export function OperationsPage() {
  const { toast } = usePanel()
  const access = useAccess("operations")
  const settings = useSettings()
  const business = useBusiness()
  const activity = useActivity()
  const currency = settings.company.currency
  const today = day(new Date())
  const soon = day(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 3))
  const grouped = useMemo(() => Object.fromEntries(columns.map(column => [column.status, business.requests.filter(request => request.status === column.status)])) as Record<RequestStatus, SaleRequest[]>, [business.requests])
  const followUps = useMemo(() => business.quotes.filter(quote => quote.status === "sent" && !!quote.valid_until && quote.valid_until <= soon).sort((first, second) => first.valid_until.localeCompare(second.valid_until)), [business.quotes, soon])
  const cancelled = business.requests.filter(request => request.status === "cancelled").length
  if (access === "none") return <PanelEmpty icon={<CalendarClock size={30} />} title="لا تملك صلاحية الوصول إلى «العمليات»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"

  function setStatus(request: SaleRequest, next: RequestStatus) {
    if (next === request.status) return
    updateBusiness(current => ({ ...current, requests: current.requests.map(entry => entry.id === request.id ? { ...entry, status: next } : entry) }))
    recordActivity("sales", "تغيير حالة طلب", request.reference + ": " + requestStatusLabels[request.status] + " ← " + requestStatusLabels[next])
    toast("success", "تم تحديث حالة الطلب " + request.reference + ".")
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>العمليات</h1><p>متابعة العمل اليومي: أين يقف كل طلب، وأي عرض يحتاج متابعة.</p></div>
      </div>
      {businessIsEmpty(business) && (
        <PanelNote tone="gold" title="لا توجد بيانات بعد" action={<PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>}>
          سجّل طلباً من «المبيعات» أو أرسل طلباً من الموقع، فتظهر هنا حالته. هذه الصفحة لا تضيف بيانات جديدة، بل تعرض الطلبات وعروض الأسعار نفسها بترتيب العمل.
        </PanelNote>
      )}
      <div className="rp-minis">
        <div className="rp-card rp-mini"><span><ClipboardList size={20} /></span><div><small>طلبات جديدة</small><strong className="rp-num"><PanelCount value={grouped.new.length} delay={0} /></strong></div></div>
        <div className="rp-card rp-mini"><span><CalendarClock size={20} /></span><div><small>قيد المراجعة</small><strong className="rp-num"><PanelCount value={grouped.reviewing.length} delay={60} /></strong></div></div>
        <div className="rp-card rp-mini"><span><FileText size={20} /></span><div><small>عروض مُرسلة</small><strong className="rp-num"><PanelCount value={grouped.quoted.length} delay={120} /></strong></div></div>
        <div className="rp-card rp-mini"><span><MessageCircle size={20} /></span><div><small>مكتمل</small><strong className="rp-num"><PanelCount value={grouped.done.length} delay={180} /></strong></div></div>
      </div>
      <section className="rp-section" aria-label="لوحة متابعة الطلبات">
        <div className="rp-board">
          {columns.map(column => (
            <div key={column.status} className="rp-board-col">
              <div className="rp-board-head"><strong>{column.title}</strong><span className="rp-num">{grouped[column.status].length}</span><small>{column.hint}</small></div>
              {grouped[column.status].length === 0
                ? <p className="rp-muted rp-board-empty">لا يوجد</p>
                : grouped[column.status].map(request => (
                  <article key={request.id} className="rp-card rp-op-card">
                    <div className="rp-record-head"><span className="rp-num">{request.reference}</span><PanelBadge tone={requestTone(request.status)}>{channelLabels[request.channel]}</PanelBadge></div>
                    <h3>{request.customer_name}</h3>
                    <small className="rp-muted rp-num">{request.phone}{request.area ? " · " + request.area : ""}</small>
                    <ul className="rp-lines">{request.lines.map((line, index) => <li key={index}><span>{line.name}</span><b className="rp-num">× {line.qty}</b></li>)}</ul>
                    <small className="rp-muted">{formatDate(request.created_at, { dateStyle: "medium" })}</small>
                    {editable && (
                      <PanelSelect label="الحالة" value={request.status} onChange={event => setStatus(request, event.target.value as RequestStatus)}>
                        {REQUEST_STATUSES.map(key => <option key={key} value={key}>{requestStatusLabels[key]}</option>)}
                      </PanelSelect>
                    )}
                    <div className="rp-row-actions">
                      <Link className="rp-btn rp-btn-ghost rp-btn-sm" href={"/admin/sales?tab=requests&open=" + request.reference}>التفاصيل</Link>
                      {editable && request.status !== "done" && request.status !== "cancelled" && <Link className="rp-btn rp-btn-soft rp-btn-sm" href={"/admin/sales?tab=requests&open=" + request.reference + "&quote=1"}>عرض سعر</Link>}
                    </div>
                  </article>
                ))}
            </div>
          ))}
        </div>
        {cancelled > 0 && <p className="rp-muted">{"الطلبات الملغاة (" + cancelled + ") لا تظهر في اللوحة."}</p>}
      </section>
      <div className="rp-dash-grid">
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>عروض تحتاج متابعة</h2><p>عروض مُرسلة للعميل تنتهي صلاحيتها خلال ثلاثة أيام أو انتهت.</p></div></div>
          {followUps.length === 0
            ? <p className="rp-muted">لا توجد عروض مُرسلة تنتهي صلاحيتها قريباً.</p>
            : (
              <ul className="rp-lines">
                {followUps.map(quote => (
                  <li key={quote.id}>
                    <span><b className="rp-num">{quote.reference}</b> · {quote.customer_name} · <span className="rp-price rp-num">{money(quoteTotal(quote), currency)}</span></span>
                    <span className="rp-row-actions">
                      <PanelBadge tone={quote.valid_until < today ? "danger" : "warn"}>{quote.valid_until < today ? "انتهت الصلاحية " : "ينتهي " + quote.valid_until}</PanelBadge>
                      <Link className="rp-btn rp-btn-ghost rp-btn-sm" href={"/admin/sales?tab=quotes&open=" + quote.reference}>فتح</Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
        </section>
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>آخر النشاط</h2><p>أحدث ما جرى في اللوحة.</p></div><Link className="rp-btn rp-btn-ghost rp-btn-sm" href="/admin/activity"><History size={15} />السجل الكامل</Link></div>
          {activity.entries.length === 0
            ? <p className="rp-muted">لا توجد عمليات مسجلة بعد.</p>
            : (
              <ul className="rp-lines">
                {activity.entries.slice(0, 6).map(entry => (
                  <li key={entry.id}><span><b>{entry.action}</b> · {entry.summary || entry.actor}</span><small className="rp-muted rp-nowrap">{formatDate(entry.at, { timeStyle: "short" })}</small></li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </>
  )
}
