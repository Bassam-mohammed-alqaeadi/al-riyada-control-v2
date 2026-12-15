"use client"

// The activity log: what was done in the panel, by whom and when. In the design preview it is stored in this browser.
import { useMemo, useState } from "react"
import { Download, History, Search, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelModal, PanelNote } from "@/features/panel/ui"
import { PanelColumnMenu, useColumns, type PanelColumn } from "@/features/panel/columns"
import { PanelTable } from "@/features/panel/data-table"
import { PanelPager, useTableView } from "@/features/panel/table-ui"
import { useIndicator } from "@/features/panel/use-indicator"
import { dayKey, longDayLabel, resolvePeriod, type Preset } from "@/features/analytics/model"
import { usePanel } from "@/features/panel/panel-provider"
import { useAccess } from "@/features/team/store"
import { downloadCsv, datedName } from "@/lib/download"
import { formatDate, formatDateLtr } from "@/lib/format"
import { ACTIVITY_SECTIONS, activitySectionLabels, filterActivity, filterActivityRange, groupByDay, type ActivityEntry, type ActivitySection } from "../model"
import { clearActivity, useActivity } from "../store"

// The date filter reuses the analytics period pattern: 7/30/90 days ending today, or a custom range. «كل الفترات»
// keeps the log as it was, with no date cut.
const datePresets: { id: "all" | Preset; label: string }[] = [
  { id: "all", label: "كل الفترات" },
  { id: "7d", label: "7 أيام" },
  { id: "30d", label: "30 يوماً" },
  { id: "90d", label: "90 يوماً" },
  { id: "custom", label: "مخصص" },
]

const sectionTone: Record<ActivitySection, "success" | "info" | "warn" | "danger" | "gold" | "neutral"> = {
  sales: "gold",
  customers: "info",
  catalog: "success",
  website: "info",
  team: "warn",
  settings: "neutral",
  site: "gold",
  data: "neutral",
}

const LOG_COLUMNS: PanelColumn<ActivityEntry>[] = [
  { key: "time", label: "الوقت", numeric: true, priority: 2, card: "meta", render: entry => <span className="rp-nowrap">{formatDateLtr(entry.at, { timeStyle: "short" })}</span> },
  { key: "actor", label: "المنفّذ", priority: 2, card: "meta", render: entry => entry.actor },
  { key: "section", label: "القسم", priority: 1, card: "badge", render: entry => <PanelBadge tone={sectionTone[entry.section]}>{activitySectionLabels[entry.section]}</PanelBadge> },
  { key: "action", label: "العملية", priority: 1, card: "title", render: entry => <strong>{entry.action}</strong> },
  { key: "summary", label: "التفاصيل", priority: 3, card: "meta", render: entry => entry.summary || "—" },
]

export function ActivityPage() {
  const { toast } = usePanel()
  const access = useAccess("activity")
  const { entries } = useActivity()
  const [query, setQuery] = useState("")
  const [section, setSection] = useState<ActivitySection | "">("")
  const [actor, setActor] = useState("")
  const [preset, setPreset] = useState<"all" | Preset>("all")
  const [custom, setCustom] = useState({ from: "", to: "" })
  const [now] = useState(() => new Date())
  const periodMarker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', preset)
  const period = useMemo(() => preset === "all" ? null : resolvePeriod(preset, now, custom), [preset, now, custom])
  const today = dayKey(now)
  const [confirmClear, setConfirmClear] = useState(false)
  const actors = useMemo(() => Array.from(new Set(entries.map(entry => entry.actor))).sort((first, second) => first.localeCompare(second, "ar")), [entries])
  const visible = useMemo(() => filterActivity(entries, query, section, actor), [entries, query, section, actor])
  const dated = useMemo(() => filterActivityRange(visible, period ? { from: period.from, to: period.to } : null), [visible, period])
  // The log is already newest first; the table view only pages it (10/25/50), it does not re-sort it.
  const view = useTableView(dated, entry => entry.at, "activity:" + query + ":" + section + ":" + actor + ":" + (period ? period.from + ":" + period.to : "all"))
  const groups = useMemo(() => groupByDay(view.rows), [view.rows])
  const columns = useColumns("activity", LOG_COLUMNS)
  if (access === "none") return <PanelEmpty icon={<History size={30} />} title="لا تملك صلاحية الوصول إلى «سجل النشاط»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const filtered = Boolean(query.trim() || section || actor || preset !== "all")
  function clearFilters() { setQuery(""); setSection(""); setActor(""); setPreset("all"); setCustom({ from: "", to: "" }) }

  function exportCsv() {
    downloadCsv(datedName("activity", "csv"), ["التاريخ والوقت", "المنفّذ", "القسم", "العملية", "التفاصيل"], dated.map(entry => [
      formatDate(entry.at, { dateStyle: "short", timeStyle: "short" }),
      entry.actor,
      activitySectionLabels[entry.section],
      entry.action,
      entry.summary,
    ]))
    toast("success", "تم تجهيز ملف CSV لعدد " + dated.length + " عملية.")
  }
  function clear() {
    const saved = clearActivity()
    setConfirmClear(false)
    toast("info", saved ? "تم مسح سجل النشاط." : "تم مسح السجل لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.")
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>سجل النشاط</h1><p>من فعل ماذا ومتى داخل اللوحة: إضافة، تعديل، حذف، تغيير حالة، ونسخ احتياطي.</p></div>
        {entries.length > 0 && (
          <div className="rp-page-actions">
            <PanelButton variant="ghost" onClick={exportCsv}><Download size={16} />تصدير CSV</PanelButton>
            {access === "edit" && <PanelButton variant="ghost" onClick={() => setConfirmClear(true)}><Trash2 size={16} />مسح السجل</PanelButton>}
          </div>
        )}
      </div>
      <PanelNote tone="gold" title="سجل محلي للمعاينة">يُحفظ هذا السجل في هذا المتصفح فقط، ويمكن لمن يستخدمه تعديله أو مسحه. السجل المعتمد الذي لا يمكن تغييره سيكون على الخادم عند ربطه.</PanelNote>
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head">
          <div><h2>العمليات المسجلة</h2><p>{entries.length === 0 ? "لا توجد عمليات مسجلة بعد." : dated.length + " من أصل " + entries.length + " عملية"}</p></div>
        </div>
        <div className="rp-toolbar">
          <label className="rp-search">
            <Search size={17} aria-hidden="true" />
            <input value={query} maxLength={100} onChange={event => setQuery(event.target.value)} placeholder="ابحث في العمليات" aria-label="البحث في سجل النشاط" />
          </label>
          <select className="rp-select" aria-label="تصفية بالقسم" value={section} onChange={event => setSection(event.target.value as ActivitySection | "")}>
            <option value="">كل الأقسام</option>
            {ACTIVITY_SECTIONS.map(entry => <option key={entry} value={entry}>{activitySectionLabels[entry]}</option>)}
          </select>
          <select className="rp-select" aria-label="تصفية بالمنفّذ" value={actor} onChange={event => setActor(event.target.value)}>
            <option value="">كل المنفّذين</option>
            {actors.map(entry => <option key={entry} value={entry}>{entry}</option>)}
          </select>
          <div ref={periodMarker} className="rp-seg" role="group" aria-label="اختر الفترة">
            {datePresets.map(entry => (
              <button key={entry.id} type="button" aria-pressed={preset === entry.id} onClick={() => { if (entry.id === "custom") { const base = period ?? resolvePeriod("30d", now); setCustom({ from: base.from, to: base.to }) } setPreset(entry.id) }}>{entry.label}</button>
            ))}
          </div>
          {preset === "custom" && (
            <div className="rp-analytics-dates">
              <label className="rp-field"><span>من</span><input type="date" className="rp-input" value={custom.from} max={custom.to || today} onChange={event => setCustom(current => ({ ...current, from: event.target.value }))} /></label>
              <label className="rp-field"><span>إلى</span><input type="date" className="rp-input" value={custom.to} min={custom.from || undefined} max={today} onChange={event => setCustom(current => ({ ...current, to: event.target.value }))} /></label>
            </div>
          )}
          {period && <p className="rp-muted rp-analytics-period">{"من " + longDayLabel(period.from) + " إلى " + longDayLabel(period.to) + " · "}<b className="rp-num">{period.days}</b> يوماً</p>}
          {filtered && <PanelButton variant="ghost" onClick={clearFilters}>مسح التصفية</PanelButton>}
          <div className="rp-toolbar-end"><PanelColumnMenu table="activity" columns={LOG_COLUMNS} /></div>
        </div>
        {entries.length === 0
          ? <PanelEmpty icon={<History size={30} />} title="لا توجد عمليات بعد" description="أي إضافة أو تعديل أو حذف تقوم به في اللوحة يُسجَّل هنا تلقائياً." />
          : dated.length === 0
            ? <PanelEmpty icon={<Search size={30} />} title="لا توجد عمليات مطابقة" description="جرّب تعديل عبارة البحث أو الفترة أو إزالة التصفية." action={<PanelButton variant="ghost" onClick={clearFilters}>مسح التصفية</PanelButton>} />
            : (
              <>
                {groups.map(group => (
                  <div key={group.key} className="rp-day">
                    <h3 className="rp-day-head">{group.label}<span className="rp-num">{group.entries.length}</span></h3>
                    <PanelTable caption={"عمليات " + group.label} rows={group.entries} columns={columns.visible} rowKey={entry => entry.id} compact />
                  </div>
                ))}
                <PanelPager view={view} onPage={view.setPage} onSize={view.setSize} />
              </>
            )}
      </section>
      <PanelModal
        open={confirmClear}
        size="sm"
        title="مسح سجل النشاط"
        onClose={() => setConfirmClear(false)}
        footer={(
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setConfirmClear(false)}>إلغاء</PanelButton>
            <PanelButton variant="danger" onClick={clear}><Trash2 size={16} />مسح السجل</PanelButton>
          </>
        )}
      >
        <p>هل تريد مسح كل العمليات المسجلة ({entries.length})؟ لا يمكن التراجع عن المسح.</p>
      </PanelModal>
    </>
  )
}
