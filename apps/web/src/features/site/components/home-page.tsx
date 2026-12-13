"use client"
// The home page: a calm hero with one clear action, the trust numbers, how ordering works, then the sections
// the owner arranged in his order and without the ones he hid, and the closing call to action.
import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft, ClipboardList, MapPin, MessageCircle } from "lucide-react"
import { whatsappUrl } from "@/features/business/model"
import { useSiteCatalog } from "../public-api"
import { areaCount, categoryViews, contactLinks, coverImage, displayLimit, heroButtons, heroMedia, itemViews } from "../model"
import { CoverageChecker } from "./coverage-checker"
import { HeroMedia } from "./hero-media"
import { ReviewsCarousel } from "./reviews-carousel"
import { ServiceGuide } from "./service-guide"
import { CategoryCard, ContactBand, CoverageList, FaqList, ItemCard, PlanCard, QuickLinks, ReviewsGrid, SectionHead, SiteCatalogNotice, SiteEmptyCatalog, SiteGuard, StatsStrip, StepsList, TrustCards, WhyGrid } from "./site-ui"
import type { HomeSectionId } from "@/features/settings/model"

const productColumns = (count: number) => "st-grid st-grid--" + (count >= 4 ? "4" : count === 3 ? "3" : "2")

export function SiteHome() {
  const { settings, state, status, retry } = useSiteCatalog()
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
          <SectionHead title="خدماتنا" action={services.length > 0 ? <Link href="/services" className="st-link">كل الخدمات <ArrowLeft size={16} aria-hidden="true" /></Link> : undefined} />
          <QuickLinks views={services} limit={displayLimit(settings, "quickLinks")} />
          {services.length === 0
            ? status === "ready" ? <SiteEmptyCatalog kind="service" /> : <SiteCatalogNotice status={status} onRetry={retry} />
            : <div className="st-grid st-grid--3">{services.map(view => <CategoryCard key={view.category.id} view={view} kind="service" />)}</div>}
        </div>
      </section>
    ),
    guide: website.showGuide && services.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap st-narrow">
          <SectionHead title="لست متأكداً مما تحتاجه؟" text="ثلاثة أسئلة قصيرة، ونقترح عليك الخدمة الأقرب." />
          <ServiceGuide />
        </div>
      </section>
    ) : null,
    why: website.why.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead title="لماذا نحن؟" />
          <WhyGrid items={website.why} />
        </div>
      </section>
    ) : null,
    products: shown.length > 0 ? white => (
      <section className={section(white)} id="products">
        <div className="st-wrap">
          <SectionHead title="منتجاتنا" action={<Link href="/products" className="st-link">كل المنتجات <ArrowLeft size={16} aria-hidden="true" /></Link>} />
          <div className={productColumns(shown.length)}>{shown.map(view => <ItemCard key={view.item.id} kind="product" item={view.item} cover={coverImage(view.media)} />)}</div>
        </div>
      </section>
    ) : null,
    bundles: bundles.length > 0 ? white => (
      <section className={section(white)} id="bundles">
        <div className="st-wrap">
          <SectionHead title="الباقات والعقود" action={<Link href="/bundles" className="st-link">كل الباقات <ArrowLeft size={16} aria-hidden="true" /></Link>} />
          <div className="st-grid st-grid--3">{bundles.slice(0, displayLimit(settings, "homeBundles")).map(view => <PlanCard key={view.item.id} view={view} />)}</div>
        </div>
      </section>
    ) : null,
    trust: website.safety || website.guarantee ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead title="السلامة والضمان" />
          <TrustCards safety={website.safety} guarantee={website.guarantee} />
        </div>
      </section>
    ) : null,
    reviews: website.reviews.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead title="آراء عملائنا" />
          {website.showReviewsCarousel && website.reviews.length > 1 ? <ReviewsCarousel reviews={website.reviews} /> : <ReviewsGrid reviews={website.reviews} />}
        </div>
      </section>
    ) : null,
    coverage: settings.coverage.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap">
          <SectionHead title="مناطق خدمتنا" />
          <CoverageList areas={settings.coverage} />
          {website.showCoverageCheck && <CoverageChecker />}
        </div>
      </section>
    ) : null,
    faq: website.faq.length > 0 ? white => (
      <section className={section(white)}>
        <div className="st-wrap st-narrow">
          <SectionHead title="أسئلة شائعة" action={<Link href="/faq" className="st-link">كل الأسئلة <ArrowLeft size={16} aria-hidden="true" /></Link>} />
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
        <div className="st-wrap st-hero-grid">
          <div className="st-hero-copy">
            <h1>{title}</h1>
            {website.heroSubtitle && <p className="st-lead">{website.heroSubtitle}</p>}
            {website.promise && <p className="st-promise">{website.promise}</p>}
            <div className="st-hero-actions">
              <Link href={heroCtas.primary.href} className="st-btn st-btn-primary st-btn-lg">{heroCtas.primary.label}<ArrowLeft size={18} aria-hidden="true" /></Link>
              {heroCtas.secondary && <Link href={heroCtas.secondary.href} className="st-hero-secondary">{heroCtas.secondary.label}</Link>}
            </div>
          </div>
          <aside className="st-hero-trust" aria-label="لماذا يطلب العملاء منا">
            <ul className="st-hero-points">
              <li><ClipboardList size={18} aria-hidden="true" /><span><strong>طلب مباشر</strong> برقم مرجعي يصلك فوراً</span></li>
              {whatsapp && <li><MessageCircle size={18} aria-hidden="true" /><span><strong>متابعة واتساب</strong> حتى تنفيذ الخدمة</span></li>}
              {settings.coverage.length > 0 && <li><MapPin size={18} aria-hidden="true" /><span><strong>نخدم {areaCount(settings.coverage.length)}</strong> ونصل إلى موقعك</span></li>}
            </ul>
            {tel && <a className="st-hero-phone" href={tel}>أو اتصل بنا: <span className="st-num">{company.phone}</span></a>}
          </aside>
        </div>
      </section>
      {website.stats.length > 0 && <section className="st-stats-band"><div className="st-wrap"><StatsStrip stats={website.stats} /></div></section>}
      {website.steps.length > 0 && (
        <section className="st-section st-section--tight">
          <div className="st-wrap">
            <SectionHead title="كيف نعمل؟" />
            <StepsList steps={website.steps} />
          </div>
        </section>
      )}
      {status !== "ready" && !present.some(entry => entry.id === "services") && (
        <section className="st-section st-section--tight"><div className="st-wrap"><SiteCatalogNotice status={status} onRetry={retry} /></div></section>
      )}
      {present.map((entry, index) => <Fragment key={entry.id}>{entry.render(index % 2 === 1)}</Fragment>)}
      <ContactBand />
    </SiteGuard>
  )
}
