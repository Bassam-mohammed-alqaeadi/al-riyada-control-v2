"use client"

// The works page: the owner's before/after cases, each with a comparison the visitor moves, and the full-screen
// viewer for both pictures. Only cases that have both pictures are shown.
import { useState } from "react"
import { useSettings } from "@/features/settings/store"
import { usePreviewState } from "@/features/catalog/use-preview"
import { mediaAlt, mediaSrc } from "@/features/catalog/model"
import { caseViews, type CaseView } from "../model"
import { BeforeAfter } from "./before-after"
import { MediaLightbox } from "./media-lightbox"
import { ContactBand, SiteGuard, SiteMessage, SitePageHead } from "./site-ui"

export function SiteWorks() {
  const settings = useSettings()
  const state = usePreviewState()
  const cases = caseViews(settings, state)
  const [viewer, setViewer] = useState<CaseView | null>(null)
  return (
    <SiteGuard page="works">
      <SitePageHead title="أعمالنا" text="صور من أعمالنا قبل التنفيذ وبعده. حرّك المؤشر لمقارنة الصورتين." />
      {cases.length === 0
        ? <SiteMessage title="لا توجد أعمال معروضة حالياً" text="تُضاف حالات قبل وبعد من لوحة التحكم، ولا تظهر هنا إلا إذا كانت لها صورتان." />
        : (
          <section className="st-section st-section--tight">
            <div className="st-wrap st-works">
              {cases.map(entry => (
                <article key={entry.id} className="st-card st-case">
                  <BeforeAfter before={entry.before} after={entry.after} title={entry.title} onOpen={() => setViewer(entry)} />
                  <div className="st-case-body">
                    <h2>{entry.title}</h2>
                    {entry.text && <p>{entry.text}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      {viewer && (
        <MediaLightbox
          open
          index={0}
          slides={[viewer.before, viewer.after].map((image, index) => ({ src: mediaSrc(image), alt: mediaAlt(image, viewer.title), title: (index === 0 ? "قبل: " : "بعد: ") + (image.title ?? viewer.title) }))}
          onClose={() => setViewer(null)}
        />
      )}
      <ContactBand />
    </SiteGuard>
  )
}
