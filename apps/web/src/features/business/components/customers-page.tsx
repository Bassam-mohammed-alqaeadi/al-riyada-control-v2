"use client"

// Customers: individuals, companies and government bodies, with their contact details and their requests and quotes.
import { useCallback, useState, type CSSProperties, type FormEvent } from "react"
import { Building2, Download, Landmark, Plus, Search, Trash2, User } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelModal, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelPager, useTableView } from "@/features/panel/table-ui"
import { PanelColumnMenu, useColumns, type PanelColumn } from "@/features/panel/columns"
import { PanelTable } from "@/features/panel/data-table"
import { PanelSide, PanelSplit } from "@/features/panel/side"
import { PanelCount } from "@/features/panel/motion"
import { useAccess } from "@/features/team/store"
import { NoAccess } from "./sales-page"
import { clearPreviewDemo, loadPreviewDemo } from "@/features/catalog/demo"
import { recordActivity } from "@/features/activity/store"
import { datedName, downloadCsv } from "@/lib/download"
import { formatDate } from "@/lib/format"
import { useBusiness } from "../use-business"
import { updateBusiness } from "../preview-store"
import { businessIsEmpty, customerKindLabels, quoteStatusLabels, requestStatusLabels, validateCustomer, type Customer, type CustomerKind } from "../model"

type Editor = { kind: "form"; customer?: Customer } | { kind: "details"; customer: Customer }
const kinds: CustomerKind[] = ["individual", "company", "government"]
const kindTone = (kind: CustomerKind) => kind === "government" ? "gold" : kind === "company" ? "info" : undefined

export function CustomersPage({ open: openId }: { open?: string }) {
  const { toast } = usePanel()
  const access = useAccess("customers")
  const business = useBusiness()
  const [search, setSearch] = useState("")
  const [kind, setKind] = useState("")
  // A link from the record search names the customer to open; the drawer opens as soon as the stored data holds him.
  const [editorState, setEditor] = useState<Editor | null>(() => { const found = openId ? business.customers.find(customer => customer.id === openId) : undefined; return found ? { kind: "details", customer: found } : null })
  const [dismissed, setDismissed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const term = search.trim().toLowerCase()
  const customers = business.customers.filter(customer => (!kind || customer.kind === kind) && (!term || [customer.name, customer.phone, customer.area].some(value => value.toLowerCase().includes(term))))
  const requestsOf = (customer: Customer) => business.requests.filter(request => request.customer_id === customer.id)
  const quotesOf = (customer: Customer) => business.quotes.filter(quote => quote.customer_id === customer.id)
  const customerValue = useCallback((customer: Customer, key: string) => {
    if (key === "name") return customer.name
    if (key === "kind") return customerKindLabels[customer.kind]
    if (key === "area") return customer.area
    if (key === "requests") return business.requests.filter(request => request.customer_id === customer.id).length
    if (key === "quotes") return business.quotes.filter(quote => quote.customer_id === customer.id).length
    return ""
  }, [business])
  const view = useTableView(customers, customerValue, kind + ":" + term)
  // The panel beside the list can be widened to the whole width; a form always takes it.
  const [wide, setWide] = useState(false)
  const allColumns: PanelColumn<Customer>[] = [
    { key: "name", label: "العميل", sortable: true, priority: 1, card: "title", render: customer => <div className="rp-cell-main"><div><strong>{customer.name}</strong><small className="rp-num">{customer.phone}</small></div></div> },
    { key: "kind", label: "النوع", sortable: true, priority: 1, card: "badge", render: customer => <PanelBadge tone={kindTone(customer.kind)}>{customerKindLabels[customer.kind]}</PanelBadge> },
    { key: "area", label: "المنطقة", sortable: true, priority: 2, card: "meta", render: customer => customer.area || "—" },
    { key: "requests", label: "الطلبات", numeric: true, sortable: true, priority: 2, card: "meta", render: customer => <span className="rp-num">{requestsOf(customer).length}</span> },
    { key: "quotes", label: "عروض الأسعار", numeric: true, sortable: true, priority: 3, card: "meta", render: customer => <span className="rp-num">{quotesOf(customer).length}</span> },
  ]
  const columns = useColumns("customers", allColumns)
  if (access === "none") return <NoAccess title="العملاء" />
  const editable = access === "edit"
  const countOf = (type: CustomerKind) => business.customers.filter(customer => customer.kind === type).length
  const pending = openId && !editorState && !dismissed ? business.customers.find(customer => customer.id === openId) : undefined
  const editor: Editor | null = editorState ?? (pending ? { kind: "details", customer: pending } : null)
  function open(next: Editor) { setNotice(null); setConfirmDelete(false); setDismissed(true); setEditor(next) }
  function close() { setEditor(null); setDismissed(true) }
  function save(input: Omit<Customer, "id" | "created_at">, existing?: Customer) {
    const issue = validateCustomer(input, business.customers, existing?.id)
    if (issue) { setNotice(issue); return }
    updateBusiness(current => ({
      ...current,
      customers: existing
        ? current.customers.map(customer => customer.id === existing.id ? { ...customer, ...input } : customer)
        : [{ ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...current.customers],
      requests: existing ? current.requests.map(request => request.customer_id === existing.id ? { ...request, customer_name: input.name, phone: input.phone } : request) : current.requests,
      quotes: existing ? current.quotes.map(quote => quote.customer_id === existing.id ? { ...quote, customer_name: input.name, phone: input.phone } : quote) : current.quotes,
    }))
    setEditor(null)
    recordActivity("customers", existing ? "تعديل عميل" : "إضافة عميل", "«" + input.name + "»")
    toast("success", existing ? "تم تحديث بيانات العميل." : "تمت إضافة العميل.")
  }
  function remove(customer: Customer) {
    updateBusiness(current => ({ ...current, customers: current.customers.filter(entry => entry.id !== customer.id), requests: current.requests.map(request => request.customer_id === customer.id ? { ...request, customer_id: null } : request), quotes: current.quotes.map(quote => quote.customer_id === customer.id ? { ...quote, customer_id: null } : quote) }))
    setEditor(null)
    recordActivity("customers", "حذف عميل", "«" + customer.name + "»")
    toast("info", "تم حذف العميل «" + customer.name + "». بقيت طلباته وعروضه بدون ربط بعميل.")
  }
  function exportCsv() {
    downloadCsv(datedName("customers", "csv"), ["الاسم", "النوع", "الهاتف", "المنطقة", "الطلبات", "عروض الأسعار", "تاريخ الإضافة", "ملاحظات"], customers.map(customer => [
      customer.name, customerKindLabels[customer.kind], customer.phone, customer.area, requestsOf(customer).length, quotesOf(customer).length,
      Number.isNaN(Date.parse(customer.created_at)) ? "" : formatDate(customer.created_at, { dateStyle: "medium" }), customer.notes,
    ]))
    recordActivity("customers", "تصدير CSV", "العملاء — " + customers.length + " سجل")
    toast("success", "تم تجهيز ملف CSV لعدد " + customers.length + " عميل.")
  }
  const live = editor && "customer" in editor && editor.customer ? business.customers.find(customer => customer.id === editor.customer!.id) ?? editor.customer : undefined
  const isForm = editor?.kind === "form"
  // The record the panel shows, among the rows on the page: the previous and next buttons walk through them.
  const index = editor?.kind === "details" ? view.rows.findIndex(customer => customer.id === live?.id) : -1
  const position = index >= 0 ? { index, total: view.rows.length } : undefined
  function step(direction: -1 | 1) {
    const next = view.rows[index + direction]
    if (next) open({ kind: "details", customer: next })
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>العملاء</h1><p>سجل موحد للعملاء: أفراد، شركات ومنشآت، وجهات حكومية.</p></div>
        {editable && <div className="rp-page-actions"><PanelButton onClick={() => open({ kind: "form" })}><Plus size={16} />عميل جديد</PanelButton></div>}
      </div>
      <PanelNote
        tone="gold"
        title="معاينة تفاعلية"
        action={businessIsEmpty(business)
          ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
          : <PanelButton size="sm" variant="ghost" onClick={clearPreviewDemo}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
      >بيانات هذا القسم محفوظة في هذا المتصفح ولا تُرسل إلى أي خادم.</PanelNote>
      <div className="rp-minis">
        <div className="rp-card rp-mini"><span><User size={20} /></span><div><small>إجمالي العملاء</small><strong><PanelCount value={business.customers.length} /></strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-info-soft)", "--rp-mini-ink": "var(--rp-info)" } as CSSProperties}><span><User size={20} /></span><div><small>أفراد</small><strong><PanelCount value={countOf("individual")} delay={60} /></strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-success-soft)", "--rp-mini-ink": "var(--rp-success)" } as CSSProperties}><span><Building2 size={20} /></span><div><small>شركات ومنشآت</small><strong><PanelCount value={countOf("company")} delay={120} /></strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-warn-soft)", "--rp-mini-ink": "var(--rp-warn)" } as CSSProperties}><span><Landmark size={20} /></span><div><small>جهات حكومية</small><strong><PanelCount value={countOf("government")} delay={180} /></strong></div></div>
      </div>
      <PanelSplit
        open={!!editor}
        wide={isForm || wide}
        side={(
          <PanelSide
            open={!!editor}
            title={editor?.kind === "form" ? (editor.customer ? "تعديل بيانات العميل" : "عميل جديد") : "بيانات العميل"}
            subtitle="العملاء"
            onClose={close}
            wide={isForm || wide}
            onToggleWide={isForm ? undefined : () => setWide(current => !current)}
            position={position}
            onPrevious={() => step(-1)}
            onNext={() => step(1)}
            contentKey={editor ? editor.kind + ":" + (editor.customer?.id ?? "new") : "closed"}
            footer={editor && (
              <>
                <span className="rp-spacer" />
                <PanelButton variant="ghost" onClick={close}>{editor.kind === "form" ? "إلغاء" : "إغلاق"}</PanelButton>
                {editor.kind === "form" && <PanelButton type="submit" form="customer-form">حفظ العميل</PanelButton>}
              </>
            )}
          >
        {notice && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setNotice(null)}>إخفاء</PanelButton>}>{notice}</PanelNote>}
        {editor?.kind === "form" && <CustomerForm key={editor.customer?.id ?? "new"} customer={editor.customer} onSave={input => save(input, editor.customer)} />}
        {editor?.kind === "details" && live && (
          <>
            <section className="rp-section">
              <div className="rp-card-head">
                <div><h3>{live.name}</h3><p className="rp-num">{live.phone}</p></div>
                <PanelBadge tone={live.kind === "government" ? "gold" : live.kind === "company" ? "info" : undefined}>{customerKindLabels[live.kind]}</PanelBadge>
              </div>
              <dl className="rp-dl">
                <div><dt>المنطقة</dt><dd>{live.area || "—"}</dd></div>
                <div><dt>تاريخ الإضافة</dt><dd>{Number.isNaN(Date.parse(live.created_at)) ? "—" : new Intl.DateTimeFormat("ar-YE-u-ca-gregory-nu-latn", { dateStyle: "medium", numberingSystem: "latn" }).format(new Date(live.created_at))}</dd></div>
              </dl>
              {live.notes && <p className="rp-muted">{live.notes}</p>}
            </section>
            <section className="rp-section">
              <h3>الطلبات</h3>
              {requestsOf(live).length === 0 ? <p className="rp-muted">لا توجد طلبات مرتبطة بهذا العميل.</p> : (
                <ul className="rp-lines">
                  {requestsOf(live).map(request => <li key={request.id}><span><b className="rp-num">{request.reference}</b> · {request.lines.map(line => line.name).join("، ")}</span><PanelBadge tone={request.status === "done" ? "success" : request.status === "new" ? "gold" : "info"}>{requestStatusLabels[request.status]}</PanelBadge></li>)}
                </ul>
              )}
            </section>
            <section className="rp-section">
              <h3>عروض الأسعار</h3>
              {quotesOf(live).length === 0 ? <p className="rp-muted">لا توجد عروض أسعار مرتبطة بهذا العميل.</p> : (
                <ul className="rp-lines">
                  {quotesOf(live).map(quote => <li key={quote.id}><span><b className="rp-num">{quote.reference}</b> · {quote.lines.length} بنود</span><PanelBadge tone={quote.status === "approved" ? "success" : quote.status === "rejected" ? "danger" : "info"}>{quoteStatusLabels[quote.status]}</PanelBadge></li>)}
                </ul>
              )}
            </section>
            {editable && (
              <section className="rp-section">
                <h3>إجراءات</h3>
                <div className="rp-row-actions rp-row-actions--start">
                  <PanelButton variant="ghost" onClick={() => open({ kind: "form", customer: live })}>تعديل البيانات</PanelButton>
                </div>
                <PanelButton size="sm" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} />حذف العميل</PanelButton>
              </section>
            )}
          </>
        )}
          </PanelSide>
        )}
      >
        <section className="rp-card rp-table-card">
          <div className="rp-table-toolbar">
            <label className="rp-search">
              <Search size={17} aria-hidden="true" />
              <input value={search} maxLength={100} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الهاتف أو المنطقة" aria-label="البحث في العملاء" />
            </label>
            <select className="rp-select" aria-label="تصفية بالنوع" value={kind} onChange={event => setKind(event.target.value)}>
              <option value="">كل الأنواع</option>
              {kinds.map(key => <option key={key} value={key}>{customerKindLabels[key]}</option>)}
            </select>
            {(search || kind) && <PanelButton variant="ghost" onClick={() => { setSearch(""); setKind("") }}>مسح</PanelButton>}
            <div className="rp-toolbar-end">
              <PanelColumnMenu table="customers" columns={allColumns} />
              {customers.length > 0 && <PanelButton variant="ghost" onClick={exportCsv}><Download size={16} />تصدير CSV</PanelButton>}
            </div>
          </div>
          {customers.length === 0
            ? <div className="rp-card-pad"><PanelEmpty icon={<User size={30} />} title={business.customers.length ? "لا يوجد عملاء مطابقون" : "لا يوجد عملاء بعد"} description={business.customers.length ? "جرّب تعديل البحث أو التصفية." : "أضف أول عميل لتربط به الطلبات وعروض الأسعار."} action={editable && !business.customers.length ? <PanelButton onClick={() => open({ kind: "form" })}><Plus size={16} />عميل جديد</PanelButton> : undefined} /></div>
            : (
              <>
                <PanelTable
                  caption="العملاء"
                  rows={view.rows}
                  columns={columns.visible}
                  rowKey={customer => customer.id}
                  rowLabel={customer => customer.name}
                  sort={view.sort}
                  onToggleSort={view.toggle}
                  activeKey={live?.id}
                  onOpen={customer => open({ kind: "details", customer })}
                  actions={customer => (
                    <>
                      <PanelButton size="sm" variant="ghost" onClick={() => open({ kind: "details", customer })}>عرض</PanelButton>
                      {editable && <PanelButton size="sm" variant="soft" onClick={() => open({ kind: "form", customer })}>تعديل</PanelButton>}
                    </>
                  )}
                />
                <PanelPager view={view} onPage={view.setPage} onSize={view.setSize} />
              </>
            )}
        </section>
      </PanelSplit>
      <PanelModal
        open={confirmDelete && !!live}
        size="sm"
        title="حذف العميل"
        onClose={() => setConfirmDelete(false)}
        footer={(
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setConfirmDelete(false)}>إلغاء</PanelButton>
            <PanelButton variant="danger" onClick={() => { setConfirmDelete(false); if (live) remove(live) }}>حذف العميل</PanelButton>
          </>
        )}
      >
        <p>هل تريد حذف العميل «{live?.name}»؟ تبقى طلباته وعروضه محفوظة بدون ربط بعميل.</p>
      </PanelModal>
    </>
  )
}

function CustomerForm({ customer, onSave }: { customer?: Customer; onSave: (input: Omit<Customer, "id" | "created_at">) => void }) {
  const [name, setName] = useState(customer?.name ?? "")
  const [kind, setKind] = useState<CustomerKind>(customer?.kind ?? "individual")
  const [phone, setPhone] = useState(customer?.phone ?? "")
  const [area, setArea] = useState(customer?.area ?? "")
  const [notes, setNotes] = useState(customer?.notes ?? "")
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ name: name.trim(), kind, phone: phone.trim(), area: area.trim(), notes: notes.trim() })
  }
  return (
    <PanelForm id="customer-form" className="rp-form-stack" onSubmit={submit}>
      <section className="rp-section">
        <h3>بيانات العميل</h3>
        <PanelField label="الاسم" value={name} required maxLength={160} onChange={event => setName(event.target.value)} />
        <div className="rp-form-grid">
          <PanelSelect label="النوع" value={kind} onChange={event => setKind(event.target.value as CustomerKind)}>
            {kinds.map(key => <option key={key} value={key}>{customerKindLabels[key]}</option>)}
          </PanelSelect>
          <PanelField label="رقم الهاتف مع رمز الدولة" value={phone} required maxLength={30} dir="ltr" placeholder="+967 7xx xxx xxx" onChange={event => setPhone(event.target.value)} />
        </div>
        <PanelField label="المنطقة" value={area} maxLength={120} onChange={event => setArea(event.target.value)} />
        <PanelTextarea label="ملاحظات (اختياري)" value={notes} maxLength={1000} onChange={event => setNotes(event.target.value)} />
      </section>
    </PanelForm>
  )
}
