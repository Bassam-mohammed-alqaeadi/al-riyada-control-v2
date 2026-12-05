"use client"

// The home page's short look at the last 30 days: the trend of requests and where they stand. The chart library is
// fetched only when this part of the page comes close to the screen, so the home page starts without it.
import { useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ArrowUpLeft } from "lucide-react"
import { useBusiness } from "@/features/business/use-business"
import { requestStatusLabels } from "@/features/business/model"
import { accessFor, useTeam } from "@/features/team/store"
import { useNearViewport } from "@/lib/use-near-viewport"
import { conversion, dailySeries, resolvePeriod, summarize, withinRange } from "../model"
import { FunnelChart } from "./funnel"

const TrendChart = dynamic(() => import("./charts").then(module => module.TrendChart), { ssr: false })

export function AnalyticsSummary() {
  const team = useTeam()
  const business = useBusiness()
  const [now] = useState(() => new Date())
  const [trendFigure, near] = useNearViewport<HTMLElement>()
  const period = useMemo(() => resolvePeriod("30d", now), [now])
  const visible = accessFor(team, "analytics") !== "none" && accessFor(team, "sales") !== "none"
  const summary = visible ? summarize(business, period) : null
  if (!summary) return null
  const requests = business.requests.filter(request => withinRange(request.created_at, period))
  const series = dailySeries(business.requests.map(request => request.created_at), period)
  const stages = conversion(requests, key => requestStatusLabels[key as keyof typeof requestStatusLabels] ?? key)
  const hasTrend = series.some(point => point.value > 0 || point.previous > 0)
  const trendText = `الطلبات عبر الزمن: ${summary.requests.value} طلباً في 30 يوماً، مقابل ${summary.requests.previous} في الفترة السابقة.`
  const stageText = "مسار الطلبات: " + stages.map(stage => stage.label + " " + stage.value).join("، ") + "."
  return (
    <section className="rp-card rp-card-pad rp-section rp-analytics-summary">
      <div className="rp-card-head">
        <div><h2>كيف تسير الأعمال</h2><p>آخر 30 يوماً: {summary.requests.value} طلباً و{summary.quotes.value} عرض سعر.</p></div>
        <Link href="/admin/analytics" className="rp-btn rp-btn-ghost rp-btn-sm">كل التحليلات<ArrowUpLeft size={15} /></Link>
      </div>
      <div className="rp-charts rp-charts--summary">
        <figure ref={trendFigure} className="rp-chart-mini">
          <figcaption>الطلبات عبر الزمن</figcaption>
          <div className="rp-chart-body" role="img" aria-label={trendText}>
            {!hasTrend
              ? <p className="rp-chart-empty">لا توجد طلبات في هذه الفترة.</p>
              : near
                ? <TrendChart points={series} compare />
                : <span className="rp-skeleton rp-chart-wait" aria-hidden="true" />}
          </div>
        </figure>
        <figure className="rp-chart-mini">
          <figcaption>مسار الطلبات</figcaption>
          <div className="rp-chart-body" role="img" aria-label={stageText}>{requests.length > 0 ? <FunnelChart stages={stages} /> : <p className="rp-chart-empty">لا توجد طلبات في هذه الفترة.</p>}</div>
        </figure>
      </div>
    </section>
  )
}
