"use client"

// Bundles and contracts: the owner's plans with their price and what each one includes.
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { itemViews } from "../model"
import { ContactBand, PlanCard, SiteEmptyCatalog, SiteGuard, SitePageHead } from "./site-ui"

export function SiteBundles() {
  const settings = useSettings()
  const state = usePreviewState()
  const bundles = itemViews(settings, state, "bundle")
  return (
    <SiteGuard page="bundles">
      <SitePageHead title="الباقات والعقود" text="باقات جاهزة بسعر واضح وما تشمله كل باقة." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {bundles.length === 0 ? <SiteEmptyCatalog kind="bundle" /> : <div className="st-grid st-grid--3">{bundles.map(view => <PlanCard key={view.item.id} view={view} />)}</div>}
        </div>
      </section>
      <ContactBand />
    </SiteGuard>
  )
}
