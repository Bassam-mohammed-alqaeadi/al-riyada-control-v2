"use client"

// Frequently asked questions: only the questions and answers the owner wrote, with a search across them when the
// owner switched it on.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { matchesText } from "../model"
import { CatalogSearch, ContactBand, FaqList, SiteGuard, SiteMessage, SitePageHead } from "./site-ui"

export function SiteFaq() {
  const settings = useSettings()
  const items = settings.website.faq
  const [query, setQuery] = useState("")
  const searching = query.trim().length > 0
  const results = searching ? items.filter(entry => matchesText(entry.question + " " + entry.answer, query)) : items
  return (
    <SiteGuard page="faq">
      <SitePageHead title="الأسئلة الشائعة" text="إجابات عن أكثر ما يسأل عنه العملاء." />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-narrow">
          {items.length === 0
            ? <SiteMessage title="لا توجد أسئلة مضافة بعد" text="تُضاف الأسئلة وإجاباتها من لوحة التحكم في قسم «الموقع الإلكتروني»." />
            : (
              <>
                {settings.website.showFaqSearch && items.length > 1 && <CatalogSearch value={query} onChange={setQuery} label="ابحث في الأسئلة" />}
                {searching && <p className="st-muted st-faq-count" role="status">نتائج البحث: <span className="st-num">{results.length}</span> من <span className="st-num">{items.length}</span></p>}
                {searching && results.length === 0
                  ? <p className="st-search-empty">لا توجد أسئلة تطابق «{query.trim()}».</p>
                  : <FaqList items={results} />}
              </>
            )}
        </div>
      </section>
      <ContactBand />
    </SiteGuard>
  )
}
