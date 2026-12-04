"use client"

// The public website frame: preview notice, announcement, header with the owner's pages, footer and the sticky
// actions on small screens. Navigation comes from the website settings, so hiding a page removes it everywhere.
import { useRef, type ReactNode } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Clock, Globe, Mail, MapPin, Menu, MessageCircle, Phone, Sparkles } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { previewIsEmpty } from "@/features/catalog/preview-store"
import { hasDemoItems, loadPreviewDemo, useDemoAutoload } from "@/features/catalog/demo"
import { usePreviewPersistence } from "@/features/preview/persist"
import { whatsappUrl } from "@/features/business/model"
import { activePage, contactLinks, sitePages, trackHref } from "../model"

export function SiteShell({ year, children }: { year: number; children: ReactNode }) {
  usePreviewPersistence()
  useDemoAutoload()
  const settings = useSettings()
  const catalog = usePreviewState()
  const pathname = usePathname()
  const menu = useRef<HTMLDetailsElement>(null)
  const pages = sitePages(settings, catalog)
  const current = activePage(pathname)
  const { company, website } = settings
  const { tel, mail } = contactLinks(company)
  const whatsapp = company.whatsapp ? whatsappUrl(company.whatsapp, "مرحباً " + company.name + "، أرغب في الاستفسار عن خدماتكم.") : null
  const closeMenu = () => menu.current?.removeAttribute("open")
  const social = [["فيسبوك", website.social.facebook], ["إنستغرام", website.social.instagram], ["منصة إكس", website.social.x]] as const

  return (
    <div className="site">
      <a className="st-skip" href="#site-main">تخطَّ إلى المحتوى</a>
      <div className="st-preview" role="region" aria-label="معاينة الموقع">
        <div className="st-preview-text">
          <strong>معاينة الموقع الإلكتروني</strong>
          <span>{hasDemoItems(catalog) ? "البيانات المعروضة تجريبية للمعاينة فقط، وتُمسح من لوحة التحكم." : "البيانات محفوظة في هذا المتصفح فقط، ولا تُرسل إلى أي خادم."}</span>
        </div>
        <div className="st-preview-actions">
          {previewIsEmpty(catalog) && <button type="button" className="st-preview-btn" onClick={loadPreviewDemo}><Sparkles size={15} aria-hidden="true" />تحميل بيانات تجريبية</button>}
          <Link href="/admin" className="st-preview-btn"><Globe size={15} aria-hidden="true" />لوحة التحكم</Link>
        </div>
      </div>
      {website.announcement && <div className="st-announce">{website.announcement}</div>}
      <header className="st-header">
        <div className="st-wrap st-header-inner">
          <Link href="/" className="st-brand" onClick={closeMenu}>
            <span className="st-brand-mark"><Image src="/brand/company-logo.webp" alt="" width={44} height={44} unoptimized /></span>
            <span className="st-brand-copy"><strong>{company.name}</strong>{company.tagline && <small>{company.tagline}</small>}</span>
          </Link>
          <nav className="st-nav" aria-label="القائمة الرئيسية">
            {pages.map(page => <Link key={page.id} href={page.href} aria-current={current === page.id ? "page" : undefined}>{page.label}</Link>)}
          </nav>
          <div className="st-header-actions">
            {tel && <a href={tel} className="st-btn st-btn-ghost st-btn-sm st-hide-narrow st-header-icon" aria-label={"اتصل بنا: " + company.phone} title={company.phone}><Phone size={16} aria-hidden="true" /></a>}
            {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener" className="st-btn st-btn-wa st-btn-sm st-hide-narrow st-header-icon" aria-label="تواصل عبر واتساب" title="واتساب"><MessageCircle size={16} aria-hidden="true" /><span>واتساب</span></a>}
            <Link href="/request" className="st-btn st-btn-primary st-btn-sm st-header-cta">اطلب خدمة</Link>
            <details className="st-menu" ref={menu}>
              <summary aria-label="فتح القائمة"><Menu size={22} aria-hidden="true" /></summary>
              <div className="st-menu-panel">
                <nav aria-label="قائمة الهاتف">
                  {pages.map(page => <Link key={page.id} href={page.href} aria-current={current === page.id ? "page" : undefined} onClick={closeMenu}>{page.label}</Link>)}
                </nav>
                <div className="st-menu-contact">
                  {tel && <a href={tel} className="st-btn st-btn-ghost"><Phone size={16} aria-hidden="true" /><span className="st-num">{company.phone}</span></a>}
                  {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener" className="st-btn st-btn-wa"><MessageCircle size={16} aria-hidden="true" />واتساب</a>}
                </div>
              </div>
            </details>
          </div>
        </div>
      </header>
      <main id="site-main" className="st-main">{children}</main>
      <footer className="st-footer">
        <div className="st-wrap st-footer-grid">
          <div className="st-footer-brand">
            <div className="st-brand">
              <span className="st-brand-mark"><Image src="/brand/company-logo.webp" alt="" width={44} height={44} unoptimized /></span>
              <span className="st-brand-copy"><strong>{company.name}</strong>{company.tagline && <small>{company.tagline}</small>}</span>
            </div>
            {website.heroSubtitle && <p>{website.heroSubtitle}</p>}
            {social.some(([, url]) => url) && <div className="st-social">{social.filter(([, url]) => url).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer noopener">{label}</a>)}</div>}
          </div>
          <div>
            <h3>صفحات الموقع</h3>
            <ul>
              {pages.map(page => <li key={page.id}><Link href={page.href}>{page.label}</Link></li>)}
              {website.showTracking && <li><Link href={trackHref()}>تتبّع طلبك</Link></li>}
            </ul>
          </div>
          <div>
            <h3>التواصل</h3>
            <ul className="st-footer-contact">
              {tel && <li><a href={tel}><Phone size={16} aria-hidden="true" /><span className="st-num">{company.phone}</span></a></li>}
              {whatsapp && <li><a href={whatsapp} target="_blank" rel="noreferrer noopener"><MessageCircle size={16} aria-hidden="true" /><span className="st-num">{company.whatsapp}</span></a></li>}
              {mail && <li><a href={mail}><Mail size={16} aria-hidden="true" /><span className="st-num">{company.email}</span></a></li>}
              {company.address && <li><span><MapPin size={16} aria-hidden="true" />{company.address}</span></li>}
              {company.hours && <li><span><Clock size={16} aria-hidden="true" />{company.hours}</span></li>}
              {!tel && !whatsapp && !mail && !company.address && <li className="st-footer-empty">أضف بيانات التواصل من إعدادات الشركة في لوحة التحكم.</li>}
            </ul>
          </div>
          <div>
            <h3>مناطق التغطية</h3>
            {settings.coverage.length > 0
              ? <ul className="st-footer-areas">{settings.coverage.map(area => <li key={area}>{area}</li>)}</ul>
              : <p className="st-footer-empty">أضف المناطق التي تغطيها الشركة من إعدادات لوحة التحكم.</p>}
          </div>
        </div>
        <div className="st-wrap st-footer-bottom">
          <span>© {year} {company.name}. جميع الحقوق محفوظة.</span>
          {company.taxNote && <span>{company.taxNote}</span>}
        </div>
      </footer>
      <div className="st-sticky" role="region" aria-label="تواصل سريع">
        {tel && <a href={tel} className="st-btn st-btn-ghost"><Phone size={18} aria-hidden="true" />اتصال</a>}
        {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener" className="st-btn st-btn-wa"><MessageCircle size={18} aria-hidden="true" />واتساب</a>}
        <Link href="/request" className="st-btn st-btn-primary">اطلب الآن</Link>
      </div>
    </div>
  )
}
