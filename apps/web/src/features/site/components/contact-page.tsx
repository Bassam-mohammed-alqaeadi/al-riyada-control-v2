"use client"

// Contact: the company's own numbers and address, the areas it covers, and the request action.
import Link from "next/link"
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { whatsappUrl } from "@/features/business/model"
import { contactLinks, mapHref } from "../model"
import { CoverageChecker } from "./coverage-checker"
import { CoverageList, SiteGuard, SitePageHead } from "./site-ui"

export function SiteContact() {
  const settings = useSettings()
  const { company, website } = settings
  const { tel, mail } = contactLinks(company)
  const whatsapp = company.whatsapp ? whatsappUrl(company.whatsapp, "مرحباً " + company.name + "، أرغب في الاستفسار عن خدماتكم.") : null
  const social = [["فيسبوك", website.social.facebook], ["إنستغرام", website.social.instagram], ["منصة إكس", website.social.x]] as const
  const map = mapHref(company.address)
  const cards = [
    tel && { key: "phone", icon: Phone, label: "الهاتف", value: company.phone, href: tel, external: false },
    whatsapp && { key: "whatsapp", icon: MessageCircle, label: "واتساب", value: company.whatsapp, href: whatsapp, external: true },
    mail && { key: "email", icon: Mail, label: "البريد الإلكتروني", value: company.email, href: mail, external: false },
    company.address && { key: "address", icon: MapPin, label: "العنوان", value: company.address, href: null, external: false },
    company.hours && { key: "hours", icon: Clock, label: "ساعات العمل", value: company.hours, href: null, external: false },
  ].filter((entry): entry is { key: string; icon: typeof Phone; label: string; value: string; href: string | null; external: boolean } => Boolean(entry))
  return (
    <SiteGuard page="contact">
      <SitePageHead title="تواصل معنا" text="اختر وسيلة التواصل المناسبة لك، أو أرسل طلبك مباشرة من الموقع." />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-contact">
          <div className="st-contact-cards">
            {cards.length === 0
              ? <div className="st-message st-message--soft"><h3>لم تُضف بيانات التواصل بعد</h3><p>أضف الهاتف أو واتساب أو البريد من لوحة التحكم في «الإعدادات ← الشركة». يمكنك دائماً إرسال طلب من الموقع.</p></div>
              : cards.map(entry => {
                const Icon = entry.icon
                const body = <><span className="st-contact-icon"><Icon size={20} aria-hidden="true" /></span><div><small>{entry.label}</small><strong className="st-num">{entry.value}</strong>{entry.key === "address" && map && <a className="st-map-link" href={map} target="_blank" rel="noreferrer noopener">فتح في خرائط Google <ExternalLink size={14} aria-hidden="true" /></a>}</div></>
                return entry.href
                  ? <a key={entry.key} className="st-card st-contact-card" href={entry.href} {...(entry.external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>{body}</a>
                  : <div key={entry.key} className="st-card st-contact-card">{body}</div>
              })}
          </div>
          <aside className="st-card st-contact-side">
            <h3>أرسل طلباً</h3>
            <p>اختر ما تحتاجه وأدخل اسمك ورقم هاتفك. يظهر رقم مرجعي لطلبك فوراً.</p>
            <Link href="/request" className="st-btn st-btn-primary st-btn-block">اطلب خدمة الآن</Link>
            {settings.coverage.length > 0 && <><h3>مناطق التغطية</h3><CoverageList areas={settings.coverage} />{website.showCoverageCheck && <CoverageChecker />}</>}
            {social.some(([, url]) => url) && <><h3>حسابات التواصل</h3><div className="st-social">{social.filter(([, url]) => url).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer noopener">{label}</a>)}</div></>}
            {company.terms && <details className="st-terms"><summary>الشروط</summary><p>{company.terms}</p></details>}
          </aside>
        </div>
      </section>
    </SiteGuard>
  )
}
