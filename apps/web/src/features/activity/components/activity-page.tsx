"use client"

// The activity log: what was done in the panel, by whom and when. In the design preview it is stored in this browser.
import { useMemo, useState } from "react"
import { Download, History, Search, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelNote } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { useAccess } from "@/features/team/store"
import { downloadCsv, datedName } from "@/lib/download"
import { formatDate, formatDateLtr } from "@/lib/format"
import { ACTIVITY_SECTIONS, activitySectionLabels, filterActivity, groupByDay, type ActivitySection } from "../model"
import { clearActivity, useActivity } from "../store"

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

export function ActivityPage() {
  const { toast } = usePanel()
  const access = useAccess("activity")
  const { entries } = useActivity()
  const [query, setQuery] = useState("")
  const [section, setSection] = useState<ActivitySection | "">("")
  const [actor, setActor] = useState("")
  const [confirmClear, setConfirmClear] = useState(false)
  const actors = useMemo(() => Array.from(new Set(entries.map(entry => entry.actor))).sort((first, second) => first.localeCompare(second, "ar")), [entries])
  const visible = useMemo(() => filterActivity(entries, query, section, actor), [entries, query, section, actor])
  const groups = useMemo(() => groupByDay(visible), [visible])
  if (access === "none") return <PanelEmpty icon={<History size={30} />} title="لا تملك صلاحية الوصول إلى «سجل النشاط»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const filtered = Boolean(query.trim() || section || actor)

  function exportCsv() {
    downloadCsv(datedName("activity", "csv"), ["التاريخ والوقت", "المنفّذ", "القسم", "العملية", "التفاصيل"], visible.map(entry => [
      formatDate(entry.at, { dateStyle: "short", timeStyle: "short" }),
      entry.actor,
      activitySectionLabels[entry.section],
      entry.action,
      entry.summary,
    ]))
    toast("success", "تم تجهيز ملف CSV لعدد " + visible.length + " عملية.")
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
            {access === "edit" && (confirmClear
              ? <><PanelButton variant="ghost" onClick={() => setConfirmClear(false)}>إلغاء</PanelButton><PanelButton variant="danger" onClick={clear}><Trash2 size={16} />تأكيد المسح</PanelButton></>
              : <PanelButton variant="ghost" onClick={() => setConfirmClear(true)}><Trash2 size={16} />مسح السجل</PanelButton>)}
          </div>
        )}
      </div>
      <PanelNote tone="gold" title="سجل محلي للمعاينة">يُحفظ هذا السجل في هذا المتصفح فقط، ويمكن لمن يستخدمه تعديله أو مسحه. السجل المعتمد الذي لا يمكن تغييره سيكون على الخادم عند ربطه.</PanelNote>
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head">
          <div><h2>العمليات المسجلة</h2><p>{entries.length === 0 ? "لا توجد عمليات مسجلة بعد." : visible.length + " من أصل " + entries.length + " عملية"}</p></div>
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
          {filtered && <PanelButton variant="ghost" onClick={() => { setQuery(""); setSection(""); setActor("") }}>مسح التصفية</PanelButton>}
        </div>
        {entries.length === 0
          ? <PanelEmpty icon={<History size={30} />} title="لا توجد عمليات بعد" description="أي إضافة أو تعديل أو حذف تقوم به في اللوحة يُسجَّل هنا تلقائياً." />
          : visible.length === 0
            ? <PanelEmpty icon={<Search size={30} />} title="لا توجد عمليات مطابقة" description="جرّب تعديل عبارة البحث أو إزالة التصفية." action={<PanelButton variant="ghost" onClick={() => { setQuery(""); setSection(""); setActor("") }}>مسح التصفية</PanelButton>} />
            : groups.map(group => (
              <div key={group.key} className="rp-day">
                <h3 className="rp-day-head">{group.label}<span className="rp-num">{group.entries.length}</span></h3>
                <div className="rp-table-wrap">
                  <table className="rp-table rp-table--compact">
                    <caption className="rp-sr">{"عمليات " + group.label}</caption>
                    <thead><tr><th className="rp-num">الوقت</th><th>المنفّذ</th><th>القسم</th><th>العملية</th><th>التفاصيل</th></tr></thead>
                    <tbody>
                      {group.entries.map(entry => (
                        <tr key={entry.id}>
                          <td className="rp-num rp-nowrap">{formatDateLtr(entry.at, { timeStyle: "short" })}</td>
                          <td>{entry.actor}</td>
                          <td><PanelBadge tone={sectionTone[entry.section]}>{activitySectionLabels[entry.section]}</PanelBadge></td>
                          <td><strong>{entry.action}</strong></td>
                          <td>{entry.summary || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
      </section>
    </>
  )
}
