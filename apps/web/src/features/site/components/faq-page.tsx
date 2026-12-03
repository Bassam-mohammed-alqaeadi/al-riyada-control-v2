"use client"

// Frequently asked questions: only the questions and answers the owner wrote.
import { useSettings } from "@/features/settings/store"
import { ContactBand, FaqList, SiteGuard, SiteMessage, SitePageHead } from "./site-ui"

export function SiteFaq() {
  const settings = useSettings()
  const items = settings.website.faq
  return (
    <SiteGuard page="faq">
      <SitePageHead title="الأسئلة الشائعة" text="إجابات عن أكثر ما يسأل عنه العملاء." />
      <section className="st-section st-section--tight">
        <div className="st-wrap st-narrow">
          {items.length === 0
            ? <SiteMessage title="لا توجد أسئلة مضافة بعد" text="تُضاف الأسئلة وإجاباتها من لوحة التحكم في قسم «الموقع الإلكتروني»." />
            : <FaqList items={items} />}
        </div>
      </section>
      <ContactBand />
    </SiteGuard>
  )
}
