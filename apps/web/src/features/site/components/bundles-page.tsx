"use client"
// Bundles and contracts: the owner's plans with their price and what each one includes. The visitor can search
// across them and order them by price or name.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { itemViews, kindCount, matchesQuery, sortViews, type CatalogSort } from "../model"
import { BundleCalculator } from "./bundle-calculator"
import { CatalogToolbar, ContactBand, PlanCard, SiteEmptyCatalog, SiteGuard, SitePageHead } from "./site-ui"

export function SiteBundles() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<CatalogSort>("default")
  const searching = query.trim().length > 0
  const bundles = sortViews(itemViews(settings, state, "bundle"), sort)
  const results = searching ? bundles.filter(entry => matchesQuery(entry, query)) : []
  const shown = searching ? results : bundles
  return (
    <SiteGuard page="bundles">
      <SitePageHead title="الباقات والعقود" text="باقات جاهزة بسعر واضح وما تشمله كل باقة." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {bundles.length === 0
            ? <SiteEmptyCatalog kind="bundle" />
            : (
              <>
                <CatalogToolbar query={query} onQuery={setQuery} label="ابحث في الباقات" sort={sort} onSort={setSort} count={searching || sort !== "default" ? "عدد النتائج: " + kindCount("bundle", shown.length) : undefined} />
                {searching && results.length === 0
                  ? <p className="st-search-empty">لا توجد باقات تطابق «{query.trim()}».</p>
                  : <div className="st-grid st-grid--3">{shown.map(entry => <PlanCard key={entry.item.id} view={entry} />)}</div>}
              </>
            )}
        </div>
      </section>
      {!searching && settings.website.showBundleCalculator && (
        <section className="st-section st-section--white">
          <div className="st-wrap st-narrow"><BundleCalculator bundles={bundles} /></div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
