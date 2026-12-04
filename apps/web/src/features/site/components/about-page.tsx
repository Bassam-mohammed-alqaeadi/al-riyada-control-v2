"use client"

// About the company. Only what the owner entered is shown; no figures, licences or claims are added here.
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { contactLinks } from "../model"
import { ContactBand, CoverageList, ReviewsGrid, SectionHead, SiteGuard, SitePageHead, StatsStrip, StepsList, TrustCards } from "./site-ui"

export function SiteAbout() {
  const settings = useSettings()
  const { company, website } = settings
  const { tel, mail } = contactLinks(company)
  const details = [
    tel && { key: "phone", icon: Phone, label: "الهاتف", value: company.phone, href: tel },
    company.whatsapp && { key: "whatsapp", icon: MessageCircle, label: "واتساب", value: company.whatsapp, href: null },
    mail && { key: "email", icon: Mail, label: "البريد الإلكتروني", value: company.email, href: mail },
    company.address && { key: "address", icon: MapPin, label: "العنوان", value: company.address, href: null },
    company.hours && { key: "hours", icon: Clock, label: "ساعات العمل", value: company.hours, href: null },
  ].filter((entry): entry is { key: string; icon: typeof Phone; label: string; value: string; href: string | null } => Boolean(entry))
  return (
    <SiteGuard page="about">
      <SitePageHead title="من نحن" text={company.tagline || undefined} />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-about">
          <div className="st-about-text">
            <h2>{company.name}</h2>
            {website.about
              ? <p className="st-text">{website.about}</p>
              : <p className="st-muted">لم تُضف نبذة عن الشركة بعد. تُكتب من لوحة التحكم في قسم «الموقع الإلكتروني».</p>}
            {(website.safety || website.guarantee) && <TrustCards safety={website.safety} guarantee={website.guarantee} />}
          </div>
          <aside className="st-card st-about-card">
            <h3>بيانات الشركة</h3>
            {details.length > 0
              ? <ul className="st-contact-list">{details.map(entry => {
                const Icon = entry.icon
                const body = <><span className="st-contact-icon"><Icon size={18} aria-hidden="true" /></span><div><small>{entry.label}</small><strong className="st-num">{entry.value}</strong></div></>
                return <li key={entry.key}>{entry.href ? <a href={entry.href}>{body}</a> : <div>{body}</div>}</li>
              })}</ul>
              : <p className="st-muted">أضف الهاتف أو واتساب أو البريد أو العنوان من إعدادات الشركة في لوحة التحكم.</p>}
            {settings.coverage.length > 0 && <><h3>مناطق التغطية</h3><CoverageList areas={settings.coverage} /></>}
          </aside>
        </div>
      </section>
      {website.stats.length > 0 && <section className="st-section st-section--white"><div className="st-wrap"><SectionHead eyebrow="أرقام" title="الشركة في أرقام" /><StatsStrip stats={website.stats} /></div></section>}
      {website.steps.length > 0 && (
        <section className="st-section">
          <div className="st-wrap">
            <SectionHead eyebrow="طريقة العمل" title="كيف نتعامل مع طلبك" />
            <StepsList steps={website.steps} />
          </div>
        </section>
      )}
      {website.reviews.length > 0 && (
        <section className="st-section st-section--white">
          <div className="st-wrap">
            <SectionHead eyebrow="آراء العملاء" title="ماذا يقول عملاؤنا" />
            <ReviewsGrid reviews={website.reviews} />
          </div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
