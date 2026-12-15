"use client"

// The request form: three short steps, then the reference number the server issued. In production the request is
// sent to the company through the public API and nothing is kept in the visitor's browser; the local preview
// store is used in development only, and says so on its result screen.
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check, CheckCircle2, MessageCircle, Minus, Plus } from "lucide-react"
import type { CatalogKind } from "@/features/catalog/model"
import { PublicApiError, submitPublicRequest, useSiteCatalog } from "../public-api"
import { usePreviewReady } from "@/features/preview/persist"
import { businessSnapshot, updateBusiness } from "@/features/business/preview-store"
import { recordActivity } from "@/features/activity/store"
import { money, nextReference, validateRequest, whatsappUrl, type SaleRequest } from "@/features/business/model"
import { KINDS, buildSiteRequest, findItem, itemViews, kindPlural, requestText, stepIssues, trackHref, type SiteRequestDraft, type SiteRequestIssue } from "../model"
import { PriceTag, SiteCatalogNotice, SitePageHead } from "./site-ui"

const stepTitles = ["ما الذي تحتاجه؟", "بياناتك", "مراجعة وإرسال"]
const MAX_QTY = 99
const quantity = (value: number | undefined) => Math.min(MAX_QTY, Math.max(1, value ?? 1))

type SiteRequestProps = { initialItem?: string; initialArea?: string; initialQty?: number }

/** The answers in the address are read once, when the form opens; a new address (a link from another tool, or the
 *  back button) starts a fresh form instead of leaving the fields of the previous one. */
export function SiteRequest(props: SiteRequestProps) {
  return <SiteRequestForm key={[props.initialItem ?? "", props.initialArea ?? "", props.initialQty ?? ""].join("|")} {...props} />
}

function SiteRequestForm({ initialItem, initialArea, initialQty }: SiteRequestProps) {
  const { settings, state, status, retry, live } = useSiteCatalog()
  const ready = usePreviewReady()
  const initial = initialItem ? findItem(settings, state, initialItem) : undefined
  const [step, setStep] = useState(1)
  const [tabChoice, setTabChoice] = useState<CatalogKind | null>(null)
  // A link from the bundle calculator or the service guide opens the form with the item, its quantity and the area filled in.
  const [picked, setPicked] = useState<Record<string, number>>(() => initialItem && initialQty && initialQty > 1 ? { [initialItem]: quantity(initialQty) } : {})
  const [dismissed, setDismissed] = useState(false)
  const [custom, setCustom] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [area, setArea] = useState(initialArea ?? "")
  const [notes, setNotes] = useState("")
  const [issue, setIssue] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<SiteRequestIssue["field"], string>>>({})
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ reference: string; lines: { name: string; qty: number }[] } | null>(null)
  const [sending, setSending] = useState(false)
  // Two identical keyframes, alternating, so a second failed attempt shakes again.
  const shake = attempt % 2 === 0 ? "a" : "b"

  // An item opened from its page is selected from the start; the store fills in after hydration, so it is merged
  // into the selection until the visitor changes it.
  const tab = tabChoice ?? initial?.kind ?? "service"
  const options = itemViews(settings, state, tab)
  const chosen = (id: string) => id in picked || (initial?.item.id === id && !dismissed)
  const selected = KINDS.flatMap(kind => itemViews(settings, state, kind)).filter(view => chosen(view.item.id))
  const lines = selected.map(view => ({ name: view.item.name, qty: quantity(picked[view.item.id]) }))
  if (custom.trim()) lines.push({ name: custom.trim(), qty: 1 })
  const draft: SiteRequestDraft = { name, phone, area, notes, lines }
  const fixedTotal = settings.website.showPrices
    ? selected.reduce((sum, view) => {
      const amount = view.item.price_mode === "fixed" && view.item.amount ? Number(view.item.amount) : 0
      return sum + (Number.isFinite(amount) ? amount * quantity(picked[view.item.id]) : 0)
    }, 0)
    : null
  const hasQuoteItems = selected.some(view => view.item.price_mode !== "fixed" || !view.item.amount)

  function toggle(id: string) {
    setIssue(null)
    setErrors(current => ({ ...current, items: undefined }))
    if (!chosen(id)) { setPicked(current => ({ ...current, [id]: 1 })); return }
    if (id in picked) setPicked(current => { const next = { ...current }; delete next[id]; return next })
    else setDismissed(true)
  }
  function go(next: number) {
    if (next > step) {
      const problems = stepIssues(step, draft)
      if (problems.length > 0) {
        setErrors(Object.fromEntries(problems.map(problem => [problem.field, problem.message])))
        setAttempt(current => current + 1)
        setIssue(null)
        return
      }
    }
    setErrors({})
    setIssue(null)
    setStep(next)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const input = buildSiteRequest(draft)
    const problem = validateRequest(input)
    if (problem) { setIssue(problem); return }
    setIssue(null)
    setErrors({})
    if (!live) {
      // Development preview only: the request stays in this browser, exactly as the result screen states.
      const current = businessSnapshot()
      const request: SaleRequest = { ...input, id: crypto.randomUUID(), reference: nextReference("RQ", current.requests), created_at: new Date().toISOString() }
      updateBusiness(latest => ({ ...latest, requests: [request, ...latest.requests] }))
      recordActivity("site", "طلب جديد من الموقع", request.reference + " — " + request.customer_name)
      setResult(request)
      setStep(4)
      return
    }
    setSending(true)
    try {
      const { reference } = await submitPublicRequest({
        name: name.trim(),
        phone: phone.trim(),
        area: area.trim(),
        notes: notes.trim(),
        custom: custom.trim(),
        items: selected.map(view => ({ kind: view.kind, id: view.item.id, quantity: quantity(picked[view.item.id]) })),
      })
      setResult({ reference, lines })
      setStep(4)
    } catch (error) {
      // The entries stay in place so the visitor can correct or retry; no reference is shown for a request
      // the server did not confirm.
      setIssue(error instanceof PublicApiError ? error.message : "تعذر إرسال الطلب الآن. حاول مجدداً بعد قليل.")
    } finally {
      setSending(false)
    }
  }

  // Until what was stored in this browser is loaded (development preview), the list of published items is empty
  // for the wrong reason; the form waits instead of telling the visitor that nothing is published. In production
  // the form opens at once and the catalog area itself reports loading or failure, so a written request can
  // still be sent when the catalog cannot be loaded.
  if (!live && !ready) {
    return (
      <>
        <SitePageHead title="اطلب خدمة" text="ثلاث خطوات، ويظهر رقم طلبك." />
        <section className="st-section st-section--tight">
          <div className="st-wrap st-narrow">
            <p role="status" className="st-muted">جاري تحميل البيانات…</p>
          </div>
        </section>
      </>
    )
  }

  if (step === 4 && result) {
    const whatsapp = settings.company.whatsapp ? whatsappUrl(settings.company.whatsapp, requestText(result, settings.company.name)) : null
    return (
      <>
        <SitePageHead title={live ? "تم إرسال طلبك" : "تم حفظ طلبك"} />
        <section className="st-section st-section--tight">
          <div className="st-wrap st-narrow">
            <div className="st-card st-done" role="status">
              <span className="st-done-icon"><CheckCircle2 size={36} aria-hidden="true" /></span>
              <h2>{live ? "وصل طلبك إلى " + settings.company.name : "حُفظ طلبك"}</h2>
              <p>رقم طلبك <strong className="st-ref st-num">{result.reference}</strong>. احتفظ به عند التواصل مع {settings.company.name}.</p>
              <ul className="st-done-lines">{result.lines.map(line => <li key={line.name}><span>{line.name}</span><b className="st-num">× {line.qty}</b></li>)}</ul>
              <div className="st-done-actions">
                {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener" className="st-btn st-btn-wa st-btn-lg"><MessageCircle size={18} aria-hidden="true" />أرسل التفاصيل عبر واتساب</a>}
                {settings.website.showTracking && <Link href={trackHref(result.reference)} className="st-btn st-btn-ghost st-btn-lg">تتبّع حالة الطلب</Link>}
                <Link href="/" className="st-btn st-btn-ghost st-btn-lg">العودة إلى الرئيسية</Link>
              </div>
              {live
                ? <p className="st-muted">احتفظ برقمك المرجعي؛ به وبنفس رقم هاتفك تستطيع تتبّع حالة الطلب.</p>
                : <p className="st-muted">هذا الطلب محفوظ في متصفحك فقط ولم يصلنا بعد.</p>}
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <SitePageHead title="اطلب خدمة" text="ثلاث خطوات، ويظهر رقم طلبك." />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-form">
          <form className="st-card st-form-main" onSubmit={submit} noValidate>
            <ol className="st-form-steps" aria-label="خطوات الطلب">
              {stepTitles.map((title, index) => (
                <li key={title} data-state={step === index + 1 ? "current" : step > index + 1 ? "done" : "todo"} aria-current={step === index + 1 ? "step" : undefined}>
                  <span className="st-num" aria-hidden="true">{step > index + 1 ? <Check size={15} /> : index + 1}</span>{title}
                </li>
              ))}
            </ol>
            {issue && <p className="st-form-error" role="alert">{issue}</p>}

            {step === 1 && (
              <div className="st-form-panel">
                <h2>ما الذي تحتاجه؟</h2>
                <div className="st-seg" role="group" aria-label="نوع الطلب">
                  {KINDS.map(kind => <button key={kind} type="button" aria-pressed={tab === kind} onClick={() => setTabChoice(kind)}>{kindPlural[kind]}</button>)}
                </div>
                {status !== "ready"
                  ? <SiteCatalogNotice status={status} onRetry={retry} />
                  : options.length === 0
                  ? <p className="st-muted">لا توجد {kindPlural[tab]} منشورة حالياً. اكتب ما تحتاجه في الحقل أدناه.</p>
                  : (
                    <ul className="st-options" data-shake={errors.items ? shake : undefined}>
                      {options.map(view => {
                        const on = chosen(view.item.id)
                        return (
                          <li key={view.item.id} data-on={on ? "true" : "false"}>
                            <label className="st-option">
                              <input type="checkbox" checked={on} onChange={() => toggle(view.item.id)} />
                              <span className="st-option-text"><strong>{view.item.name}</strong>{view.category && <small>{view.category.name}</small>}</span>
                              <PriceTag item={view.item} />
                            </label>
                            {on && (
                              <div className="st-qty">
                                <button type="button" aria-label={"تقليل كمية " + view.item.name} disabled={quantity(picked[view.item.id]) <= 1} onClick={() => setPicked(current => ({ ...current, [view.item.id]: quantity(current[view.item.id]) - 1 }))}><Minus size={15} aria-hidden="true" /></button>
                                <output className="st-num">{quantity(picked[view.item.id])}</output>
                                <button type="button" aria-label={"زيادة كمية " + view.item.name} disabled={quantity(picked[view.item.id]) >= MAX_QTY} onClick={() => setPicked(current => ({ ...current, [view.item.id]: quantity(current[view.item.id]) + 1 }))}><Plus size={15} aria-hidden="true" /></button>
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                {errors.items && <span className="st-field-error" role="alert">{errors.items}</span>}
                <label className="st-field">
                  <span>لم تجد ما تبحث عنه؟ اكتبه هنا (اختياري)</span>
                  <input value={custom} maxLength={160} onChange={event => { setCustom(event.target.value); setErrors(current => ({ ...current, items: undefined })) }} placeholder="مثال: مكافحة حشرات في مطعم" />
                </label>
                <div className="st-form-actions">
                  <button type="button" className="st-btn st-btn-primary st-btn-lg" onClick={() => go(2)}>التالي<ArrowLeft size={18} aria-hidden="true" /></button>
                </div>
                {settings.website.showTracking && <p className="st-form-note">لديك طلب سابق؟ <Link href={trackHref()} className="st-link">تتبّع حالته</Link>.</p>}
              </div>
            )}

            {step === 2 && (
              <div className="st-form-panel">
                <h2>بياناتك</h2>
                <label className="st-field">
                  <span>الاسم<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
                  <input value={name} required maxLength={160} autoComplete="name" aria-invalid={errors.name ? true : undefined} data-shake={errors.name ? shake : undefined} onChange={event => { setName(event.target.value); setErrors(current => ({ ...current, name: undefined })) }} />
                  {errors.name && <span className="st-field-error" role="alert">{errors.name}</span>}
                </label>
                <label className="st-field">
                  <span>رقم الهاتف مع رمز الدولة<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
                  <input value={phone} required maxLength={30} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="+967 7xx xxx xxx" aria-invalid={errors.phone ? true : undefined} data-shake={errors.phone ? shake : undefined} onChange={event => { setPhone(event.target.value); setErrors(current => ({ ...current, phone: undefined })) }} />
                  {errors.phone && <span className="st-field-error" role="alert">{errors.phone}</span>}
                </label>
                <label className="st-field">
                  <span>المنطقة (اختياري)</span>
                  <input value={area} maxLength={120} list="site-coverage" placeholder={settings.coverage.length > 0 ? "اختر أو اكتب منطقتك" : "اكتب اسم منطقتك"} onChange={event => setArea(event.target.value)} />
                  {settings.coverage.length > 0 && <datalist id="site-coverage">{settings.coverage.map(entry => <option key={entry} value={entry} />)}</datalist>}
                </label>
                <div className="st-form-actions">
                  <button type="button" className="st-btn st-btn-ghost st-btn-lg" onClick={() => go(1)}><ArrowRight size={18} aria-hidden="true" />السابق</button>
                  <button type="button" className="st-btn st-btn-primary st-btn-lg" onClick={() => go(3)}>التالي<ArrowLeft size={18} aria-hidden="true" /></button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="st-form-panel">
                <h2>مراجعة وإرسال</h2>
                <dl className="st-props">
                  <div><dt>الاسم</dt><dd>{name}</dd></div>
                  <div><dt>الهاتف</dt><dd className="st-num">{phone}</dd></div>
                  {area && <div><dt>المنطقة</dt><dd>{area}</dd></div>}
                </dl>
                <label className="st-field">
                  <span>ملاحظات إضافية (اختياري)</span>
                  <textarea value={notes} maxLength={1000} rows={4} onChange={event => setNotes(event.target.value)} placeholder="أي تفاصيل تساعدنا في خدمتك" />
                </label>
                <div className="st-form-actions">
                  <button type="button" className="st-btn st-btn-ghost st-btn-lg" disabled={sending} onClick={() => go(2)}><ArrowRight size={18} aria-hidden="true" />السابق</button>
                  <button type="submit" className="st-btn st-btn-primary st-btn-lg" disabled={sending}>{sending ? "جاري إرسال الطلب…" : "إرسال الطلب"}</button>
                </div>
                <p className="st-form-note">نستخدم رقم هاتفك للرد على طلبك فقط.</p>
              </div>
            )}
          </form>

          <aside className="st-card st-summary" aria-label="ملخص الطلب">
            <h2>ملخص الطلب</h2>
            {lines.length === 0
              ? <p className="st-muted">لم تختر شيئاً بعد.</p>
              : <ul>{lines.map(line => <li key={line.name}><span>{line.name}</span><b className="st-num">× {line.qty}</b></li>)}</ul>}
            {fixedTotal !== null && fixedTotal > 0 && <p className="st-summary-total"><span>إجمالي العناصر ذات السعر الثابت</span><strong className="st-num">{money(fixedTotal, settings.company.currency)}</strong></p>}
            {hasQuoteItems && <p className="st-muted">العناصر «حسب الطلب» يُرسل لها عرض سعر بعد المراجعة.</p>}
          </aside>
        </div>
      </section>
    </>
  )
}
