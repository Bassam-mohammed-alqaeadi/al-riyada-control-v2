"use client"

// The analytics section: the figures of a chosen period beside the period before it, each with the chart that shows
// it. Everything is worked out from the data the panel already holds; nothing is fetched and nothing is estimated.
import { useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, BarChart3, ClipboardList, Download, FileText, Minus, UserPlus } from "lucide-react"
import { PanelButton, PanelEmpty, PanelSwitch } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelCount } from "@/features/panel/motion"
import { useIndicator } from "@/features/panel/use-indicator"
import { useBusiness } from "@/features/business/use-business"
import { QUOTE_STATUSES, REQUEST_STATUSES, customerKindLabels, money, quoteStatusLabels, requestStatusLabels } from "@/features/business/model"
import { recordActivity, useActivity } from "@/features/activity/store"
import { ACTIVITY_SECTIONS, activitySectionLabels } from "@/features/activity/model"
import { useSettings } from "@/features/settings/store"
import { accessFor, useTeam } from "@/features/team/store"
import type { PermissionSection } from "@/features/team/model"
import { datedName, downloadCsv } from "@/lib/download"
import { formatNumber } from "@/lib/format"
import { conversion, countBy, dailySeries, dayKey, longDayLabel, quoteValue, resolvePeriod, summarize, sumBy, topBy, withinRange, type Change, type Preset, type Total } from "../model"
import { ChartCard, ChartEmpty, ColumnChart, RankChart, RingChart, TrendChart, useChartColors } from "./charts"
import { FunnelChart } from "./funnel"

const presets: { id: Preset; label: string }[] = [
  { id: "7d", label: "7 أيام" },
  { id: "30d", label: "30 يوماً" },
  { id: "90d", label: "90 يوماً" },
  { id: "custom", label: "مخصص" },
]

type Colors = ReturnType<typeof useChartColors>
const statusColor = (colors: Colors) => ({ new: colors.gold, reviewing: colors.blue, quoted: colors.violet, done: colors.green, cancelled: colors.ink3 } as Record<string, string>)
const quoteColor = (colors: Colors) => ({ draft: colors.amber, sent: colors.blue, approved: colors.green, rejected: colors.red } as Record<string, string>)
const kindColor = (colors: Colors) => ({ individual: colors.blue, company: colors.gold, government: colors.violet } as Record<string, string>)
const sectionColor = (colors: Colors) => ({ sales: colors.gold, customers: colors.blue, catalog: colors.violet, website: colors.green, team: colors.amber, settings: colors.ink3, site: colors.red, data: colors.ink3 } as Record<string, string>)
const list = (totals: readonly Total[]) => totals.map(total => total.label + " " + total.value).join("، ")

function Kpi({ label, amount, format, change, compare, icon: Icon, compact, delay = 0 }: { label: string; amount: number; format: (value: number) => string; change: Change; compare: boolean; icon: typeof ClipboardList; compact?: boolean; delay?: number }) {
  const tone = !compare || change.percent === null || change.percent === 0 ? "neutral" : change.percent > 0 ? "up" : "down"
  const Trend = tone === "up" ? ArrowUpRight : tone === "down" ? ArrowDownRight : Minus
  return (
    <div className="rp-card rp-kpi">
      <div className="rp-kpi-top"><span>{label}</span><span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span></div>
      <strong className={compact ? "rp-kpi-money" : undefined}><PanelCount value={amount} format={format} delay={delay} /></strong>
      <div className="rp-kpi-foot" data-tone={tone}>
        <Trend size={14} aria-hidden="true" />
        {!compare
          ? <span>المقارنة بالفترة السابقة متوقفة</span>
          : change.percent === null
            ? <span>لا توجد فترة سابقة للمقارنة</span>
            : <span><b className="rp-num">{Math.abs(change.percent)}%</b> {change.percent > 0 ? "زيادة" : "انخفاض"} عن الفترة السابقة</span>}
      </div>
    </div>
  )
}

export function AnalyticsPage() {
  const team = useTeam()
  if (accessFor(team, "analytics") === "none") {
    return <PanelEmpty icon={<BarChart3 size={30} />} title="لا تملك صلاحية الوصول إلى «التحليلات»" description="تظهر التحليلات لمن يملك صلاحية عرض المبيعات أو العملاء." />
  }
  return <AnalyticsBoard />
}

function AnalyticsBoard() {
  const { toast } = usePanel()
  const team = useTeam()
  const business = useBusiness()
  const activity = useActivity()
  const settings = useSettings()
  const colors = useChartColors()
  const currency = settings.company.currency
  const [preset, setPreset] = useState<Preset>("30d")
  const [custom, setCustom] = useState<{ from: string; to: string }>({ from: "", to: "" })
  const [compare, setCompare] = useState(true)
  const [now] = useState(() => new Date())
  const periodMarker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', preset)
  const today = dayKey(now)
  const period = useMemo(() => resolvePeriod(preset, now, custom), [preset, now, custom])
  const can = (section: PermissionSection) => accessFor(team, section) !== "none"
  const summary = summarize(business, period)
  // A comparison needs something in the previous period to compare with; without it the switch stays off.
  const hasPrevious = [summary.requests, summary.quotes, summary.quoteValue, summary.newCustomers].some(entry => entry.percent !== null)
  const comparing = compare && hasPrevious
  const requests = business.requests.filter(request => withinRange(request.created_at, period))
  const quotes = business.quotes.filter(quote => withinRange(quote.created_at, period))
  const customers = business.customers.filter(customer => withinRange(customer.created_at, period))
  const series = dailySeries(business.requests.map(request => request.created_at), period)
  const byStatus = countBy(requests, request => request.status, key => requestStatusLabels[key as keyof typeof requestStatusLabels] ?? key, REQUEST_STATUSES)
  const quoteStatus = sumBy(quotes, quote => quote.status, quoteValue, key => quoteStatusLabels[key as keyof typeof quoteStatusLabels] ?? key, QUOTE_STATUSES)
  const topItems = topBy(requests.flatMap(request => request.lines), line => line.name, line => line.qty, key => key, 6)
  const byArea = topBy(requests.filter(request => request.area.trim()), request => request.area.trim(), () => 1, key => key, 6)
  const byKind = countBy(customers, customer => customer.kind, key => customerKindLabels[key as keyof typeof customerKindLabels] ?? key, ["individual", "company", "government"])
  const stages = conversion(requests, key => requestStatusLabels[key as keyof typeof requestStatusLabels] ?? key)
  const entries = activity.entries.filter(entry => withinRange(entry.at, period))
  const bySection = countBy(entries, entry => entry.section, key => activitySectionLabels[key as keyof typeof activitySectionLabels] ?? key, ACTIVITY_SECTIONS)
  const byMember = topBy(entries, entry => entry.actor, () => 1, key => key, 6)
  const periodText = "من " + longDayLabel(period.from) + " إلى " + longDayLabel(period.to)
  const comparison = comparing ? `، مقابل ${summary.requests.previous} في الفترة السابقة` : ""

  // The file holds only what the viewer sees: a member without sales access does not receive sales figures.
  function exportCsv() {
    const rows: (string | number)[][] = [["الفترة", period.from, period.to]]
    if (can("sales")) {
      rows.push(
        ["الطلبات", summary.requests.value, summary.requests.previous],
        ["عروض الأسعار", summary.quotes.value, summary.quotes.previous],
        ["قيمة العروض", summary.quoteValue.value, summary.quoteValue.previous],
        ["قيمة العروض المعتمدة", summary.approvedValue, ""],
        ["نسبة الطلبات المنجزة", summary.doneRate + "%", ""],
        [],
        ["الطلبات حسب الحالة", "العدد", ""],
        ...byStatus.map(total => [total.label, total.value, ""]),
        [],
        ["قيمة العروض حسب الحالة", "القيمة", "عدد العروض"],
        ...quoteStatus.map(total => [total.label, total.value, total.count]),
        [],
        ["أكثر العناصر طلباً", "الكمية", "عدد الطلبات"],
        ...topItems.map(total => [total.label, total.value, total.count]),
        [],
        ["الطلبات حسب المنطقة", "العدد", ""],
        ...byArea.map(total => [total.label, total.value, ""]),
        [],
        ["اليوم", "الطلبات", "الفترة السابقة"],
        ...series.map(point => [point.key, point.value, point.previous]),
      )
    }
    if (can("customers")) {
      rows.push(["عملاء جدد", summary.newCustomers.value, summary.newCustomers.previous], [], ["العملاء الجدد حسب النوع", "العدد", ""], ...byKind.map(total => [total.label, total.value, ""]))
    }
    if (can("team")) {
      rows.push(
        [], ["النشاط حسب القسم", "العدد", ""], ...bySection.map(total => [total.label, total.value, ""]),
        [], ["النشاط حسب العضو", "العدد", ""], ...byMember.map(total => [total.label, total.value, ""]),
      )
    }
    downloadCsv(datedName("analytics", "csv"), ["البند", "القيمة", "الفترة السابقة أو ملاحظة"], rows)
    recordActivity("data", "تصدير تحليلات", period.from + " ← " + period.to)
    toast("success", "تم تجهيز ملف CSV لتحليلات الفترة.")
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>التحليلات</h1><p>أرقام الطلبات وعروض الأسعار والعملاء، ومقارنتها بالفترة السابقة.</p></div>
        <div className="rp-page-actions"><PanelButton variant="ghost" onClick={exportCsv}><Download size={16} />تصدير CSV</PanelButton></div>
      </div>
      <section className="rp-card rp-card-pad rp-analytics-toolbar" aria-label="الفترة">
        <div ref={periodMarker} className="rp-seg" role="group" aria-label="اختر الفترة">
          {presets.map(entry => (
            <button key={entry.id} type="button" aria-pressed={preset === entry.id} onClick={() => { if (entry.id === "custom") setCustom({ from: period.from, to: period.to }); setPreset(entry.id) }}>{entry.label}</button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="rp-analytics-dates">
            <label className="rp-field"><span>من</span><input type="date" className="rp-input" value={custom.from} max={custom.to || today} onChange={event => setCustom(current => ({ ...current, from: event.target.value }))} /></label>
            <label className="rp-field"><span>إلى</span><input type="date" className="rp-input" value={custom.to} min={custom.from || undefined} max={today} onChange={event => setCustom(current => ({ ...current, to: event.target.value }))} /></label>
          </div>
        )}
        <PanelSwitch checked={comparing} onChange={setCompare} disabled={!hasPrevious} label="مقارنة بالفترة السابقة" hint={!hasPrevious ? "لا توجد بيانات في الفترة السابقة للمقارنة بها." : undefined} />
        <p className="rp-muted rp-analytics-period">{periodText} · <b className="rp-num">{period.days}</b> يوماً</p>
      </section>
      {(can("sales") || can("customers")) && (
        <div className="rp-kpis">
          {can("sales") && <Kpi label="الطلبات" amount={summary.requests.value} format={formatNumber} change={summary.requests} compare={comparing} icon={ClipboardList} />}
          {can("sales") && <Kpi label="عروض الأسعار" amount={summary.quotes.value} format={formatNumber} change={summary.quotes} compare={comparing} icon={FileText} delay={60} />}
          {can("sales") && <Kpi label="قيمة العروض" amount={summary.quoteValue.value} format={value => money(value, currency)} change={summary.quoteValue} compare={comparing} icon={BarChart3} compact delay={120} />}
          {can("customers") && <Kpi label="عملاء جدد" amount={summary.newCustomers.value} format={formatNumber} change={summary.newCustomers} compare={comparing} icon={UserPlus} delay={180} />}
        </div>
      )}
      <div className="rp-charts">
        {can("sales") && (
          <>
            <ChartCard wide title="الطلبات عبر الزمن" hint="عدد الطلبات في كل يوم، والفترة السابقة بخط متقطع." summary={`الطلبات عبر الزمن: ${summary.requests.value} طلباً في ${period.days} يوماً${comparison}.`}>
              {series.some(point => point.value > 0 || point.previous > 0) ? <TrendChart points={series} compare={comparing} /> : <ChartEmpty />}
            </ChartCard>
            <ChartCard title="الطلبات حسب الحالة" hint="أين يقف كل طلب الآن." summary={"الطلبات حسب الحالة: " + (byStatus.length ? list(byStatus) : "لا توجد طلبات") + "."}>
              {byStatus.length > 0 ? <RingChart totals={byStatus} colorOf={key => statusColor(colors)[key] ?? colors.ink3} center="طلب" /> : <ChartEmpty />}
            </ChartCard>
            <ChartCard title="قيمة العروض حسب الحالة" hint="إجمالي قيمة العروض في كل حالة." summary={"قيمة العروض حسب الحالة: " + (quoteStatus.length ? quoteStatus.map(total => total.label + " " + money(total.value, currency)).join("، ") : "لا توجد عروض") + "."}>
              {quoteStatus.length > 0 ? <ColumnChart totals={quoteStatus} colorOf={key => quoteColor(colors)[key] ?? colors.ink3} format={value => money(value, currency)} /> : <ChartEmpty text="لا توجد عروض أسعار في هذه الفترة." />}
            </ChartCard>
            <ChartCard title="مسار الطلبات" hint="كم طلباً وصل إلى كل مرحلة من مراحل العمل." summary={"مسار الطلبات: " + stages.map(stage => stage.label + " " + stage.value).join("، ") + "."}>
              {requests.length > 0 ? <FunnelChart stages={stages} /> : <ChartEmpty />}
            </ChartCard>
            <ChartCard title="أكثر الخدمات والمنتجات طلباً" hint="مرتبة حسب الكمية المطلوبة." summary={"أكثر العناصر طلباً: " + (topItems.length ? list(topItems) : "لا توجد طلبات") + "."}>
              {topItems.length > 0 ? <RankChart totals={topItems} unit="الكمية" labelWidth={200} /> : <ChartEmpty />}
            </ChartCard>
            <ChartCard title="الطلبات حسب المنطقة" hint="المناطق الأكثر طلباً." summary={"الطلبات حسب المنطقة: " + (byArea.length ? list(byArea) : "لا توجد طلبات بمناطق") + "."}>
              {byArea.length > 0 ? <RankChart totals={byArea} color={colors.blue} unit="الطلبات" /> : <ChartEmpty text="لا توجد طلبات مرتبطة بمنطقة في هذه الفترة." />}
            </ChartCard>
          </>
        )}
        {can("customers") && (
          <ChartCard title="العملاء الجدد حسب النوع" hint="أفراد، شركات ومنشآت، وجهات حكومية." summary={"العملاء الجدد حسب النوع: " + (byKind.length ? list(byKind) : "لا يوجد عملاء جدد") + "."}>
            {byKind.length > 0 ? <RingChart totals={byKind} colorOf={key => kindColor(colors)[key] ?? colors.ink3} center="عميل" /> : <ChartEmpty text="لا يوجد عملاء جدد في هذه الفترة." />}
          </ChartCard>
        )}
        {can("team") && (
          <ChartCard title="النشاط حسب القسم" hint="عدد الإجراءات المسجلة في كل قسم." summary={"النشاط حسب القسم: " + (bySection.length ? list(bySection) : "لا يوجد نشاط") + "."}>
            {bySection.length > 0 ? <RankChart totals={bySection} colorOf={key => sectionColor(colors)[key] ?? colors.ink3} unit="الإجراءات" labelWidth={190} /> : <ChartEmpty text="لا يوجد نشاط مسجل في هذه الفترة." />}
          </ChartCard>
        )}
        {can("team") && (
          <ChartCard title="النشاط حسب العضو" hint="من قام بالإجراءات المسجلة." summary={"النشاط حسب العضو: " + (byMember.length ? list(byMember) : "لا يوجد نشاط") + "."}>
            {byMember.length > 0 ? <RankChart totals={byMember} color={colors.violet} unit="الإجراءات" labelWidth={190} /> : <ChartEmpty text="لا يوجد نشاط مسجل في هذه الفترة." />}
          </ChartCard>
        )}
      </div>
    </>
  )
}
