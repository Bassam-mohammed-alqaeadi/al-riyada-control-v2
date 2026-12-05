"use client"

// Sales: customer requests and price quotes. In the design preview the data is temporary and stays in the browser;
// the backend connection for this section comes after the owner approves the structure.
import { useCallback, useState, type CSSProperties, type FormEvent } from "react"
import Link from "next/link"
import { ClipboardList, Download, FileText, MessageCircle, Plus, Printer, Search, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelDrawer, PanelEmpty, PanelField, PanelForm, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelPager, SortableTh, useTableView } from "@/features/panel/table-ui"
import { formatDate, formatDateLtr } from "@/lib/format"
import { datedName, downloadCsv } from "@/lib/download"
import { printQuote } from "@/lib/print"
import { usePreviewReady } from "@/features/preview/persist"
import { useSettings } from "@/features/settings/store"
import { useAccess } from "@/features/team/store"
import { clearPreviewDemo, loadPreviewDemo } from "@/features/catalog/demo"
import { recordActivity } from "@/features/activity/store"
import { useBusiness } from "../use-business"
import { updateBusiness } from "../preview-store"
import { MAX_LINES, QUOTE_STATUSES, REQUEST_STATUSES, businessIsEmpty, channelLabels, customerKindLabels, money, nextReference, quoteStatusLabels, quoteTotal, requestStatusLabels, validateQuote, validateRequest, whatsappUrl, type Customer, type Quote, type QuoteLine, type QuoteStatus, type RequestChannel, type RequestLine, type RequestStatus, type SaleRequest } from "../model"

type Editor = { kind: "request"; request?: SaleRequest } | { kind: "request-details"; request: SaleRequest } | { kind: "quote"; quote?: Quote; from?: SaleRequest } | { kind: "quote-details"; quote: Quote }
const requestTone = (status: RequestStatus) => status === "new" ? "gold" : status === "reviewing" ? "info" : status === "quoted" ? "warn" : status === "done" ? "success" : "neutral"
const quoteTone = (status: QuoteStatus) => status === "draft" ? "warn" : status === "sent" ? "info" : status === "approved" ? "success" : "danger"
const shortDate = (value: string) => Number.isNaN(Date.parse(value)) ? "—" : formatDate(value, { dateStyle: "medium" })
// The date column is a left-to-right numeric cell, so it uses the variant without right-to-left marks.
const shortDateLtr = (value: string) => Number.isNaN(Date.parse(value)) ? "—" : formatDateLtr(value, { dateStyle: "medium" })

export function NoAccess({ title }: { title: string }) {
  return <PanelEmpty icon={<ClipboardList size={30} />} title={"لا تملك صلاحية الوصول إلى «" + title + "»"} description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
}

export function SalesPage({ tab, open, quote }: { tab: "requests" | "quotes"; open?: string; quote?: boolean }) {
  // A link from the operations board names the record to open; the screen starts once the stored data is loaded.
  const ready = usePreviewReady()
  if (!ready) return <p role="status" className="rp-muted">جاري تحميل البيانات…</p>
  return <SalesWorkspace key={tab + ":" + (open ?? "") + ":" + (quote ? "1" : "0")} tab={tab} reference={open} newQuote={quote} />
}

function SalesWorkspace({ tab, reference, newQuote }: { tab: "requests" | "quotes"; reference?: string; newQuote?: boolean }) {
  const { toast } = usePanel()
  const access = useAccess("sales")
  const settings = useSettings()
  const business = useBusiness()
  const currency = settings.company.currency
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [editor, setEditor] = useState<Editor | null>(() => {
    if (!reference) return null
    const request = business.requests.find(entry => entry.reference === reference)
    if (request) return newQuote ? { kind: "quote", from: request } : { kind: "request-details", request }
    const found = business.quotes.find(entry => entry.reference === reference)
    return found ? { kind: "quote-details", quote: found } : null
  })
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const term = search.trim().toLowerCase()
  const requests = business.requests.filter(request => (!status || request.status === status) && (!term || [request.reference, request.customer_name, request.phone, ...request.lines.map(line => line.name)].some(value => value.toLowerCase().includes(term))))
  const quotes = business.quotes.filter(quote => (!status || quote.status === status) && (!term || [quote.reference, quote.customer_name, quote.phone, ...quote.lines.map(line => line.description)].some(value => value.toLowerCase().includes(term))))
  // What each sortable column compares: text as text, counts and totals as numbers, a status by its place in the workflow.
  const requestValue = useCallback((request: SaleRequest, key: string) => key === "reference" ? request.reference : key === "customer" ? request.customer_name : key === "channel" ? channelLabels[request.channel] : key === "items" ? request.lines.length : key === "status" ? REQUEST_STATUSES.indexOf(request.status) : key === "date" ? request.created_at : "", [])
  const quoteValue = useCallback((quote: Quote, key: string) => key === "reference" ? quote.reference : key === "customer" ? quote.customer_name : key === "lines" ? quote.lines.length : key === "total" ? quoteTotal(quote) : key === "status" ? QUOTE_STATUSES.indexOf(quote.status) : key === "valid" ? quote.valid_until : "", [])
  const requestView = useTableView(requests, requestValue, tab + ":" + status + ":" + term)
  const quoteView = useTableView(quotes, quoteValue, tab + ":" + status + ":" + term)
  if (access === "none") return <NoAccess title="المبيعات" />
  const editable = access === "edit"
  const company = settings.company.name
  const counts = {
    newRequests: business.requests.filter(request => request.status === "new").length,
    reviewing: business.requests.filter(request => request.status === "reviewing").length,
    draftQuotes: business.quotes.filter(quote => quote.status === "draft").length,
    approvedQuotes: business.quotes.filter(quote => quote.status === "approved").length,
  }
  function open(next: Editor) { setNotice(null); setConfirmDelete(false); setEditor(next) }
  function saveRequest(input: Omit<SaleRequest, "id" | "reference" | "created_at">, existing?: SaleRequest) {
    const issue = validateRequest(input)
    if (issue) { setNotice(issue); return }
    updateBusiness(current => ({
      ...current,
      requests: existing
        ? current.requests.map(request => request.id === existing.id ? { ...request, ...input } : request)
        : [{ ...input, id: crypto.randomUUID(), reference: nextReference("RQ", current.requests), created_at: new Date().toISOString() }, ...current.requests],
    }))
    setEditor(null)
    recordActivity("sales", existing ? "تعديل طلب" : "تسجيل طلب", (existing ? existing.reference : "طلب جديد") + " — " + input.customer_name)
    toast("success", existing ? "تم تحديث الطلب." : "تم تسجيل الطلب برقم مرجعي جديد.")
  }
  function saveQuote(input: Omit<Quote, "id" | "reference" | "created_at">, existing?: Quote, from?: SaleRequest) {
    const issue = validateQuote(input)
    if (issue) { setNotice(issue); return }
    updateBusiness(current => ({
      ...current,
      quotes: existing
        ? current.quotes.map(quote => quote.id === existing.id ? { ...quote, ...input } : quote)
        : [{ ...input, id: crypto.randomUUID(), reference: nextReference("QT", current.quotes), created_at: new Date().toISOString() }, ...current.quotes],
      requests: from && input.status !== "draft" ? current.requests.map(request => request.id === from.id && request.status !== "done" && request.status !== "cancelled" ? { ...request, status: "quoted" } : request) : current.requests,
    }))
    setEditor(null)
    recordActivity("sales", existing ? "تعديل عرض سعر" : "إنشاء عرض سعر", (existing ? existing.reference : "عرض جديد") + " — " + input.customer_name)
    toast("success", existing ? "تم تحديث عرض السعر." : "تم إنشاء عرض السعر.")
  }
  function setRequestStatus(request: SaleRequest, next: RequestStatus) {
    updateBusiness(current => ({ ...current, requests: current.requests.map(entry => entry.id === request.id ? { ...entry, status: next } : entry) }))
    setEditor({ kind: "request-details", request: { ...request, status: next } })
    recordActivity("sales", "تغيير حالة طلب", request.reference + ": " + requestStatusLabels[request.status] + " ← " + requestStatusLabels[next])
    toast("success", "تم تحديث حالة الطلب.")
  }
  function setQuoteStatus(quote: Quote, next: QuoteStatus) {
    updateBusiness(current => ({ ...current, quotes: current.quotes.map(entry => entry.id === quote.id ? { ...entry, status: next } : entry) }))
    setEditor({ kind: "quote-details", quote: { ...quote, status: next } })
    recordActivity("sales", "تغيير حالة عرض سعر", quote.reference + ": " + quoteStatusLabels[quote.status] + " ← " + quoteStatusLabels[next])
    toast("success", "تم تحديث حالة عرض السعر.")
  }
  function removeRequest(request: SaleRequest) {
    updateBusiness(current => ({ ...current, requests: current.requests.filter(entry => entry.id !== request.id), quotes: current.quotes.map(quote => quote.request_id === request.id ? { ...quote, request_id: null } : quote) }))
    setEditor(null)
    recordActivity("sales", "حذف طلب", request.reference + " — " + request.customer_name)
    toast("info", "تم حذف الطلب " + request.reference + ".")
  }
  function removeQuote(quote: Quote) {
    updateBusiness(current => ({ ...current, quotes: current.quotes.filter(entry => entry.id !== quote.id) }))
    setEditor(null)
    recordActivity("sales", "حذف عرض سعر", quote.reference + " — " + quote.customer_name)
    toast("info", "تم حذف عرض السعر " + quote.reference + ".")
  }
  function exportCsv() {
    if (tab === "requests") {
      downloadCsv(datedName("requests", "csv"), ["المرجع", "العميل", "الهاتف", "المصدر", "المنطقة", "العناصر", "الحالة", "التاريخ", "ملاحظات"], requests.map(request => [
        request.reference, request.customer_name, request.phone, channelLabels[request.channel], request.area,
        request.lines.map(line => line.name + " × " + line.qty).join(" | "), requestStatusLabels[request.status], shortDate(request.created_at), request.notes,
      ]))
      recordActivity("sales", "تصدير CSV", "الطلبات — " + requests.length + " سجل")
    } else {
      downloadCsv(datedName("quotes", "csv"), ["المرجع", "العميل", "الهاتف", "البنود", "الإجمالي", "العملة", "الحالة", "صالح حتى", "التاريخ", "ملاحظات"], quotes.map(quote => [
        quote.reference, quote.customer_name, quote.phone,
        quote.lines.map(line => line.description + " × " + line.qty + " @ " + line.unit_price).join(" | "), quoteTotal(quote), currency, quoteStatusLabels[quote.status], quote.valid_until, shortDate(quote.created_at), quote.notes,
      ]))
      recordActivity("sales", "تصدير CSV", "عروض الأسعار — " + quotes.length + " سجل")
    }
    toast("success", "تم تجهيز ملف CSV لعدد " + (tab === "requests" ? requests.length : quotes.length) + " سجل.")
  }
  function print(quote: Quote) {
    const opened = printQuote({
      company: settings.company,
      reference: quote.reference,
      customer: quote.customer_name,
      phone: quote.phone,
      issuedOn: shortDate(new Date().toISOString()),
      validUntil: quote.valid_until,
      notes: quote.notes,
      lines: quote.lines.map(line => ({ description: line.description, qty: line.qty, unitPrice: money(line.unit_price, currency), total: money(Number(line.unit_price) * line.qty, currency) })),
      total: money(quoteTotal(quote), currency),
    })
    if (!opened) { toast("danger", "تعذر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة."); return }
    recordActivity("sales", "طباعة عرض سعر", quote.reference + " — " + quote.customer_name)
  }
  const requestMessage = (request: SaleRequest) => "مرحباً " + request.customer_name + "، بخصوص طلبكم رقم " + request.reference + " لدى " + company + "، نود متابعة التفاصيل."
  const quoteMessage = (quote: Quote) => "مرحباً " + quote.customer_name + "، نرسل لكم عرض السعر رقم " + quote.reference + " من " + company + ". الإجمالي: " + money(quoteTotal(quote), currency) + (quote.valid_until ? ". صالح حتى " + quote.valid_until : "") + "."
  const liveRequest = editor && "request" in editor && editor.request ? business.requests.find(request => request.id === editor.request!.id) ?? editor.request : undefined
  const liveQuote = editor && "quote" in editor && editor.quote ? business.quotes.find(quote => quote.id === editor.quote!.id) ?? editor.quote : undefined

  return (
    <>
      <div className="rp-page-head">
        <div><h1>المبيعات</h1><p>طلبات العملاء وعروض الأسعار ومتابعة حالتها حتى الإغلاق.</p></div>
        {editable && (
          <div className="rp-page-actions">
            <PanelButton variant="ghost" onClick={() => open({ kind: "quote" })}><FileText size={16} />عرض سعر جديد</PanelButton>
            <PanelButton onClick={() => open({ kind: "request" })}><Plus size={16} />تسجيل طلب</PanelButton>
          </div>
        )}
      </div>
      <PanelNote
        tone="gold"
        title="معاينة تفاعلية"
        action={businessIsEmpty(business)
          ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
          : <PanelButton size="sm" variant="ghost" onClick={clearPreviewDemo}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
      >بيانات هذا القسم محفوظة في هذا المتصفح ولا تُرسل إلى أي خادم. جرّب تسجيل طلب وإنشاء عرض سعر وتغيير الحالات.</PanelNote>
      <div className="rp-minis">
        <div className="rp-card rp-mini"><span><ClipboardList size={20} /></span><div><small>طلبات جديدة</small><strong className="rp-num">{counts.newRequests}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-info-soft)", "--rp-mini-ink": "var(--rp-info)" } as CSSProperties}><span><Search size={20} /></span><div><small>قيد المراجعة</small><strong className="rp-num">{counts.reviewing}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-warn-soft)", "--rp-mini-ink": "var(--rp-warn)" } as CSSProperties}><span><FileText size={20} /></span><div><small>عروض لم تُرسل</small><strong className="rp-num">{counts.draftQuotes}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-success-soft)", "--rp-mini-ink": "var(--rp-success)" } as CSSProperties}><span><MessageCircle size={20} /></span><div><small>عروض معتمدة</small><strong className="rp-num">{counts.approvedQuotes}</strong></div></div>
      </div>
      <nav className="rp-tabs" aria-label="أقسام المبيعات">
        <Link href="/admin/sales?tab=requests" aria-current={tab === "requests" ? "page" : undefined}>الطلبات<b className="rp-num">{business.requests.length}</b></Link>
        <Link href="/admin/sales?tab=quotes" aria-current={tab === "quotes" ? "page" : undefined}>عروض الأسعار<b className="rp-num">{business.quotes.length}</b></Link>
      </nav>
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-toolbar">
          <label className="rp-search">
            <Search size={17} aria-hidden="true" />
            <input value={search} maxLength={100} onChange={event => setSearch(event.target.value)} placeholder={tab === "requests" ? "ابحث برقم الطلب أو اسم العميل أو العنصر" : "ابحث برقم العرض أو اسم العميل أو البند"} aria-label="البحث" />
          </label>
          <select className="rp-select" aria-label="تصفية بالحالة" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">كل الحالات</option>
            {tab === "requests" ? REQUEST_STATUSES.map(key => <option key={key} value={key}>{requestStatusLabels[key]}</option>) : QUOTE_STATUSES.map(key => <option key={key} value={key}>{quoteStatusLabels[key]}</option>)}
          </select>
          {(search || status) && <PanelButton variant="ghost" onClick={() => { setSearch(""); setStatus("") }}>مسح</PanelButton>}
          {(tab === "requests" ? requests.length : quotes.length) > 0 && <PanelButton variant="ghost" onClick={exportCsv}><Download size={16} />تصدير CSV</PanelButton>}
        </div>
        {tab === "requests"
          ? requests.length === 0
            ? <PanelEmpty icon={<ClipboardList size={30} />} title={business.requests.length ? "لا توجد طلبات مطابقة" : "لا توجد طلبات بعد"} description={business.requests.length ? "جرّب تعديل البحث أو التصفية." : "سجّل أول طلب، أو انتظر وصول الطلبات من الموقع الإلكتروني عند إطلاقه."} action={editable && !business.requests.length ? <PanelButton onClick={() => open({ kind: "request" })}><Plus size={16} />تسجيل طلب</PanelButton> : undefined} />
            : (
              <>
              <div className="rp-table-wrap rp-only-wide">
                <table className="rp-table">
                  <caption className="rp-sr">طلبات العملاء</caption>
                  <thead><tr><SortableTh label="المرجع" sortKey="reference" sort={requestView.sort} onToggle={requestView.toggle} numeric /><SortableTh label="العميل" sortKey="customer" sort={requestView.sort} onToggle={requestView.toggle} /><SortableTh label="المصدر" sortKey="channel" sort={requestView.sort} onToggle={requestView.toggle} /><SortableTh label="العناصر" sortKey="items" sort={requestView.sort} onToggle={requestView.toggle} /><SortableTh label="الحالة" sortKey="status" sort={requestView.sort} onToggle={requestView.toggle} /><SortableTh label="التاريخ" sortKey="date" sort={requestView.sort} onToggle={requestView.toggle} numeric /><th><span className="rp-sr">الإجراءات</span></th></tr></thead>
                  <tbody>
                    {requestView.rows.map(request => (
                      <tr key={request.id}>
                        <td className="rp-num">{request.reference}</td>
                        <td><div className="rp-cell-main"><div><strong>{request.customer_name}</strong><small className="rp-num">{request.phone}</small></div></div></td>
                        <td>{channelLabels[request.channel]}</td>
                        <td>{request.lines.length === 1 ? request.lines[0].name + " × " + request.lines[0].qty : request.lines.length + " عناصر"}</td>
                        <td><PanelBadge tone={requestTone(request.status)}>{requestStatusLabels[request.status]}</PanelBadge></td>
                        <td className="rp-num">{shortDateLtr(request.created_at)}</td>
                        <td>
                          <div className="rp-row-actions">
                            <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "request-details", request })}>عرض</PanelButton>
                            {editable && <PanelButton size="sm" variant="soft" onClick={() => open({ kind: "quote", from: request })}>عرض سعر</PanelButton>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rp-only-narrow">
                {requestView.rows.map(request => (
                  <article key={request.id} className="rp-card rp-record rp-record--plain">
                    <div className="rp-record-body">
                      <div className="rp-record-head"><span className="rp-num">{request.reference}</span><PanelBadge tone={requestTone(request.status)}>{requestStatusLabels[request.status]}</PanelBadge></div>
                      <h3>{request.customer_name}</h3>
                      <dl className="rp-record-meta">
                        <div><dt>الهاتف</dt><dd className="rp-num">{request.phone}</dd></div>
                        <div><dt>المصدر</dt><dd>{channelLabels[request.channel]}</dd></div>
                        <div><dt>العناصر</dt><dd>{request.lines.length === 1 ? request.lines[0].name + " × " + request.lines[0].qty : request.lines.length + " عناصر"}</dd></div>
                        <div><dt>التاريخ</dt><dd>{shortDate(request.created_at)}</dd></div>
                      </dl>
                      <div className="rp-record-foot">
                        <div className="rp-row-actions">
                          <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "request-details", request })}>عرض</PanelButton>
                          {editable && <PanelButton size="sm" variant="soft" onClick={() => open({ kind: "quote", from: request })}>عرض سعر</PanelButton>}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <PanelPager view={requestView} onPage={requestView.setPage} onSize={requestView.setSize} />
              </>
            )
          : quotes.length === 0
            ? <PanelEmpty icon={<FileText size={30} />} title={business.quotes.length ? "لا توجد عروض مطابقة" : "لا توجد عروض أسعار بعد"} description={business.quotes.length ? "جرّب تعديل البحث أو التصفية." : "أنشئ عرض سعر من طلب قائم، أو مباشرة لعميل جديد."} action={editable && !business.quotes.length ? <PanelButton onClick={() => open({ kind: "quote" })}><Plus size={16} />عرض سعر جديد</PanelButton> : undefined} />
            : (
              <>
              <div className="rp-table-wrap rp-only-wide">
                <table className="rp-table">
                  <caption className="rp-sr">عروض الأسعار</caption>
                  <thead><tr><SortableTh label="المرجع" sortKey="reference" sort={quoteView.sort} onToggle={quoteView.toggle} numeric /><SortableTh label="العميل" sortKey="customer" sort={quoteView.sort} onToggle={quoteView.toggle} /><SortableTh label="البنود" sortKey="lines" sort={quoteView.sort} onToggle={quoteView.toggle} /><SortableTh label="الإجمالي" sortKey="total" sort={quoteView.sort} onToggle={quoteView.toggle} numeric /><SortableTh label="الحالة" sortKey="status" sort={quoteView.sort} onToggle={quoteView.toggle} /><SortableTh label="صالح حتى" sortKey="valid" sort={quoteView.sort} onToggle={quoteView.toggle} numeric /><th><span className="rp-sr">الإجراءات</span></th></tr></thead>
                  <tbody>
                    {quoteView.rows.map(quote => (
                      <tr key={quote.id}>
                        <td className="rp-num">{quote.reference}</td>
                        <td><div className="rp-cell-main"><div><strong>{quote.customer_name}</strong><small className="rp-num">{quote.phone}</small></div></div></td>
                        <td>{quote.lines.length === 1 ? quote.lines[0].description : quote.lines.length + " بنود"}</td>
                        <td className="rp-num"><span className="rp-price rp-num">{money(quoteTotal(quote), currency)}</span></td>
                        <td><PanelBadge tone={quoteTone(quote.status)}>{quoteStatusLabels[quote.status]}</PanelBadge></td>
                        <td className="rp-num">{quote.valid_until || "—"}</td>
                        <td>
                          <div className="rp-row-actions">
                            <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "quote-details", quote })}>عرض</PanelButton>
                            {editable && <PanelButton size="sm" variant="soft" onClick={() => open({ kind: "quote", quote })}>تعديل</PanelButton>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rp-only-narrow">
                {quoteView.rows.map(quote => (
                  <article key={quote.id} className="rp-card rp-record rp-record--plain">
                    <div className="rp-record-body">
                      <div className="rp-record-head"><span className="rp-num">{quote.reference}</span><PanelBadge tone={quoteTone(quote.status)}>{quoteStatusLabels[quote.status]}</PanelBadge></div>
                      <h3>{quote.customer_name}</h3>
                      <dl className="rp-record-meta">
                        <div><dt>الهاتف</dt><dd className="rp-num">{quote.phone}</dd></div>
                        <div><dt>الإجمالي</dt><dd><span className="rp-price rp-num">{money(quoteTotal(quote), currency)}</span></dd></div>
                        <div><dt>البنود</dt><dd>{quote.lines.length === 1 ? quote.lines[0].description : quote.lines.length + " بنود"}</dd></div>
                        <div><dt>صالح حتى</dt><dd>{quote.valid_until || "—"}</dd></div>
                      </dl>
                      <div className="rp-record-foot">
                        <div className="rp-row-actions">
                          <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "quote-details", quote })}>عرض</PanelButton>
                          {editable && <PanelButton size="sm" variant="soft" onClick={() => open({ kind: "quote", quote })}>تعديل</PanelButton>}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <PanelPager view={quoteView} onPage={quoteView.setPage} onSize={quoteView.setSize} />
              </>
            )}
      </section>
      <PanelDrawer
        open={!!editor}
        title={editor?.kind === "request" ? (editor.request ? "تعديل الطلب" : "تسجيل طلب") : editor?.kind === "quote" ? (editor.quote ? "تعديل عرض السعر" : "عرض سعر جديد") : editor?.kind === "request-details" ? "تفاصيل الطلب" : "تفاصيل عرض السعر"}
        subtitle="المبيعات"
        onClose={() => setEditor(null)}
        footer={editor && (
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setEditor(null)}>{editor.kind === "request" || editor.kind === "quote" ? "إلغاء" : "إغلاق"}</PanelButton>
            {editor.kind === "request" && <PanelButton type="submit" form="request-form">حفظ الطلب</PanelButton>}
            {editor.kind === "quote" && <PanelButton type="submit" form="quote-form">حفظ عرض السعر</PanelButton>}
          </>
        )}
      >
        {notice && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setNotice(null)}>إخفاء</PanelButton>}>{notice}</PanelNote>}
        {editor?.kind === "request" && <RequestForm key={editor.request?.id ?? "new"} request={editor.request} customers={business.customers} onSave={input => saveRequest(input, editor.request)} />}
        {editor?.kind === "quote" && <QuoteForm key={editor.quote?.id ?? editor.from?.id ?? "new"} quote={editor.quote} from={editor.from} currency={currency} onSave={input => saveQuote(input, editor.quote, editor.from)} />}
        {editor?.kind === "request-details" && liveRequest && (
          <>
            <section className="rp-section">
              <div className="rp-card-head">
                <div><h3>{liveRequest.customer_name}</h3><p className="rp-num">{liveRequest.phone}</p></div>
                <PanelBadge tone={requestTone(liveRequest.status)}>{requestStatusLabels[liveRequest.status]}</PanelBadge>
              </div>
              <dl className="rp-dl">
                <div><dt>رقم الطلب</dt><dd className="rp-num">{liveRequest.reference}</dd></div>
                <div><dt>المصدر</dt><dd>{channelLabels[liveRequest.channel]}</dd></div>
                <div><dt>المنطقة</dt><dd>{liveRequest.area || "—"}</dd></div>
                <div><dt>تاريخ الطلب</dt><dd>{shortDate(liveRequest.created_at)}</dd></div>
              </dl>
              <ul className="rp-lines">
                {liveRequest.lines.map((line, index) => <li key={index}><span>{line.name}</span><b className="rp-num">× {line.qty}</b></li>)}
              </ul>
              {liveRequest.notes && <p className="rp-muted">{liveRequest.notes}</p>}
            </section>
            {editable && (
              <section className="rp-section">
                <h3>متابعة الطلب</h3>
                <PanelSelect label="الحالة" value={liveRequest.status} onChange={event => setRequestStatus(liveRequest, event.target.value as RequestStatus)}>
                  {REQUEST_STATUSES.map(key => <option key={key} value={key}>{requestStatusLabels[key]}</option>)}
                </PanelSelect>
                <div className="rp-row-actions rp-row-actions--start">
                  <PanelButton onClick={() => open({ kind: "quote", from: liveRequest })}><FileText size={16} />إنشاء عرض سعر</PanelButton>
                  {whatsappUrl(liveRequest.phone, requestMessage(liveRequest)) && <a className="rp-btn rp-btn-soft" href={whatsappUrl(liveRequest.phone, requestMessage(liveRequest))!} target="_blank" rel="noreferrer noopener"><MessageCircle size={16} />تواصل عبر واتساب</a>}
                  <PanelButton variant="ghost" onClick={() => open({ kind: "request", request: liveRequest })}>تعديل</PanelButton>
                </div>
                {confirmDelete
                  ? <div className="rp-cat-confirm"><p>هل تريد حذف الطلب {liveRequest.reference}؟</p><div className="rp-row-actions"><PanelButton size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={() => removeRequest(liveRequest)}>حذف الطلب</PanelButton></div></div>
                  : <PanelButton size="sm" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} />حذف الطلب</PanelButton>}
              </section>
            )}
            {business.quotes.some(quote => quote.request_id === liveRequest.id) && (
              <section className="rp-section">
                <h3>عروض الأسعار المرتبطة</h3>
                <ul className="rp-lines">
                  {business.quotes.filter(quote => quote.request_id === liveRequest.id).map(quote => (
                    <li key={quote.id}>
                      <span><b className="rp-num">{quote.reference}</b> · {quoteStatusLabels[quote.status]}</span>
                      <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "quote-details", quote })}>عرض</PanelButton>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        {editor?.kind === "quote-details" && liveQuote && (
          <>
            <section className="rp-section">
              <div className="rp-card-head">
                <div><h3>{liveQuote.customer_name}</h3><p className="rp-num">{liveQuote.phone}</p></div>
                <PanelBadge tone={quoteTone(liveQuote.status)}>{quoteStatusLabels[liveQuote.status]}</PanelBadge>
              </div>
              <dl className="rp-dl">
                <div><dt>رقم العرض</dt><dd className="rp-num">{liveQuote.reference}</dd></div>
                <div><dt>صالح حتى</dt><dd>{liveQuote.valid_until || "—"}</dd></div>
              </dl>
              <table className="rp-table rp-table--compact">
                <thead><tr><th>البند</th><th className="rp-num">الكمية</th><th className="rp-num">سعر الوحدة</th><th className="rp-num">الإجمالي</th></tr></thead>
                <tbody>
                  {liveQuote.lines.map((line, index) => (
                    <tr key={index}><td>{line.description}</td><td className="rp-num">{line.qty}</td><td className="rp-num">{money(line.unit_price, currency)}</td><td className="rp-num">{money(Number(line.unit_price) * line.qty, currency)}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="rp-total"><span>الإجمالي</span><strong className="rp-num">{money(quoteTotal(liveQuote), currency)}</strong></p>
              {liveQuote.notes && <p className="rp-muted">{liveQuote.notes}</p>}
              <div className="rp-row-actions rp-row-actions--start">
                <PanelButton variant="ghost" onClick={() => print(liveQuote)}><Printer size={16} />طباعة</PanelButton>
              </div>
            </section>
            {editable && (
              <section className="rp-section">
                <h3>متابعة العرض</h3>
                <PanelSelect label="الحالة" value={liveQuote.status} onChange={event => setQuoteStatus(liveQuote, event.target.value as QuoteStatus)}>
                  {QUOTE_STATUSES.map(key => <option key={key} value={key}>{quoteStatusLabels[key]}</option>)}
                </PanelSelect>
                <div className="rp-row-actions rp-row-actions--start">
                  {whatsappUrl(liveQuote.phone, quoteMessage(liveQuote)) && <a className="rp-btn rp-btn-soft" href={whatsappUrl(liveQuote.phone, quoteMessage(liveQuote))!} target="_blank" rel="noreferrer noopener"><MessageCircle size={16} />إرسال عبر واتساب</a>}
                  <PanelButton variant="ghost" onClick={() => open({ kind: "quote", quote: liveQuote })}>تعديل</PanelButton>
                </div>
                {confirmDelete
                  ? <div className="rp-cat-confirm"><p>هل تريد حذف عرض السعر {liveQuote.reference}؟</p><div className="rp-row-actions"><PanelButton size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={() => removeQuote(liveQuote)}>حذف العرض</PanelButton></div></div>
                  : <PanelButton size="sm" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} />حذف العرض</PanelButton>}
              </section>
            )}
          </>
        )}
      </PanelDrawer>
    </>
  )
}

function RequestForm({ request, customers, onSave }: { request?: SaleRequest; customers: Customer[]; onSave: (input: Omit<SaleRequest, "id" | "reference" | "created_at">) => void }) {
  const [customerId, setCustomerId] = useState(request?.customer_id ?? "")
  const [name, setName] = useState(request?.customer_name ?? "")
  const [phone, setPhone] = useState(request?.phone ?? "")
  const [area, setArea] = useState(request?.area ?? "")
  const [channel, setChannel] = useState<RequestChannel>(request?.channel ?? "phone")
  const [status, setStatus] = useState<RequestStatus>(request?.status ?? "new")
  const [notes, setNotes] = useState(request?.notes ?? "")
  const [lines, setLines] = useState<RequestLine[]>(request?.lines ?? [{ name: "", qty: 1 }])
  function pickCustomer(id: string) {
    setCustomerId(id)
    const customer = customers.find(entry => entry.id === id)
    if (customer) { setName(customer.name); setPhone(customer.phone); setArea(customer.area) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ customer_id: customerId || null, customer_name: name.trim(), phone: phone.trim(), channel, area: area.trim(), lines: lines.map(line => ({ name: line.name.trim(), qty: line.qty })), notes: notes.trim(), status })
  }
  return (
    <PanelForm id="request-form" className="rp-form-stack" onSubmit={submit}>
      <section className="rp-section">
        <h3>العميل</h3>
        <PanelSelect label="عميل مسجل (اختياري)" value={customerId} onChange={event => pickCustomer(event.target.value)}>
          <option value="">عميل جديد</option>
          {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customerKindLabels[customer.kind]}</option>)}
        </PanelSelect>
        <div className="rp-form-grid">
          <PanelField label="اسم العميل" value={name} required maxLength={160} onChange={event => setName(event.target.value)} />
          <PanelField label="رقم الهاتف مع رمز الدولة" value={phone} required maxLength={30} dir="ltr" placeholder="+967 7xx xxx xxx" onChange={event => setPhone(event.target.value)} />
          <PanelSelect label="مصدر الطلب" value={channel} onChange={event => setChannel(event.target.value as RequestChannel)}>
            {(Object.keys(channelLabels) as RequestChannel[]).map(key => <option key={key} value={key}>{channelLabels[key]}</option>)}
          </PanelSelect>
          <PanelField label="المنطقة" value={area} maxLength={120} onChange={event => setArea(event.target.value)} />
        </div>
      </section>
      <section className="rp-section">
        <h3>العناصر المطلوبة</h3>
        {lines.map((line, index) => (
          <div key={index} className="rp-line-row">
            <PanelField label={"العنصر " + (index + 1)} value={line.name} required maxLength={160} onChange={event => setLines(current => current.map((entry, position) => position === index ? { ...entry, name: event.target.value } : entry))} />
            <PanelField label="الكمية" type="number" min={1} max={100000} step={1} value={line.qty} required onChange={event => setLines(current => current.map((entry, position) => position === index ? { ...entry, qty: event.target.value === "" ? 0 : event.target.valueAsNumber } : entry))} />
            <PanelButton variant="ghost" icon aria-label={"حذف العنصر " + (index + 1)} disabled={lines.length === 1} onClick={() => setLines(current => current.filter((_, position) => position !== index))}><Trash2 size={16} /></PanelButton>
          </div>
        ))}
        <div><PanelButton size="sm" variant="ghost" disabled={lines.length >= MAX_LINES} onClick={() => setLines(current => [...current, { name: "", qty: 1 }])}><Plus size={16} />إضافة عنصر</PanelButton></div>
      </section>
      <section className="rp-section">
        <h3>الحالة والملاحظات</h3>
        <PanelSelect label="حالة الطلب" value={status} onChange={event => setStatus(event.target.value as RequestStatus)}>
          {REQUEST_STATUSES.map(key => <option key={key} value={key}>{requestStatusLabels[key]}</option>)}
        </PanelSelect>
        <PanelTextarea label="ملاحظات (اختياري)" value={notes} maxLength={1000} onChange={event => setNotes(event.target.value)} />
      </section>
    </PanelForm>
  )
}

function QuoteForm({ quote, from, currency, onSave }: { quote?: Quote; from?: SaleRequest; currency: string; onSave: (input: Omit<Quote, "id" | "reference" | "created_at">) => void }) {
  const [name, setName] = useState(quote?.customer_name ?? from?.customer_name ?? "")
  const [phone, setPhone] = useState(quote?.phone ?? from?.phone ?? "")
  const [status, setStatus] = useState<QuoteStatus>(quote?.status ?? "draft")
  const [validUntil, setValidUntil] = useState(quote?.valid_until ?? "")
  const [notes, setNotes] = useState(quote?.notes ?? "")
  const [lines, setLines] = useState<QuoteLine[]>(quote?.lines ?? from?.lines.map(line => ({ description: line.name, qty: line.qty, unit_price: "" })) ?? [{ description: "", qty: 1, unit_price: "" }])
  const total = quoteTotal({ lines: lines.map(line => ({ ...line, unit_price: /^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(line.unit_price) ? line.unit_price : "0" })) })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ request_id: quote?.request_id ?? from?.id ?? null, customer_id: quote?.customer_id ?? from?.customer_id ?? null, customer_name: name.trim(), phone: phone.trim(), lines: lines.map(line => ({ description: line.description.trim(), qty: line.qty, unit_price: line.unit_price.trim() })), status, valid_until: validUntil, notes: notes.trim() })
  }
  return (
    <PanelForm id="quote-form" className="rp-form-stack" onSubmit={submit}>
      <section className="rp-section">
        <h3>العميل</h3>
        <div className="rp-form-grid">
          <PanelField label="اسم العميل" value={name} required maxLength={160} onChange={event => setName(event.target.value)} />
          <PanelField label="رقم الهاتف مع رمز الدولة" value={phone} required maxLength={30} dir="ltr" placeholder="+967 7xx xxx xxx" onChange={event => setPhone(event.target.value)} />
        </div>
        {from && <p className="rp-muted">مرتبط بالطلب <b className="rp-num">{from.reference}</b>. عند حفظ العرض بحالة غير المسودة تتحول حالة الطلب إلى «{requestStatusLabels.quoted}».</p>}
      </section>
      <section className="rp-section">
        <h3>البنود</h3>
        {lines.map((line, index) => (
          <div key={index} className="rp-line-row rp-line-row--quote">
            <PanelField label={"البند " + (index + 1)} value={line.description} required maxLength={200} onChange={event => setLines(current => current.map((entry, position) => position === index ? { ...entry, description: event.target.value } : entry))} />
            <PanelField label="الكمية" type="number" min={1} max={100000} step={1} value={line.qty} required onChange={event => setLines(current => current.map((entry, position) => position === index ? { ...entry, qty: event.target.value === "" ? 0 : event.target.valueAsNumber } : entry))} />
            <PanelField label={"سعر الوحدة (" + currency + ")"} value={line.unit_price} required inputMode="decimal" dir="ltr" onChange={event => setLines(current => current.map((entry, position) => position === index ? { ...entry, unit_price: event.target.value } : entry))} />
            <PanelButton variant="ghost" icon aria-label={"حذف البند " + (index + 1)} disabled={lines.length === 1} onClick={() => setLines(current => current.filter((_, position) => position !== index))}><Trash2 size={16} /></PanelButton>
          </div>
        ))}
        <div><PanelButton size="sm" variant="ghost" disabled={lines.length >= MAX_LINES} onClick={() => setLines(current => [...current, { description: "", qty: 1, unit_price: "" }])}><Plus size={16} />إضافة بند</PanelButton></div>
        <p className="rp-total"><span>الإجمالي</span><strong className="rp-num">{money(total, currency)}</strong></p>
      </section>
      <section className="rp-section">
        <h3>الصلاحية والحالة</h3>
        <div className="rp-form-grid">
          <PanelField label="صالح حتى (اختياري)" type="date" value={validUntil} onChange={event => setValidUntil(event.target.value)} />
          <PanelSelect label="حالة العرض" value={status} onChange={event => setStatus(event.target.value as QuoteStatus)}>
            {QUOTE_STATUSES.map(key => <option key={key} value={key}>{quoteStatusLabels[key]}</option>)}
          </PanelSelect>
        </div>
        <PanelTextarea label="ملاحظات (اختياري)" value={notes} maxLength={1000} onChange={event => setNotes(event.target.value)} />
      </section>
    </PanelForm>
  )
}
