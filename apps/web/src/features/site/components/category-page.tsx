"use client"

// One category with everything published inside it — the page a visitor reaches from a service or product card.
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { CatalogKind } from "@/features/catalog/model"
import { useSiteCatalog } from "../public-api"
import { categoryViews, findCategoryView, iconFor, kindPlural, kindRoute, pageVisible, visibleMedia } from "../model"
import { CategoryCard, ContactBand, ItemRow, SectionHead, SiteCatalogNotice, SiteGuard, SiteMessage, SitePageHead } from "./site-ui"

export function SiteCategory({ kind, id }: { kind: CatalogKind; id: string }) {
  const { settings, state, status, retry } = useSiteCatalog()
  const page = kind === "product" ? "products" : kind === "bundle" ? "bundles" : "services"
  const view = findCategoryView(settings, state, kind, id)
  if (!view && status !== "ready") return (
    <section className="st-section st-section--tight"><div className="st-wrap"><SiteCatalogNotice status={status} onRetry={retry} /></div></section>
  )
  if (!view) return <SiteMessage title="هذا التصنيف غير متاح" text="تصفح بقية التصنيفات من الصفحة الرئيسية." />
  const others = categoryViews(settings, state, kind).filter(entry => entry.category.id !== id).slice(0, 3)
  return (
    <SiteGuard page={page}>
      <SitePageHead title={view.category.name} text={view.category.description || undefined} crumb={{ label: kindPlural[kind], href: kindRoute[kind] }} icon={iconFor(view.category.name, kind)} />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          <div className="st-list">{view.items.map(item => <ItemRow key={item.id} view={{ kind, item, category: view.category, media: visibleMedia(settings, item, state[kind].media[item.id] ?? []) }} />)}</div>
        </div>
      </section>
      {others.length > 0 && pageVisible(settings, page) && (
        <section className="st-section st-section--white">
          <div className="st-wrap">
            <SectionHead title={"تصنيفات أخرى من " + kindPlural[kind]} action={<Link href={kindRoute[kind]} className="st-link">كل {kindPlural[kind]} <ArrowLeft size={16} aria-hidden="true" /></Link>} />
            <div className="st-grid st-grid--3">{others.map(entry => <CategoryCard key={entry.category.id} view={entry} kind={kind} />)}</div>
          </div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
