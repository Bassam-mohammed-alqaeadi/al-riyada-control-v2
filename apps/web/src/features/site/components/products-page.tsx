"use client"
// Products index: every product category with the published products inside it. The visitor can search across all
// published products, order them by price or name, and see them by category, as cards or as a list.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, coverImage, itemViews, kindCount, matchesQuery, sortViews, type CatalogSort } from "../model"
import { CatalogToolbar, ContactBand, ItemCard, ItemRow, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead, type CatalogView } from "./site-ui"

const columns = (count: number) => "st-grid st-grid--" + (count >= 4 ? "4" : count === 3 ? "3" : "2")
const VIEWS = ["categories", "grid", "list"] as const

export function SiteProducts() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<CatalogSort>("default")
  const [view, setView] = useState<CatalogView>("categories")
  const searching = query.trim().length > 0
  const categories = categoryViews(settings, state, "product")
  const all = sortViews(itemViews(settings, state, "product"), sort)
  const results = searching ? all.filter(entry => matchesQuery(entry, query)) : []
  // The categories are the default view and nothing else: searching or ordering moves to all products as cards or
  // as a list, and asking for the categories again clears the search and the order.
  const chooseSort = (next: CatalogSort) => { setSort(next); if (next !== "default" && view === "categories") setView("grid") }
  const chooseView = (next: CatalogView) => { setView(next); if (next === "categories") { setSort("default"); setQuery("") } }
  const search = (next: string) => { setQuery(next); if (next.trim() && view === "categories") setView("grid") }
  const flat = view !== "categories"
  const shown = searching ? results : all
  return (
    <SiteGuard page="products">
      <SitePageHead title="المنتجات" text="منتجات مختارة بسعر واضح. اطلب ما تحتاجه وسيصلك رقم مرجعي فوراً." />
      {all.length === 0
        ? <section className="st-section st-section--tight"><div className="st-wrap"><SiteEmptyCatalog kind="product" /></div></section>
        : (
          <>
            <section className="st-section st-section--tight">
              <div className="st-wrap">
                <CatalogToolbar query={query} onQuery={search} label="ابحث في المنتجات" sort={sort} onSort={chooseSort} views={VIEWS} view={view} onView={chooseView} count={flat ? "عدد النتائج: " + kindCount("product", shown.length) : undefined} />
                {searching && results.length === 0 && <p className="st-search-empty">لا توجد منتجات تطابق «{query.trim()}».</p>}
                {flat && shown.length > 0 && (view === "list"
                  ? <div className="st-list">{shown.map(entry => <ItemRow key={entry.item.id} view={entry} />)}</div>
                  : <div className={columns(Math.min(shown.length, 4))}>{shown.map(entry => <ItemCard key={entry.item.id} kind="product" item={entry.item} cover={coverImage(entry.media)} />)}</div>)}
              </div>
            </section>
            {!flat && categories.map((category, index) => {
              const items = all.filter(entry => entry.item.type_id === category.category.id)
              if (items.length === 0) return null
              return (
                <section key={category.category.id} className={"st-section st-section--tight" + (index % 2 === 0 ? " st-section--white" : "")}>
                  <div className="st-wrap">
                    <SectionHead title={category.category.name} text={category.category.description || undefined} />
                    <div className={columns(items.length)}>{items.map(entry => <ItemCard key={entry.item.id} kind="product" item={entry.item} cover={coverImage(entry.media)} />)}</div>
                  </div>
                </section>
              )
            })}
          </>
        )}
      <ContactBand />
    </SiteGuard>
  )
}
