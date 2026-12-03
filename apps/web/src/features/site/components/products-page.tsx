"use client"

// Products index: every product category with the published products inside it.
import type { CatalogKind } from "@/features/catalog/model"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, coverImage } from "../model"
import { ContactBand, ItemCard, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead } from "./site-ui"

export function SiteProducts() {
  const settings = useSettings()
  const state = usePreviewState()
  const views = categoryViews(settings, state, "product")
  return (
    <SiteGuard page="products">
      <SitePageHead title="المنتجات" text="منتجات مختارة بسعر واضح. اطلب ما تحتاجه وسيصلك رقم مرجعي فوراً." />
      {views.length === 0
        ? <section className="st-section st-section--tight"><div className="st-wrap"><SiteEmptyCatalog kind="product" /></div></section>
        : views.map((view, index) => (
          <section key={view.category.id} className={"st-section" + (index % 2 === 0 ? " st-section--tight" : " st-section--tight st-section--white")}>
            <div className="st-wrap">
              <SectionHead title={view.category.name} text={view.category.description || undefined} />
              <div className="st-grid st-grid--4">{view.items.map(item => <ItemCard key={item.id} kind={"product" as CatalogKind} item={item} cover={coverImage(state.product.media[item.id] ?? [])} />)}</div>
            </div>
          </section>
        ))}
      <ContactBand />
    </SiteGuard>
  )
}
