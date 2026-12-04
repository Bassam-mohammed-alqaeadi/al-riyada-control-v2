"use client"
// Services index: one card per service category the owner has published, with the services inside it. A search
// across all published services replaces the categories while the visitor is typing.
import { useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, itemViews, matchesQuery, pageVisible } from "../model"
import { ServiceGuide } from "./service-guide"
import { CatalogSearch, CategoryCard, ContactBand, ItemRow, PlanCard, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead, StepsList } from "./site-ui"

export function SiteServices() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const searching = query.trim().length > 0
  const views = categoryViews(settings, state, "service")
  const all = itemViews(settings, state, "service")
  const results = searching ? all.filter(view => matchesQuery(view, query)) : []
  const bundles = itemViews(settings, state, "bundle")
  const steps = settings.website.steps
  return (
    <SiteGuard page="services">
      <SitePageHead title="الخدمات" text="اختر نوع الخدمة، ثم أرسل طلبك مباشرة من الموقع." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {all.length > 0 && <CatalogSearch value={query} onChange={setQuery} label="ابحث في الخدمات" />}
          {searching
            ? results.length === 0
              ? <p className="st-search-empty">لا توجد خدمات تطابق «{query.trim()}». جرّب كلمة أخرى أو أرسل طلبك مباشرة.</p>
              : <div className="st-list">{results.map(view => <ItemRow key={view.item.id} view={view} />)}</div>
            : views.length === 0 ? <SiteEmptyCatalog kind="service" /> : <div className="st-grid st-grid--3">{views.map(view => <CategoryCard key={view.category.id} view={view} kind="service" />)}</div>}
        </div>
      </section>
      {!searching && settings.website.showGuide && views.length > 0 && (
        <section className="st-section st-section--white">
          <div className="st-wrap st-narrow">
            <SectionHead eyebrow="مساعد اختيار الخدمة" title="لست متأكداً من الخدمة المناسبة؟" text="أجب عن ثلاثة أسئلة قصيرة لنعرض لك الخدمات الأقرب لما تحتاجه." />
            <ServiceGuide />
          </div>
        </section>
      )}
      {!searching && steps.length > 0 && (
        <section className="st-section st-section--white">
          <div className="st-wrap">
            <SectionHead eyebrow="طريقة العمل" title="كيف تُنفَّذ الخدمة" />
            <StepsList steps={steps} />
          </div>
        </section>
      )}
      {!searching && bundles.length > 0 && pageVisible(settings, "bundles") && (
        <section className="st-section">
          <div className="st-wrap">
            <SectionHead eyebrow="الباقات والعقود" title="باقات جاهزة بسعر واضح" action={<Link href="/bundles" className="st-link">كل الباقات <ArrowLeft size={16} aria-hidden="true" /></Link>} />
            <div className="st-grid st-grid--3">{bundles.slice(0, 3).map(view => <PlanCard key={view.item.id} view={view} />)}</div>
          </div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
