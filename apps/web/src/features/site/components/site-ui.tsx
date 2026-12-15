"use client"

// Shared pieces of the public website. Everything shown here comes from the owner's settings and catalog; nothing
// is hard-coded about the company. Plain elements styled by site.css; no component library is added.
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft, BadgeCheck, Bug, Building2, Bird, Check, ChevronDown, Droplets, Home, Layers, LayoutGrid, List, MapPin, Package, Rat, Search, ShieldCheck, Sparkles, SprayCan, Star, Trees, Wrench, X, type LucideIcon } from "lucide-react"
import { useIndicator } from "@/lib/use-indicator"
import { useSettings } from "@/features/settings/store"
import { mediaThumb, type CatalogItem, type CatalogKind, type CatalogMedia } from "@/features/catalog/model"
import { CATALOG_SORTS, catalogSortLabels, coverImage, excerpt, formatStatNumber, iconFor, kindCount, kindPlural, kindRoute, pageVisible, priceLabel, propertyRows, splitStatValue, type CatalogSort, type CategoryView, type ItemView, type SiteIcon } from "../model"
import { useReducedMotion } from "../use-reduced-motion"
import type { WebsitePageId, WebsiteReview, WebsiteStat, WebsiteWhy } from "@/features/settings/model"

const COUNT_MS = 1200
const noopSubscribe = () => () => {}

/** One figure of the owner. With counters on, the number inside the figure counts up once when it comes into view;
 *  everything around the number stays as the owner wrote it, and with less motion the figure is shown as it is. */
function StatValue({ value, count }: { value: string; count: boolean }) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState<{ value: string; number: number } | null>(null)
  useEffect(() => {
    const node = ref.current
    const parts = splitStatValue(value)
    if (!node || !parts || !count || reduced || typeof IntersectionObserver === "undefined") return
    let frame = 0
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.max(0, Math.min(1, (now - start) / COUNT_MS))
        setShown({ value, number: progress >= 1 ? parts.value : parts.value * (1 - Math.pow(1 - progress, 3)) })
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.35 })
    observer.observe(node)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value, count, reduced])
  const parts = splitStatValue(value)
  // The page arrives with the owner's figure. In the browser the counter takes over and starts from zero, so the
  // figure never flashes its final value before counting; without the counter it stays as the owner wrote it.
  const client = useSyncExternalStore(noopSubscribe, () => true, () => false)
  const counting = client && count && !reduced && parts !== null && typeof IntersectionObserver !== "undefined"
  const number = !reduced && shown !== null && shown.value === value ? shown.number : counting ? 0 : null
  return (
    <strong className="st-num">
      <span className="st-sr">{value}</span>
      <span ref={ref} aria-hidden="true">{parts !== null && number !== null ? parts.prefix + formatStatNumber(number, parts) + parts.suffix : value}</span>
    </strong>
  )
}

const icons: Record<SiteIcon, LucideIcon> = { bug: Bug, rat: Rat, bird: Bird, spray: SprayCan, droplets: Droplets, wrench: Wrench, sparkles: Sparkles, trees: Trees, home: Home, building: Building2, package: Package, layers: Layers, shield: ShieldCheck }

export function SiteIconView({ icon, size = 22 }: { icon: SiteIcon; size?: number }) {
  const Icon = icons[icon]
  return <Icon size={size} aria-hidden="true" />
}

/** A page the owner switched off in the website settings is not shown. */
export function SiteGuard({ page, children }: { page: WebsitePageId; children: ReactNode }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  if (!pageVisible(settings, page)) return <SiteMessage title="هذه الصفحة غير متاحة حالياً" text="عد إلى الصفحة الرئيسية، أو تواصل معنا." />
  return <>{children}</>
}

export function SiteMessage({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <section className="st-section st-section--tight">
      <div className="st-wrap">
        <div className="st-message">
          <h1>{title}</h1>
          <p>{text}</p>
          {action ?? <Link href="/" className="st-btn st-btn-navy">العودة إلى الرئيسية</Link>}
        </div>
      </div>
    </section>
  )
}

/** The catalog itself is on its way, or could not be loaded: said plainly, with a way to try again, instead of
 *  an empty page that looks like the company offers nothing. */
export function SiteCatalogNotice({ status, onRetry }: { status: "loading" | "error"; onRetry: () => void }) {
  if (status === "loading") return <p className="st-search-empty" role="status">جاري تحميل الكتالوج…</p>
  return (
    <div className="st-search-empty" role="alert">
      <p>تعذر تحميل الكتالوج الآن. تحقق من اتصالك، أو تواصل معنا مباشرة وسنساعدك.</p>
      <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={onRetry}>إعادة المحاولة</button>
    </div>
  )
}

export function SitePageHead({ title, text, crumb, icon }: { title: string; text?: string; crumb?: { label: string; href: string }; icon?: SiteIcon }) {
  return (
    <section className="st-pagehead">
      <div className="st-wrap">
        <nav className="st-crumbs" aria-label="مسار الصفحة">
          <Link href="/">الرئيسية</Link>
          {crumb && <><span aria-hidden="true">/</span><Link href={crumb.href}>{crumb.label}</Link></>}
          <span aria-hidden="true">/</span><span aria-current="page">{title}</span>
        </nav>
        <div className="st-pagehead-title">
          {icon && <span className="st-pagehead-icon"><SiteIconView icon={icon} size={28} /></span>}
          <h1>{title}</h1>
        </div>
        {text && <p className="st-lead">{text}</p>}
      </div>
    </section>
  )
}

export function SectionHead({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="st-head">
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {action && <div className="st-head-action">{action}</div>}
    </div>
  )
}

export function PriceTag({ item, large }: { item: CatalogItem; large?: boolean }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const fixed = item.price_mode === "fixed" && item.amount !== null
  // A published item carries its own currency from the server; the settings currency is the preview's.
  const currency = process.env.NODE_ENV === "production" && item.currency_code ? item.currency_code : settings.company.currency
  return <span className={"st-price" + (fixed ? "" : " st-price--quote") + (large ? " st-price--large" : "")}>{priceLabel(item, currency, settings.website.showPrices)}</span>
}

export function ItemThumb({ kind, item, cover }: { kind: CatalogKind; item: CatalogItem; cover?: CatalogMedia }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const category = settings.categories[kind].find(entry => entry.id === item.type_id)
  // While the picture loads, the frame shows a calm shimmer; the picture fades in once it arrives. Without
  // JavaScript the picture is shown as it is, with no waiting state at all.
  const [ready, setReady] = useState(false)
  const ref = useCallback((node: HTMLImageElement | null) => { if (node && node.complete) setReady(true) }, [])
  if (cover) {
    // Owner-uploaded files and external links are served as they are; no image optimizer applies.
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} className={"st-thumb-img" + (ready ? "" : " st-thumb-img--loading")} src={mediaThumb(cover)} alt="" loading="lazy" onLoad={() => setReady(true)} />
  }
  return <span className="st-thumb-icon"><SiteIconView icon={iconFor(category?.name ?? item.category ?? "", kind)} size={34} /></span>
}

/** One catalog item as a card. In a comparison strip (`compare`) it shows up to three key properties, a larger
 *  price and the one primary action, so services and bundles can be weighed side by side; everywhere else it
 *  keeps its two properties and its small navy action. The price is the fixed amount, or «حسب الطلب». */
export function ItemCard({ kind, item, cover, compare }: { kind: CatalogKind; item: CatalogItem; cover?: CatalogMedia; compare?: boolean }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const category = settings.categories[kind].find(entry => entry.id === item.type_id)
  const rows = propertyRows(category, item).slice(0, compare ? 3 : 2)
  const href = "/item/" + item.id
  return (
    <article className={"st-card st-item" + (compare ? " st-item--compare" : "")}>
      <Link href={href} className="st-item-media" aria-label={item.name}><ItemThumb kind={kind} item={item} cover={cover} /></Link>
      <div className="st-item-body">
        {(category?.name ?? item.category) && <span className="st-chip">{category?.name ?? item.category}</span>}
        <h3><Link href={href}>{item.name}</Link></h3>
        {item.description && <p>{excerpt(item.description, 110)}</p>}
        {rows.length > 0 && <ul className="st-tags">{rows.map(row => <li key={row.label}><span>{row.label}:</span> {row.value}</li>)}</ul>}
        <div className="st-item-foot">
          <PriceTag item={item} />
          <Link href={"/request?item=" + item.id} className={compare ? "st-btn st-btn-primary" : "st-btn st-btn-navy st-btn-sm"}>اطلب الآن</Link>
        </div>
      </div>
    </article>
  )
}

export function CategoryCard({ view, kind }: { view: CategoryView; kind: CatalogKind }) {
  const href = kindRoute[kind] + "/" + view.category.id
  const count = kindCount(kind, view.items.length)
  return (
    <article className="st-card st-cat">
      <div className="st-cat-head">
        <span className="st-cat-icon"><SiteIconView icon={iconFor(view.category.name, kind)} size={26} /></span>
        <div>
          <h3><Link href={href}>{view.category.name}</Link></h3>
          <small>{count}</small>
        </div>
      </div>
      {view.category.description && <p className="st-cat-desc">{excerpt(view.category.description, 120)}</p>}
      <ul className="st-cat-list">
        {view.items.slice(0, 3).map(item => (
          <li key={item.id}><Link href={"/item/" + item.id}><span>{item.name}</span><PriceTag item={item} /></Link></li>
        ))}
      </ul>
      <Link href={href} className="st-link">عرض كل {kindPlural[kind]} <ArrowLeft size={16} aria-hidden="true" /></Link>
    </article>
  )
}

/** A service, product or bundle in a list: details on one side, price and actions on the other. */
export function ItemRow({ view }: { view: ItemView }) {
  const { kind, item, category, media } = view
  const rows = propertyRows(category, item)
  const cover = coverImage(media)
  return (
    <article className="st-card st-row">
      <Link href={"/item/" + item.id} className="st-row-media" aria-label={item.name}><ItemThumb kind={kind} item={item} cover={cover} /></Link>
      <div className="st-row-body">
        <h3><Link href={"/item/" + item.id}>{item.name}</Link></h3>
        {item.description && <p>{excerpt(item.description, 220)}</p>}
        {rows.length > 0 && <ul className="st-tags">{rows.map(row => <li key={row.label}><span>{row.label}:</span> {row.value}</li>)}</ul>}
      </div>
      <div className="st-row-side">
        <PriceTag item={item} large />
        <Link href={"/request?item=" + item.id} className="st-btn st-btn-primary">اطلب الآن</Link>
        <Link href={"/item/" + item.id} className="st-btn st-btn-ghost st-btn-sm">التفاصيل</Link>
      </div>
    </article>
  )
}

export function PlanCard({ view }: { view: ItemView }) {
  const { item, category, media } = view
  const rows = propertyRows(category, item)
  const cover = coverImage(media)
  return (
    <article className="st-card st-plan">
      {cover && <span className="st-plan-media"><ItemThumb kind="bundle" item={item} cover={cover} /></span>}
      <h3>{item.name}</h3>
      {item.description && <p className="st-plan-desc">{excerpt(item.description, 160)}</p>}
      <PriceTag item={item} large />
      {rows.length > 0 && <ul className="st-plan-list">{rows.map(row => <li key={row.label}><Check size={17} aria-hidden="true" /><span><b>{row.label}:</b> {row.value}</span></li>)}</ul>}
      <Link href={"/request?item=" + item.id} className="st-btn st-btn-primary st-btn-block">اطلب الباقة</Link>
    </article>
  )
}

export function StepsList({ steps, compact }: { steps: { id: string; title: string; description: string }[]; compact?: boolean }) {
  if (steps.length === 0) return null
  return (
    <ol className={"st-steps" + (compact ? " st-steps--compact" : "")}>
      {steps.map((step, index) => (
        <li key={step.id}>
          <span className="st-step-num st-num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div><strong>{step.title}</strong><p>{step.description}</p></div>
        </li>
      ))}
    </ol>
  )
}

/** Questions that open one by one. Each question is a button and each answer a region, so the open state is
 *  announced and the answer can be read in the page's own order; the answer grows and shrinks with its content. */
export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const base = useId()
  const [open, setOpen] = useState<string[]>([])
  const toggle = (id: string) => setOpen(current => current.includes(id) ? current.filter(entry => entry !== id) : [...current, id])
  return (
    <div className="st-faq">
      {items.map(entry => {
        const expanded = open.includes(entry.id)
        return (
          <div key={entry.id} className="st-faq-item" data-open={expanded || undefined}>
            <h3>
              <button type="button" className="st-faq-q" id={base + "-q-" + entry.id} aria-expanded={expanded} aria-controls={base + "-a-" + entry.id} onClick={() => toggle(entry.id)}>
                <span>{entry.question}</span><ChevronDown size={20} aria-hidden="true" />
              </button>
            </h3>
            <div className="st-faq-a" id={base + "-a-" + entry.id} role="region" aria-labelledby={base + "-q-" + entry.id}>
              <div><p>{entry.answer}</p></div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CoverageList({ areas }: { areas: string[] }) {
  return <ul className="st-chips">{areas.map(area => <li key={area}><MapPin size={15} aria-hidden="true" />{area}</li>)}</ul>
}

/** Statements only the owner can make: materials and safety, and the guarantee. Hidden while they are empty. */
export function TrustCards({ safety, guarantee }: { safety: string; guarantee: string }) {
  return (
    <div className="st-grid st-grid--2">
      {safety && <article className="st-card st-trust"><span className="st-trust-icon"><ShieldCheck size={24} /></span><div><h3>السلامة والمواد</h3><p>{safety}</p></div></article>}
      {guarantee && <article className="st-card st-trust"><span className="st-trust-icon"><BadgeCheck size={24} /></span><div><h3>الضمان</h3><p>{guarantee}</p></div></article>}
    </div>
  )
}

export function StatsStrip({ stats }: { stats: WebsiteStat[] }) {
  const settings = useSettings(process.env.NODE_ENV === "production")
  if (stats.length === 0) return null
  const count = settings.website.showCounters
  return <ul className="st-stats">{stats.map(stat => <li key={stat.id}><StatValue value={stat.value} count={count} /><span>{stat.label}</span></li>)}</ul>
}

/** A row of cards that fills the width whatever their number: four cards stand in one row, two in two columns. */
const autoGrid = (count: number) => "st-grid " + (count === 1 ? "st-grid--1" : "st-grid--auto")

export function ReviewsGrid({ reviews }: { reviews: WebsiteReview[] }) {
  return (
    <div className={autoGrid(reviews.length)}>
      {reviews.map(review => (
        <article key={review.id} className="st-card st-review">
          <div className="st-stars" aria-label={"تقييم " + review.rating + " من 5"}>{[1, 2, 3, 4, 5].map(value => <Star key={value} size={16} aria-hidden="true" data-on={value <= review.rating ? "true" : "false"} />)}</div>
          <p>«{review.text}»</p>
          <footer><strong>{review.name}</strong>{review.area && <small>{review.area}</small>}</footer>
        </article>
      ))}
    </div>
  )
}

/** The owner's own reasons to choose the company. Hidden while the list is empty. */
export function WhyGrid({ items }: { items: WebsiteWhy[] }) {
  return (
    <div className={autoGrid(items.length)}>
      {items.map(entry => (
        <article key={entry.id} className="st-card st-why">
          <span className="st-why-icon" aria-hidden="true"><Check size={18} /></span>
          <h3>{entry.title}</h3>
          <p>{entry.description}</p>
        </article>
      ))}
    </div>
  )
}

/** Direct links to the service categories, so a visitor reaches the right page from the first screen. */
export function QuickLinks({ views, limit = 6 }: { views: CategoryView[]; limit?: number }) {
  if (views.length === 0) return null
  return (
    <nav className="st-quick" aria-label="وصول سريع إلى الخدمات">
      {views.slice(0, limit).map(view => (
        <Link key={view.category.id} href={kindRoute.service + "/" + view.category.id}>
          <SiteIconView icon={iconFor(view.category.name, "service")} size={16} />
          {view.category.name}
        </Link>
      ))}
    </nav>
  )
}

/** A search field for one catalog kind; the page decides what to show for the text. */
export function CatalogSearch({ value, onChange, label }: { value: string; onChange: (next: string) => void; label: string }) {
  return (
    <div className="st-search">
      <Search size={18} aria-hidden="true" />
      <input type="search" value={value} onChange={event => onChange(event.target.value)} placeholder={label} aria-label={label} />
      {value && <button type="button" onClick={() => onChange("")} aria-label="مسح البحث"><X size={16} aria-hidden="true" /></button>}
    </div>
  )
}

export type CatalogView = "categories" | "grid" | "list"
const viewLabels: Record<CatalogView, string> = { categories: "تصنيفات", grid: "بطاقات", list: "قائمة" }
const viewIcons: Record<CatalogView, ReactNode> = { categories: <Layers size={17} aria-hidden="true" />, grid: <LayoutGrid size={17} aria-hidden="true" />, list: <List size={17} aria-hidden="true" /> }

/** Search, order and view for one catalog list. The order and the view are the visitor's own choice for this visit. */
export function CatalogToolbar({ query, onQuery, label, sort, onSort, views, view, onView, count }: {
  query: string; onQuery: (next: string) => void; label: string
  sort: CatalogSort; onSort: (next: CatalogSort) => void
  views?: readonly CatalogView[]; view?: CatalogView; onView?: (next: CatalogView) => void
  count?: string
}) {
  const marker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', view ?? "", { marker: "st-seg-indicator", prefix: "st" })
  return (
    <div className="st-toolbar">
      <CatalogSearch value={query} onChange={onQuery} label={label} />
      <div className="st-toolbar-tools">
        <label className="st-sort">
          <span>الترتيب</span>
          <select value={sort} onChange={event => onSort(event.target.value as CatalogSort)}>
            {CATALOG_SORTS.map(key => <option key={key} value={key}>{catalogSortLabels[key]}</option>)}
          </select>
        </label>
        {views && view && onView && (
          <div className="st-seg st-view" ref={marker} role="group" aria-label="طريقة العرض">
            {views.map(option => <button key={option} type="button" aria-pressed={view === option} onClick={() => onView(option)}>{viewIcons[option]}{viewLabels[option]}</button>)}
          </div>
        )}
      </div>
      {count && <p className="st-toolbar-count" role="status">{count}</p>}
    </div>
  )
}

/** Shown while the catalog has nothing published: one line and the request form as the next step. */
export function SiteEmptyCatalog({ kind }: { kind: CatalogKind }) {
  return (
    <div className="st-message st-message--soft">
      <h3>لا توجد {kindPlural[kind]} منشورة حالياً</h3>
      <p>أرسل طلبك وسنتواصل معك.</p>
      <Link href="/request" className="st-btn st-btn-primary">أرسل طلباً</Link>
    </div>
  )
}

export function ContactBand() {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const { company } = settings
  return (
    <section className="st-section">
      <div className="st-wrap">
        <div className="st-band">
          <div>
            <h2>أرسل طلبك من الموقع</h2>
            <p>يصلك رقم مرجعي فوراً بعد الإرسال.</p>
            {company.phone && <p className="st-band-phone st-num">{company.phone}</p>}
          </div>
          <div className="st-band-actions">
            <Link href="/request" className="st-btn st-btn-primary st-btn-lg">اطلب خدمة الآن</Link>
            <Link href="/contact" className="st-btn st-btn-on-dark st-btn-lg">تواصل معنا</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
