"use client"

// The service guide: three questions answered from the owner's own catalog and coverage list, then the services
// that fit and a link that opens the request form with the answers filled in. It offers only services the owner
// published, and it makes no statement about results, timing or prices that the owner did not enter.
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, MapPin, RotateCcw, Search } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, excerpt, guideServices, iconFor, itemViews, kindCount, matchCoverage, requestHref } from "../model"
import { PriceTag, SiteIconView } from "./site-ui"

const MAX_RESULTS = 6
const MAX_AREAS = 12

export function ServiceGuide() {
  const settings = useSettings()
  const state = usePreviewState()
  const categories = categoryViews(settings, state, "service")
  const services = itemViews(settings, state, "service")
  const [step, setStep] = useState(1)
  const [category, setCategory] = useState<string | null>(null)
  const [area, setArea] = useState("")
  const [priced, setPriced] = useState<boolean | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  // Focus follows a step change only when the visitor caused it (a tap on an option, Next/Back, restart).
  // A plain "skip the first render" flag is not enough: in development React runs this effect twice on
  // mount, so the flag was already set on the second run and the page jumped to the guide on every load
  // (scrollY ~2000, focus on the guide heading, hero out of view). The flag below is set only inside
  // go(), so a mount — however many times its effects run — never moves focus or scroll.
  const focusOnStep = useRef(false)
  useEffect(() => {
    if (!focusOnStep.current) return
    focusOnStep.current = false
    heading.current?.focus()
  }, [step])
  if (categories.length === 0 || services.length === 0) return null
  const go = (next: number) => { focusOnStep.current = true; setStep(next) }
  const chosen = categories.find(view => view.category.id === category)?.category
  const covered = area.trim() ? matchCoverage(settings.coverage, area) : null
  const results = step === 4 ? guideServices(services, category, priced === true).slice(0, MAX_RESULTS) : []
  const back = (to: number) => <button type="button" className="st-btn st-btn-ghost" onClick={() => go(to)}><ArrowRight size={18} aria-hidden="true" />السابق</button>

  return (
    <div className="st-card st-guide">
      <p className="st-guide-steps" aria-hidden="true"><span className="st-num">{Math.min(step, 3)}</span> من <span className="st-num">3</span></p>
      {step === 1 && (
        <>
          <h2 ref={heading} tabIndex={-1}>ما نوع الخدمة التي تبحث عنها؟</h2>
          <p className="st-muted">اختر المجال الأقرب لما تحتاجه.</p>
          <div className="st-guide-options" role="group" aria-label="نوع الخدمة">
            {categories.map(view => (
              <button key={view.category.id} type="button" className="st-guide-option" onClick={() => { setCategory(view.category.id); go(2) }}>
                <span className="st-guide-icon"><SiteIconView icon={iconFor(view.category.name, "service")} size={22} /></span>
                <span><strong>{view.category.name}</strong><small>{kindCount("service", view.items.length)}</small></span>
              </button>
            ))}
            <button type="button" className="st-guide-option" onClick={() => { setCategory(null); go(2) }}>
              <span className="st-guide-icon"><Search size={22} aria-hidden="true" /></span>
              <span><strong>لست متأكداً</strong><small>اعرض كل الخدمات</small></span>
            </button>
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <h2 ref={heading} tabIndex={-1}>في أي منطقة تحتاج الخدمة؟</h2>
          <p className="st-muted">اختر من مناطق التغطية، أو اكتب اسم منطقتك.</p>
          {settings.coverage.length > 0 && (
            <div className="st-chips st-chips--pick" role="group" aria-label="مناطق التغطية">
              {settings.coverage.slice(0, MAX_AREAS).map(entry => (
                <li key={entry}><button type="button" aria-pressed={area === entry} onClick={() => setArea(entry)}><MapPin size={15} aria-hidden="true" />{entry}</button></li>
              ))}
            </div>
          )}
          <label className="st-field">
            <span>أو اكتب اسم منطقتك (اختياري)</span>
            <input value={area} maxLength={120} onChange={event => setArea(event.target.value)} placeholder="مثال: حي السبعين" />
          </label>
          <div className="st-form-actions">{back(1)}<button type="button" className="st-btn st-btn-primary" onClick={() => go(3)}>التالي<ArrowLeft size={18} aria-hidden="true" /></button></div>
        </>
      )}
      {step === 3 && (
        <>
          <h2 ref={heading} tabIndex={-1}>هل تفضّل خدمة بسعر ثابت معلن؟</h2>
          <p className="st-muted">بعض الخدمات لها سعر محدد، وبعضها يُسعَّر بعد المعاينة.</p>
          <div className="st-guide-options" role="group" aria-label="تفضيل السعر">
            <button type="button" className="st-guide-option" onClick={() => { setPriced(true); go(4) }}>
              <span><strong>نعم</strong><small>أرني الخدمات التي لها سعر</small></span>
            </button>
            <button type="button" className="st-guide-option" onClick={() => { setPriced(false); go(4) }}>
              <span><strong>لا</strong><small>أفضّل عرض سعر بعد المعاينة</small></span>
            </button>
          </div>
          <div className="st-form-actions">{back(2)}</div>
        </>
      )}
      {step === 4 && (
        <>
          <h2 ref={heading} tabIndex={-1}>الخدمات المناسبة لك</h2>
          <ul className="st-tags st-guide-summary">
            <li><span>المجال:</span> {chosen?.name ?? "كل الخدمات"}</li>
            {area.trim() && <li><span>المنطقة:</span> {area.trim()}</li>}
            <li><span>السعر:</span> {priced ? "سعر ثابت" : "عرض سعر بعد المعاينة"}</li>
          </ul>
          {area.trim() && !covered && <p className="st-guide-note">«{area.trim()}» غير مدرجة في قائمة التغطية الحالية. يمكنك إرسال طلب وذكر منطقتك.</p>}
          {results.length === 0
            ? <p className="st-muted">لا توجد خدمات مطابقة حالياً. أرسل طلباً بما تحتاجه من نموذج الطلب.</p>
            : (
              <ul className="st-guide-results">
                {results.map(view => (
                  <li key={view.item.id}>
                    <div><strong>{view.item.name}</strong>{view.item.description && <p>{excerpt(view.item.description, 120)}</p>}</div>
                    <PriceTag item={view.item} />
                    <Link href={requestHref({ item: view.item.id, area })} className="st-btn st-btn-primary st-btn-sm">اطلب هذه الخدمة</Link>
                  </li>
                ))}
              </ul>
            )}
          <div className="st-form-actions">
            {back(3)}
            <button type="button" className="st-btn st-btn-ghost" onClick={() => { setCategory(null); setArea(""); setPriced(null); go(1) }}><RotateCcw size={17} aria-hidden="true" />ابدأ من جديد</button>
            <Link href={requestHref({ area })} className="st-btn st-btn-navy">افتح نموذج الطلب</Link>
          </div>
        </>
      )}
    </div>
  )
}
