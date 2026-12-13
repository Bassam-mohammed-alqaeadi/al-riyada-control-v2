"use client"
// Bundles and contracts: the owner's plans with their price and what each one includes. The visitor can search
// across them, order them by price or name, and see them by category, as cards or as a list — the same views as
// products and services. The categories view links each category to /bundles/[category], so that route is
// reachable from the index. A comparison strip shows up to three bundles side by side with their price, up to
// three key properties and the one primary action.
import { useState } from "react"
import { useSiteCatalog } from "../public-api"
import { categoryViews, coverImage, itemViews, kindCount, matchesQuery, sortViews, type CatalogSort } from "../model"
import { BundleCalculator } from "./bundle-calculator"
import { CatalogToolbar, CategoryCard, ContactBand, ItemCard, ItemRow, PlanCard, SectionHead, SiteCatalogNotice, SiteEmptyCatalog, SiteGuard, SitePageHead, type CatalogView } from "./site-ui"

const VIEWS = ["categories", "grid", "list"] as const

export function SiteBundles() {
  const { settings, state, status, retry } = useSiteCatalog()
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<CatalogSort>("default")
  const [view, setView] = useState<CatalogView>("categories")
  const searching = query.trim().length > 0
  const categories = categoryViews(settings, state, "bundle")
  const bundles = sortViews(itemViews(settings, state, "bundle"), sort)
  const results = searching ? bundles.filter(entry => matchesQuery(entry, query)) : []
  // The categories are the default view and nothing else: searching or ordering moves to all bundles as cards or
  // as a list, and asking for the categories again clears the search and the order.
  const chooseSort = (next: CatalogSort) => { setSort(next); if (next !== "default" && view === "categories") setView("grid") }
  const chooseView = (next: CatalogView) => { setView(next); if (next === "categories") { setSort("default"); setQuery("") } }
  const search = (next: string) => { setQuery(next); if (next.trim() && view === "categories") setView("grid") }
  const flat = view !== "categories"
  const shown = searching ? results : bundles
  return (
    <SiteGuard page="bundles">
      <SitePageHead title="الباقات والعقود" text="باقات جاهزة، وسعر كل باقة وما تشمله واضح." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {bundles.length === 0
            ? status === "ready" ? <SiteEmptyCatalog kind="bundle" /> : <SiteCatalogNotice status={status} onRetry={retry} />
            : (
              <>
                <CatalogToolbar query={query} onQuery={search} label="ابحث في الباقات" sort={sort} onSort={chooseSort} views={VIEWS} view={view} onView={chooseView} count={flat ? "عدد النتائج: " + kindCount("bundle", shown.length) : undefined} />
                {searching && results.length === 0
                  ? <p className="st-search-empty">لا توجد باقات تطابق «{query.trim()}».</p>
                  : !flat
                    ? categories.length === 0 ? <SiteEmptyCatalog kind="bundle" /> : <div className="st-grid st-grid--3">{categories.map(category => <CategoryCard key={category.category.id} view={category} kind="bundle" />)}</div>
                    : view === "list"
                      ? <div className="st-list">{shown.map(entry => <ItemRow key={entry.item.id} view={entry} />)}</div>
                      : <div className="st-grid st-grid--3">{shown.map(entry => <PlanCard key={entry.item.id} view={entry} />)}</div>}
              </>
            )}
        </div>
      </section>
      {!searching && bundles.length > 0 && (
        <section className="st-section st-section--white" aria-label="مقارنة سريعة بين الباقات">
          <div className="st-wrap">
            <SectionHead eyebrow="مقارنة سريعة" title="قارن بين الباقات قبل أن تختار" text="السعر وأهم ثلاث خصائص لكل باقة، وزر طلب واضح." />
            <div className="st-grid st-grid--3 st-compare">{bundles.slice(0, 3).map(entry => <ItemCard key={entry.item.id} kind="bundle" item={entry.item} cover={coverImage(entry.media)} compare />)}</div>
          </div>
        </section>
      )}
      {!searching && settings.website.showBundleCalculator && (
        <section className="st-section st-section--white">
          <div className="st-wrap st-narrow"><BundleCalculator bundles={bundles} /></div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
