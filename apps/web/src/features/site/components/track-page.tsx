"use client"

// Request tracking: the visitor enters the reference number and the phone number the request was made with, and
// sees the status of the request, what it contains and the quote the owner sent for it. In production this asks
// the server, which answers only when the reference and the phone agree; in the development preview it looks in
// this browser only, like the request form itself.
import { useState, type FormEvent } from "react"
import { FileText, XCircle } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { useBusiness } from "@/features/business/use-business"
import { money, quoteStatusLabels, quoteTotal, requestStatusLabels, type QuoteStatus, type RequestStatus } from "@/features/business/model"
import { formatDateLtr } from "@/lib/format"
import { findRequest, publicRequestPhone, publicRequestStatuses, publicRequestStatusLabel } from "../model"
import { PublicApiError, fetchPublicRequest, publicApiLive, type PublicTrackedRequest } from "../public-api"
import { SiteMessage, SitePageHead } from "./site-ui"

const STEPS: RequestStatus[] = ["new", "reviewing", "quoted", "done"]
const day = (value: string) => formatDateLtr(value, { dateStyle: "medium" })

type ShownRequest = {
  reference: string
  status: string
  createdAt: string | null
  area: string | null
  lines: { name: string; qty: number }[]
  quote: { reference: string; status: string; validUntil: string | null; total: string | null; currency: string | null } | null
}

const statusLabel = (status: string) =>
  publicApiLive ? publicRequestStatusLabel(status) : Object.hasOwn(requestStatusLabels, status) ? requestStatusLabels[status as RequestStatus] : "قيد المعالجة"
const quoteLabel = (status: string) =>
  Object.hasOwn(quoteStatusLabels, status) ? quoteStatusLabels[status as QuoteStatus] : status

export function SiteTrack({ initialReference }: { initialReference?: string }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const business = useBusiness()
  const [reference, setReference] = useState(initialReference ?? "")
  const [phone, setPhone] = useState("")
  const [asked, setAsked] = useState<{ reference: string; phone: string } | null>(null)
  const [remote, setRemote] = useState<PublicTrackedRequest | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!settings.website.showTracking) return <SiteMessage title="تتبّع الطلب غير متاح حالياً" text="تواصل معنا مباشرة واذكر الرقم المرجعي لطلبك." />
  // Development preview: the status comes from the local store, so a change in the panel shows here at once.
  const local = !publicApiLive && asked ? findRequest(business.requests, asked.reference, asked.phone) : null
  const localQuote = local ? business.quotes.find(entry => entry.request_id === local.id) : undefined
  const shown: ShownRequest | null = publicApiLive
    ? remote
    : local
      ? {
          reference: local.reference,
          status: local.status,
          createdAt: local.created_at,
          area: local.area || null,
          lines: local.lines,
          quote: localQuote
            ? {
                reference: localQuote.reference,
                status: localQuote.status,
                validUntil: localQuote.valid_until,
                total: settings.website.showPrices ? String(quoteTotal(localQuote)) : null,
                currency: settings.company.currency,
              }
            : null,
        }
      : null
  const steps: readonly string[] = publicApiLive ? publicRequestStatuses : STEPS
  const current = shown ? steps.indexOf(shown.status) : -1
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    if (reference.trim().length < 3 || publicRequestPhone(phone).replace(/\D/g, "").length < 7) {
      setError("أدخل الرقم المرجعي للطلب ورقم الهاتف الذي سُجّل به.")
      setAsked(null)
      setRemote(null)
      return
    }
    setError(null)
    if (!publicApiLive) {
      setAsked({ reference, phone })
      return
    }
    setLoading(true)
    setRemote(null)
    setAsked(null)
    try {
      setRemote(await fetchPublicRequest(reference, phone))
    } catch (caught) {
      setError(caught instanceof PublicApiError ? caught.message : "تعذر عرض حالة الطلب الآن. حاول مجدداً بعد قليل.")
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      <SitePageHead title="تتبّع الطلب" />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-narrow st-track-wrap">
          <form className="st-card st-form-main" onSubmit={submit} noValidate>
            <label className="st-field">
              <span>الرقم المرجعي للطلب<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
              <input value={reference} disabled={loading} required maxLength={40} dir="ltr" autoComplete="off" placeholder={publicApiLive ? "RQ-ABCDEFG234" : "RQ-0001"} onChange={event => { setReference(event.target.value); setError(null); setRemote(null); setAsked(null) }} />
            </label>
            <label className="st-field">
              <span>رقم الهاتف الذي سُجّل به الطلب<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
              <input value={phone} disabled={loading} required maxLength={30} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="+967 7xx xxx xxx" onChange={event => { setPhone(event.target.value); setError(null); setRemote(null); setAsked(null) }} />
            </label>
            {error && <p className="st-form-error" role="alert">{error}</p>}
            <div className="st-form-actions"><button type="submit" className="st-btn st-btn-primary st-btn-lg" disabled={loading}>{loading ? "جاري البحث عن طلبك…" : "عرض حالة الطلب"}</button></div>
            <p className="st-form-note">نستخدم رقم هاتفك للتأكد من أن الطلب لك، ولا نحفظه في هذه الصفحة.</p>
          </form>

          {loading && <p className="st-card st-track-missing" role="status">جاري البحث عن طلبك…</p>}
          {!loading && (shown ? (
            <div className="st-card st-track" role="status">
              <div className="st-track-head">
                <span className="st-ref st-num">{shown.reference}</span>
                <span className="st-track-status" data-status={shown.status}>{statusLabel(shown.status)}</span>
              </div>
              {shown.status === "cancelled"
                ? <p className="st-track-cancel"><XCircle size={18} aria-hidden="true" />هذا الطلب ملغي. تواصل مع الشركة إن كان ذلك غير متوقع.</p>
                : current >= 0 && (
                  <ol className="st-track-steps" aria-label="مراحل الطلب">
                    {steps.map((status, index) => (
                      <li key={status} data-state={index < current ? "done" : index === current ? "current" : "todo"} aria-current={index === current ? "step" : undefined}>
                        <span className="st-num" aria-hidden="true">{index + 1}</span>{statusLabel(status)}
                      </li>
                    ))}
                  </ol>
                )}
              {(shown.createdAt || shown.area) && (
                <dl className="st-props">
                  {shown.createdAt && <div><dt>تاريخ الطلب</dt><dd className="st-num">{day(shown.createdAt)}</dd></div>}
                  {shown.area && <div><dt>المنطقة</dt><dd>{shown.area}</dd></div>}
                </dl>
              )}
              {shown.lines.length > 0 && <ul className="st-done-lines">{shown.lines.map(line => <li key={line.name}><span>{line.name}</span><b className="st-num">× {line.qty}</b></li>)}</ul>}
              {shown.quote && (
                <div className="st-track-quote">
                  <h3><FileText size={18} aria-hidden="true" />عرض السعر{shown.quote.reference && <> <span className="st-num">{shown.quote.reference}</span></>}</h3>
                  <dl className="st-props">
                    {shown.quote.status && <div><dt>الحالة</dt><dd>{quoteLabel(shown.quote.status)}</dd></div>}
                    {shown.quote.validUntil && <div><dt>صالح حتى</dt><dd className="st-num">{day(shown.quote.validUntil.length <= 10 ? shown.quote.validUntil + "T00:00:00" : shown.quote.validUntil)}</dd></div>}
                    {settings.website.showPrices && shown.quote.total && <div><dt>الإجمالي</dt><dd className="st-num">{money(shown.quote.total, shown.quote.currency || settings.company.currency)}</dd></div>}
                  </dl>
                </div>
              )}
              {!publicApiLive && <p className="st-muted">في وضع المعاينة تُعرض الطلبات المحفوظة في هذا المتصفح فقط.</p>}
            </div>
          ) : asked && !publicApiLive ? (
            <p className="st-card st-track-missing" role="alert">لم نجد طلباً بهذا الرقم والهاتف. تأكد منهما وحاول مجدداً.</p>
          ) : null)}
        </div>
      </section>
    </>
  )
}
