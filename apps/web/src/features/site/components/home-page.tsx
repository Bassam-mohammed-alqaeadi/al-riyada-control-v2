"use client"
// The home page: the promise, then the sections the owner arranged (services, the service guide, the reasons,
// products, plans, the owner's own statements, coverage and questions) in his order and without the ones he hid,
// and the closing call to action. The request steps sit in the hero card, so they are not repeated below.
import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, ClipboardList, MapPin, MessageCircle, Phone } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { whatsappUrl } from "@/features/business/model"
import { areaCount, categoryViews, contactLinks, coverImage, displayLimit, heroButtons, heroMedia, insectsOnPage, itemViews } from "../model"
import { CoverageChecker } from "./coverage-checker"
import { HeroMedia } from "./hero-media"
import { InsectLayer } from "./insect-layer"
import { ReviewsCarousel } from "./reviews-carousel"
import { ServiceGuide } from "./service-guide"
import { CategoryCard, ContactBand, CoverageList, FaqList, ItemCard, PlanCard, QuickLinks, ReviewsGrid, SectionHead, SiteEmptyCatalog, SiteGuard, StatsStrip, StepsList, TrustCards, WhyGrid } from "./site-ui"
import type { HomeSectionId } from "@/features/settings/model"

const productColumns = (count: number) => "st-grid st-grid--" + (count >= 4 ? "4" : count === 3 ? "3" : "2")

export function SiteHome() {
  const settings = useSettings()
  const state = usePreviewState()
  const { company, website } = settings
  const services = categoryViews(settings, state, "service")
  const products = itemViews(settings, state, "product")
  const bundles = itemViews(settings, state, "bundle")
  const title = website.heroTitle.trim() || company.name + (company.tagline ? " " + company.tagline : "")
  const { tel } = contactLinks(company)
  const whatsapp = company.whatsapp ? whatsappUrl(company.whatsapp, "مرحباً " + company.name + "، أرغب في الاستفسار عن خدماتكم.") : null
  const shown = products.slice(0, displayLimit(settings, "homeProducts"))
  const heroCtas = heroButtons(settings, state)
  const hero = heroMedia(settings, state)
  // Every section the owner knows: how it looks, or nothing at all when there is nothing to show in it.
  const section = (white: boolean) => "st-section" + (white ? " st-section--white" : "")
  const sections: Record<HomeSectionId, ((white: boolean) => ReactNode) | null> = {
    services: white => (
      <section className={section(white)} id="services">
        <div className="st-wrap">
          <SectionHead eyebrow="خدماتنا" title="اختر الخدمة التي تحتاجها" text="كل خدمة تظهر بسعرها إن كان ثابتاً، أو بعرض سعر بعد المعاينة." action={services.length > 0 ? <Link href="/services" className="st-link">كل الخدمات <ArrowLeft size={16} aria-hidden="true" /></Link> : undefined} />
          {services.length === 0 ? <SiteEmptyCatalog kind="service" /> : <div className="st-grid st-grid--3">{services.map(view => <CategoryCard key={view.category.id} view={view} kind="service" />)}</div>}
        </div>
      </section>
    ),
    guide: website.showGuide && services.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap st-narrow">
          <SectionHead eyebrow="مساعد اختيار الخدمة" title="لست متأكداً من الخدمة المناسبة؟" text="أجب عن ثلاثة أسئلة قصيرة لنعرض لك الخدمات الأقرب لما تحتاجه." />
          <ServiceGuide />
        </div>
      </section>
    ) : null,
    why: website.why.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead eyebrow="لماذا نحن" title="ما يميزنا" />
          <WhyGrid items={website.why} />
        </div>
      </section>
    ) : null,
    products: shown.length > 0 ? white => (
      <section className={section(white)} id="products">
        <div className="st-wrap">
          <SectionHead eyebrow="المنتجات" title="منتجات نوفرها لك" action={<Link href="/products" className="st-link">كل المنتجات <ArrowLeft size={16} aria-hidden="true" /></Link>} />
          <div className={productColumns(shown.length)}>{shown.map(view => <ItemCard key={view.item.id} kind="product" item={view.item} cover={coverImage(view.media)} />)}</div>
        </div>
      </section>
    ) : null,
    bundles: bundles.length > 0 ? white => (
      <section className={section(white)} id="bundles">
        <div className="st-wrap">
          <SectionHead eyebrow="الباقات والعقود" title="باقات جاهزة بسعر واضح" action={<Link href="/bundles" className="st-link">كل الباقات <ArrowLeft size={16} aria-hidden="true" /></Link>} />
          <div className="st-grid st-grid--3">{bundles.slice(0, displayLimit(settings, "homeBundles")).map(view => <PlanCard key={view.item.id} view={view} />)}</div>
        </div>
      </section>
    ) : null,
    trust: website.safety || website.guarantee ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead eyebrow="ما يهمك" title="السلامة والضمان" />
          <TrustCards safety={website.safety} guarantee={website.guarantee} />
        </div>
      </section>
    ) : null,
    reviews: website.reviews.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead eyebrow="آراء العملاء" title="ماذا يقول عملاؤنا" />
          {website.showReviewsCarousel && website.reviews.length > 1 ? <ReviewsCarousel reviews={website.reviews} /> : <ReviewsGrid reviews={website.reviews} />}
        </div>
      </section>
    ) : null,
    coverage: settings.coverage.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead eyebrow="مناطق التغطية" title="نصل إليك أينما كنت" />
          <CoverageList areas={settings.coverage} />
          {website.showCoverageCheck && <CoverageChecker />}
        </div>
      </section>
    ) : null,
    faq: website.faq.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap st-narrow">
          <SectionHead eyebrow="الأسئلة الشائعة" title="إجابات سريعة" action={<Link href="/faq" className="st-link">كل الأسئلة <ArrowLeft size={16} aria-hidden="true" /></Link>} />
          <FaqList items={website.faq.slice(0, displayLimit(settings, "homeFaq"))} />
        </div>
      </section>
    ) : null,
  }
  // The owner's order, without the sections he hid. The sections that are present alternate between the page
  // colour and white.
  const present = website.homeSections
    .filter(entry => entry.visible)
    .flatMap(entry => { const render = sections[entry.id]; return render ? [{ id: entry.id, render }] : [] })
  return (
    <SiteGuard page="home">
      <section className={"st-hero" + (hero ? " st-hero--media" : "")}>
        {hero && <HeroMedia media={hero} label={company.name} />}
        <InsectLayer mode={insectsOnPage(settings, "home", false) ? website.insects : "off"} />
        <div className="st-wrap st-hero-grid">
          <div className="st-hero-copy">
            <span className="st-eyebrow st-eyebrow--on-dark">{company.name}{company.tagline && " · " + company.tagline}</span>
            <h1>{title}</h1>
            {website.heroSubtitle && <p className="st-lead">{website.heroSubtitle}</p>}
            {website.promise && <p className="st-promise"><CheckCircle2 size={20} aria-hidden="true" />{website.promise}</p>}
            <div className="st-hero-actions">
              <Link href={heroCtas.primary.href} className="st-btn st-btn-primary st-btn-lg">{heroCtas.primary.label}<ArrowLeft size={18} aria-hidden="true" /></Link>
              {heroCtas.secondary && <Link href={heroCtas.secondary.href} className="st-btn st-btn-on-dark st-btn-lg">{heroCtas.secondary.label}</Link>}
            </div>
            {(tel || whatsapp) && (
              <div className="st-hero-contact">
                {tel && <a href={tel}><Phone size={17} aria-hidden="true" /><span className="st-num">{company.phone}</span></a>}
                {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener"><MessageCircle size={17} aria-hidden="true" />واتساب</a>}
              </div>
            )}
            <ul className="st-hero-points">
              <li><ClipboardList size={17} aria-hidden="true" />طلب مباشر برقم مرجعي</li>
              {whatsapp && <li><MessageCircle size={17} aria-hidden="true" />متابعة عبر واتساب</li>}
              {settings.coverage.length > 0 && <li><MapPin size={17} aria-hidden="true" />نخدم {areaCount(settings.coverage.length)}</li>}
            </ul>
            <QuickLinks views={services} limit={displayLimit(settings, "quickLinks")} />
          </div>
          {website.steps.length > 0 && (
            <aside className="st-hero-card" aria-label="خطوات الطلب">
              <h2>كيف تطلب الخدمة؟</h2>
              <StepsList steps={website.steps} compact />
              <Link href={heroCtas.primary.href} className="st-btn st-btn-primary st-btn-block">ابدأ الطلب</Link>
            </aside>
          )}
        </div>
      </section>
      {website.stats.length > 0 && <section className="st-stats-band"><div className="st-wrap"><StatsStrip stats={website.stats} /></div></section>}
      {present.map((entry, index) => <Fragment key={entry.id}>{entry.render(index % 2 === 1)}</Fragment>)}
      <ContactBand />
    </SiteGuard>
  )
}
