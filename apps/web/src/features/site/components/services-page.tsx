"use client"

// Services index: one card per service category the owner has published, with the services inside it.
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, itemViews, pageVisible } from "../model"
import { CategoryCard, ContactBand, PlanCard, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead, StepsList } from "./site-ui"

export function SiteServices() {
  const settings = useSettings()
  const state = usePreviewState()
  const views = categoryViews(settings, state, "service")
  const bundles = itemViews(settings, state, "bundle")
  const steps = settings.website.steps
  return (
    <SiteGuard page="services">
      <SitePageHead title="الخدمات" text="اختر نوع الخدمة، ثم أرسل طلبك مباشرة من الموقع." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {views.length === 0 ? <SiteEmptyCatalog kind="service" /> : <div className="st-grid st-grid--3">{views.map(view => <CategoryCard key={view.category.id} view={view} kind="service" />)}</div>}
        </div>
      </section>
      {steps.length > 0 && (
        <section className="st-section st-section--white">
          <div className="st-wrap">
            <SectionHead eyebrow="طريقة العمل" title="كيف تُنفَّذ الخدمة" />
            <StepsList steps={steps} />
          </div>
        </section>
      )}
      {bundles.length > 0 && pageVisible(settings, "bundles") && (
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
