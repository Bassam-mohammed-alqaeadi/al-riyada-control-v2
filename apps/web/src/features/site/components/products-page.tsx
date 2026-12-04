"use client"
// Products index: every product category with the published products inside it. A search across all published
// products replaces the categories while the visitor is typing.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, coverImage, itemViews, matchesQuery, visibleMedia } from "../model"
import { CatalogSearch, ContactBand, ItemCard, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead } from "./site-ui"

const columns = (count: number) => "st-grid st-grid--" + (count >= 4 ? "4" : count === 3 ? "3" : "2")

export function SiteProducts() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const searching = query.trim().length > 0
  const views = categoryViews(settings, state, "product")
  const all = itemViews(settings, state, "product")
  const results = searching ? all.filter(view => matchesQuery(view, query)) : []
  return (
    <SiteGuard page="products">
      <SitePageHead title="المنتجات" text="منتجات مختارة بسعر واضح. اطلب ما تحتاجه وسيصلك رقم مرجعي فوراً." />
      {all.length === 0
        ? <section className="st-section st-section--tight"><div className="st-wrap"><SiteEmptyCatalog kind="product" /></div></section>
        : (
          <>
            <section className="st-section st-section--tight">
              <div className="st-wrap">
                <CatalogSearch value={query} onChange={setQuery} label="ابحث في المنتجات" />
                {searching && (results.length === 0
                  ? <p className="st-search-empty">لا توجد منتجات تطابق «{query.trim()}».</p>
                  : <div className={columns(Math.min(results.length, 4))}>{results.map(view => <ItemCard key={view.item.id} kind="product" item={view.item} cover={coverImage(view.media)} />)}</div>)}
              </div>
            </section>
            {!searching && views.map((view, index) => (
              <section key={view.category.id} className={"st-section st-section--tight" + (index % 2 === 0 ? " st-section--white" : "")}>
                <div className="st-wrap">
                  <SectionHead title={view.category.name} text={view.category.description || undefined} />
                  <div className={columns(view.items.length)}>{view.items.map(item => <ItemCard key={item.id} kind="product" item={item} cover={coverImage(visibleMedia(settings, item, state.product.media[item.id] ?? []))} />)}</div>
                </div>
              </section>
            ))}
          </>
        )}
      <ContactBand />
    </SiteGuard>
  )
}
