"use client"
// Services index: one card per service category the owner has published, with the services inside it. A search, an
// order by price or name, or another view shows every published service in one list instead.
import { useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { categoryViews, coverImage, itemViews, kindCount, matchesQuery, pageVisible, sortViews, type CatalogSort } from "../model"
import { ServiceGuide } from "./service-guide"
import { CatalogToolbar, CategoryCard, ContactBand, ItemCard, ItemRow, PlanCard, SectionHead, SiteEmptyCatalog, SiteGuard, SitePageHead, StepsList, type CatalogView } from "./site-ui"

const VIEWS = ["categories", "grid", "list"] as const

export function SiteServices() {
  const settings = useSettings()
  const state = usePreviewState()
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<CatalogSort>("default")
  const [view, setView] = useState<CatalogView>("categories")
  const searching = query.trim().length > 0
  const categories = categoryViews(settings, state, "service")
  const all = sortViews(itemViews(settings, state, "service"), sort)
  const results = searching ? all.filter(entry => matchesQuery(entry, query)) : []
  // The categories are the default view and nothing else: searching or ordering moves to all services as cards or
  // as a list, and asking for the categories again clears the search and the order.
  const chooseSort = (next: CatalogSort) => { setSort(next); if (next !== "default" && view === "categories") setView("grid") }
  const chooseView = (next: CatalogView) => { setView(next); if (next === "categories") { setSort("default"); setQuery("") } }
  const search = (next: string) => { setQuery(next); if (next.trim() && view === "categories") setView("grid") }
  const flat = view !== "categories"
  const shown = searching ? results : all
  const bundles = itemViews(settings, state, "bundle")
  const steps = settings.website.steps
  return (
    <SiteGuard page="services">
      <SitePageHead title="الخدمات" text="اختر نوع الخدمة، ثم أرسل طلبك مباشرة من الموقع." />
      <section className="st-section st-section--tight">
        <div className="st-wrap">
          {all.length > 0 && (
            <CatalogToolbar query={query} onQuery={search} label="ابحث في الخدمات" sort={sort} onSort={chooseSort} views={VIEWS} view={view} onView={chooseView} count={flat ? "عدد النتائج: " + kindCount("service", shown.length) : undefined} />
          )}
          {searching && results.length === 0
            ? <p className="st-search-empty">لا توجد خدمات تطابق «{query.trim()}». جرّب كلمة أخرى أو أرسل طلبك مباشرة.</p>
            : !flat
              ? categories.length === 0 ? <SiteEmptyCatalog kind="service" /> : <div className="st-grid st-grid--3">{categories.map(category => <CategoryCard key={category.category.id} view={category} kind="service" />)}</div>
              : view === "list"
                ? <div className="st-list">{shown.map(entry => <ItemRow key={entry.item.id} view={entry} />)}</div>
                : <div className="st-grid st-grid--3">{shown.map(entry => <ItemCard key={entry.item.id} kind="service" item={entry.item} cover={coverImage(entry.media)} />)}</div>}
        </div>
      </section>
      {!searching && all.length > 0 && (
        <section className="st-section st-section--white" aria-label="مقارنة سريعة بين الخدمات">
          <div className="st-wrap">
            <SectionHead eyebrow="مقارنة سريعة" title="قارن بين الخدمات قبل أن تختار" text="السعر وأهم ثلاث خصائص لكل خدمة، وزر طلب واضح." />
            <div className="st-grid st-grid--3 st-compare">{all.slice(0, 3).map(entry => <ItemCard key={entry.item.id} kind="service" item={entry.item} cover={coverImage(entry.media)} compare />)}</div>
          </div>
        </section>
      )}
      {!searching && settings.website.showGuide && categories.length > 0 && (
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
            <div className="st-grid st-grid--3">{bundles.slice(0, 3).map(entry => <PlanCard key={entry.item.id} view={entry} />)}</div>
          </div>
        </section>
      )}
      <ContactBand />
    </SiteGuard>
  )
}
