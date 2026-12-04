"use client"
// Bundles and contracts: the owner's plans with their price and what each one includes, with a search across them.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { itemViews, matchesQuery } from "../model"
import { BundleCalculator } from "./bundle-calculator"
import { CatalogSearch, ContactBand, PlanCard, SiteEmptyCatalog, SiteGuard, SitePageHead } from "./site-ui"

export function SiteBundles() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const searching = query.trim().length > 0
  const bundles = itemViews(settings, state, "bundle")
  const results = searching ? bundles.filter(view => matchesQuery(view, query)) : []
  return (
    <SiteGuard page="bundles">
      <SitePageHead title="الباقات والعقود" text="باقات جاهزة بسعر واضح وما تشمله كل باقة." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {bundles.length === 0
            ? <SiteEmptyCatalog kind="bundle" />
            : (
              <>
                <CatalogSearch value={query} onChange={setQuery} label="ابحث في الباقات" />
                {searching && results.length === 0
                  ? <p className="st-search-empty">لا توجد باقات تطابق «{query.trim()}».</p>
                  : <div className="st-grid st-grid--3">{(searching ? results : bundles).map(view => <PlanCard key={view.item.id} view={view} />)}</div>}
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
