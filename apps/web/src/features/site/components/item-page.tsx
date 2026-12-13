"use client"

// One product, service or bundle in full: pictures, description, the properties of its category, and the request action.
import Link from "next/link"
import { ArrowLeft, ClipboardList, FileText, MapPin, MessageCircle, Tag } from "lucide-react"
import { mediaSrc, videoEmbedUrl, videoPoster } from "@/features/catalog/model"
import { useSiteCatalog } from "../public-api"
import { whatsappUrl } from "@/features/business/model"
import { areaCount, coverImage, findItem, hasFixedPrice, itemViews, kindPlural, kindRoute, propertyRows } from "../model"
import { ItemGallery } from "./item-gallery"
import { ContactBand, FaqList, ItemCard, ItemThumb, PriceTag, SectionHead, SiteCatalogNotice, SiteGuard, SiteMessage } from "./site-ui"
import { useDetailTransition } from "./card-detail-transition"

export function SiteItem({ id }: { id: string }) {
  const { settings, state, status, retry } = useSiteCatalog()
  const view = findItem(settings, state, id)
  // The names this page's picture and title carry when the visitor arrived from the card; null otherwise.
  const transition = useDetailTransition(view?.item.id ?? "")
  if (!view && status !== "ready") return (
    <section className="st-section st-section--tight"><div className="st-wrap"><SiteCatalogNotice status={status} onRetry={retry} /></div></section>
  )
  if (!view) return <SiteMessage title="هذا العنصر غير متاح" text="تصفح خدماتنا ومنتجاتنا من الصفحة الرئيسية." />
  const { kind, item, category, media } = view
  const page = kind === "product" ? "products" : kind === "service" ? "services" : "bundles"
  const images = media.filter(entry => entry.media_kind === "image")
  const videos = media.filter(entry => entry.media_kind === "video")
  const documents = media.filter(entry => entry.media_kind === "document")
  const rows = propertyRows(category, item)
  const related = category ? itemViews(settings, state, kind).filter(entry => entry.category?.id === category.id && entry.item.id !== item.id).slice(0, 4) : []
  const whatsapp = settings.company.whatsapp ? whatsappUrl(settings.company.whatsapp, "مرحباً " + settings.company.name + "، أرغب في الاستفسار عن: " + item.name + ".") : null
  const questions = settings.website.faq.slice(0, 3)
  return (
    <SiteGuard page={page}>
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          <nav className="st-crumbs st-crumbs--light" aria-label="مسار الصفحة">
            <Link href="/">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <Link href={kindRoute[kind]}>{kindPlural[kind]}</Link>
            {category && <><span aria-hidden="true">/</span><Link href={kindRoute[kind] + "/" + category.id}>{category.name}</Link></>}
            <span aria-hidden="true">/</span>
            <span aria-current="page">{item.name}</span>
          </nav>
          <div className="st-detail st-detail-enter">
            <div className="st-gallery" style={transition ? { viewTransitionName: transition.image } : undefined}>
              <ItemGallery images={images} name={item.name} fallback={<ItemThumb kind={kind} item={item} />} />
              {videos.map(video => {
                const embed = videoEmbedUrl(video.url)
                return embed
                  ? <iframe key={video.id} className="st-video" src={embed} title={video.title ?? item.name} loading="lazy" allowFullScreen referrerPolicy="no-referrer" />
                  : <video key={video.id} className="st-video" src={mediaSrc(video)} poster={videoPoster(video) ?? undefined} controls preload="metadata" aria-label={video.title ?? item.name} />
              })}
              {documents.length > 0 && (
                <ul className="st-docs">
                  {documents.map(document => <li key={document.id}><a href={mediaSrc(document)} target="_blank" rel="noreferrer noopener"><FileText size={17} aria-hidden="true" />{document.title ?? "ملف مرفق"}</a></li>)}
                </ul>
              )}
            </div>
            <div className="st-detail-info">
              {category && <Link href={kindRoute[kind] + "/" + category.id} className="st-chip">{category.name}</Link>}
              <h1 style={transition ? { viewTransitionName: transition.title } : undefined}>{item.name}</h1>
              {item.name_en && <p className="st-en" dir="ltr" lang="en">{item.name_en}</p>}
              <PriceTag item={item} large />
              {item.description && <p className="st-detail-text">{item.description}</p>}
              {item.description_en && <p className="st-en" dir="ltr" lang="en">{item.description_en}</p>}
              {rows.length > 0 && <dl className="st-props">{rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>}
              <div className="st-detail-actions">
                <Link href={"/request?item=" + item.id} className="st-btn st-btn-primary st-btn-lg">اطلب الآن</Link>
                {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer noopener" className="st-btn st-btn-wa st-btn-lg"><MessageCircle size={18} aria-hidden="true" />استفسر عبر واتساب</a>}
              </div>
              <ul className="st-assure">
                <li><ClipboardList size={16} aria-hidden="true" />طلب مباشر برقم مرجعي</li>
                <li><Tag size={16} aria-hidden="true" />{hasFixedPrice(item) ? "سعر ثابت معلن" : "عرض سعر بعد المعاينة"}</li>
                {settings.coverage.length > 0 && <li><MapPin size={16} aria-hidden="true" />نخدم {areaCount(settings.coverage.length)}</li>}
              </ul>
              {settings.company.terms && <details className="st-terms"><summary>الشروط</summary><p>{settings.company.terms}</p></details>}
            </div>
          </div>
        </div>
      </section>
      {questions.length > 0 && (
        <section className="st-section st-section--white">
          <div className="st-wrap st-narrow">
            <SectionHead eyebrow="الأسئلة الشائعة" title="أسئلة قد تهمك" action={<Link href="/faq" className="st-link">كل الأسئلة <ArrowLeft size={16} aria-hidden="true" /></Link>} />
            <FaqList items={questions} />
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className={"st-section" + (questions.length > 0 ? "" : " st-section--white")}>
          <div className="st-wrap">
            <SectionHead title="من نفس التصنيف" />
            <div className="st-grid st-grid--4">{related.map(entry => <ItemCard key={entry.item.id} kind={kind} item={entry.item} cover={coverImage(entry.media)} />)}</div>
          </div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
