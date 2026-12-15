"use client"

// The analytics screen as the section router loads it: on demand, so that the chart library reaches the browser
// only when the section is opened.
import dynamic from "next/dynamic"

export const AnalyticsLazy = dynamic(() => import("./analytics-page").then(module => module.AnalyticsPage), {
  ssr: false,
  loading: () => (
    <div className="rp-page" aria-busy="true" aria-label="جاري التحميل">
      <span className="rp-skeleton rp-skeleton-card" />
      <span className="rp-skeleton rp-skeleton-card" />
    </div>
  ),
})
