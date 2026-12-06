"use client"

// Request tracking: the visitor enters the reference number and the phone number the request was made with, and
// sees the status of the request, what it contains and the quote the owner sent for it. In the design preview it
// looks in this browser only, like the request form itself.
import { useState, type FormEvent } from "react"
import { FileText, XCircle } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { useBusiness } from "@/features/business/use-business"
import { money, quoteStatusLabels, quoteTotal, requestStatusLabels, type RequestStatus } from "@/features/business/model"
import { formatDateLtr } from "@/lib/format"
import { findRequest } from "../model"
import { SiteMessage, SitePageHead } from "./site-ui"

const STEPS: RequestStatus[] = ["new", "reviewing", "quoted", "done"]
const day = (value: string) => formatDateLtr(value, { dateStyle: "medium" })

export function SiteTrack({ initialReference }: { initialReference?: string }) {
  const settings = useSettings()
  const business = useBusiness()
  const [reference, setReference] = useState(initialReference ?? "")
  const [phone, setPhone] = useState("")
  const [asked, setAsked] = useState<{ reference: string; phone: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  if (!settings.website.showTracking) return <SiteMessage title="تتبّع الطلب غير متاح حالياً" text="أوقف مالك الموقع هذه الصفحة. تواصل مع الشركة مباشرة واذكر الرقم المرجعي لطلبك." />
  // The status comes from the store, so a change the owner makes in the panel shows here at once.
  const request = asked ? findRequest(business.requests, asked.reference, asked.phone) : null
  const quote = request ? business.quotes.find(entry => entry.request_id === request.id) : undefined
  const current = request ? STEPS.indexOf(request.status) : -1
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (reference.trim().length < 3 || phone.replace(/\D/g, "").length < 6) {
      setError("أدخل الرقم المرجعي للطلب ورقم الهاتف الذي سُجّل به.")
      setAsked(null)
      return
    }
    setError(null)
    setAsked({ reference, phone })
  }
  return (
    <>
      <SitePageHead title="تتبّع الطلب" text="أدخل الرقم المرجعي ورقم الهاتف لتعرف حالة طلبك." />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-narrow st-track-wrap">
          <form className="st-card st-form-main" onSubmit={submit} noValidate>
            <label className="st-field">
              <span>الرقم المرجعي للطلب<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
              <input value={reference} required maxLength={40} dir="ltr" autoComplete="off" placeholder="RQ-0001" onChange={event => { setReference(event.target.value); setError(null) }} />
            </label>
            <label className="st-field">
              <span>رقم الهاتف الذي سُجّل به الطلب<b className="st-req" aria-hidden="true">*</b><i className="st-req-text">(مطلوب)</i></span>
              <input value={phone} required maxLength={30} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="+967 7xx xxx xxx" onChange={event => { setPhone(event.target.value); setError(null) }} />
            </label>
            {error && <p className="st-form-error" role="alert">{error}</p>}
            <div className="st-form-actions"><button type="submit" className="st-btn st-btn-primary st-btn-lg">عرض حالة الطلب</button></div>
            <p className="st-form-note">نستخدم رقم هاتفك للتأكد من أن الطلب لك، ولا نحفظه في هذه الصفحة.</p>
          </form>

          {asked && (request ? (
            <div className="st-card st-track" role="status">
              <div className="st-track-head">
                <span className="st-ref st-num">{request.reference}</span>
                <span className="st-track-status" data-status={request.status}>{requestStatusLabels[request.status]}</span>
              </div>
              {request.status === "cancelled"
                ? <p className="st-track-cancel"><XCircle size={18} aria-hidden="true" />هذا الطلب ملغي. تواصل مع الشركة إن كان ذلك غير متوقع.</p>
                : (
                  <ol className="st-track-steps" aria-label="مراحل الطلب">
                    {STEPS.map((status, index) => (
                      <li key={status} data-state={index < current ? "done" : index === current ? "current" : "todo"} aria-current={index === current ? "step" : undefined}>
                        <span className="st-num" aria-hidden="true">{index + 1}</span>{requestStatusLabels[status]}
                      </li>
                    ))}
                  </ol>
                )}
              <dl className="st-props">
                <div><dt>تاريخ الطلب</dt><dd className="st-num">{day(request.created_at)}</dd></div>
                {request.area && <div><dt>المنطقة</dt><dd>{request.area}</dd></div>}
              </dl>
              <ul className="st-done-lines">{request.lines.map(line => <li key={line.name}><span>{line.name}</span><b className="st-num">× {line.qty}</b></li>)}</ul>
              {quote && (
                <div className="st-track-quote">
                  <h3><FileText size={18} aria-hidden="true" />عرض السعر <span className="st-num">{quote.reference}</span></h3>
                  <dl className="st-props">
                    <div><dt>الحالة</dt><dd>{quoteStatusLabels[quote.status]}</dd></div>
                    {quote.valid_until && <div><dt>صالح حتى</dt><dd className="st-num">{day(quote.valid_until + "T00:00:00")}</dd></div>}
                    {settings.website.showPrices && <div><dt>الإجمالي</dt><dd className="st-num">{money(quoteTotal(quote), settings.company.currency)}</dd></div>}
                  </dl>
                </div>
              )}
              <p className="st-muted">في وضع المعاينة تُعرض الطلبات المحفوظة في هذا المتصفح فقط.</p>
            </div>
          ) : (
            <p className="st-card st-track-missing" role="alert">لم نجد طلباً بهذا الرقم المرجعي وهذا الهاتف. تأكد من الرقم (مثال: RQ-0001) ورقم الهاتف الذي سُجّل به الطلب. في وضع المعاينة نبحث في الطلبات المحفوظة في هذا المتصفح فقط؛ طلب أُرسل من جهاز آخر لا يظهر هنا.</p>
          ))}
        </div>
      </section>
    </>
  )
}
