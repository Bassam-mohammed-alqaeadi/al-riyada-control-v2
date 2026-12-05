"use client"

// One category with everything published inside it — the page a visitor reaches from a service or product card.
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { CatalogKind } from "@/features/catalog/model"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, findCategoryView, iconFor, kindPlural, kindRoute, pageVisible, visibleMedia } from "../model"
import { CategoryCard, ContactBand, ItemRow, SectionHead, SiteGuard, SiteMessage, SitePageHead } from "./site-ui"

export function SiteCategory({ kind, id }: { kind: CatalogKind; id: string }) {
  const settings = useSettings()
  const state = usePreviewState()
  const page = kind === "product" ? "products" : "services"
  const view = findCategoryView(settings, state, kind, id)
  if (!view) return <SiteMessage title="هذا التصنيف غير متاح" text="ربما تغيّر أو أُوقف نشره. تصفح التصنيفات الأخرى من الصفحة الرئيسية." />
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
