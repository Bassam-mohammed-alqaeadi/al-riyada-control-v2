"use client"

// Settings: everything the owner can change without code — catalog categories and their properties, company details,
// coverage areas, which sections and shortcuts appear, the status vocabulary, and display preferences.
import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, Download, MapPin, Monitor, Moon, Plus, RotateCcw, Settings2, Sun, Trash2, Upload } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelModal, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { useIndicator } from "@/features/panel/use-indicator"
import { usePreferences, updatePreferences } from "@/lib/preferences/store"
import type { Preferences } from "@/lib/preferences/definition"
import { adminHome, adminSections } from "@/features/admin/sections"
import { kindLabels, type CatalogKind } from "@/features/catalog/model"
import { usePreviewState } from "@/features/catalog/use-preview"
import { useBusiness } from "@/features/business/use-business"
import { useAccess, useTeam } from "@/features/team/store"
import { recordActivity, useActivity } from "@/features/activity/store"
import { applyBackup, backupCounts, exportBackup, readBackupFile, type Backup } from "@/features/preview/backup"
import { usePreviewSaveState } from "@/features/preview/persist"
import { formatDate } from "@/lib/format"
import { CategoryManager } from "./category-editor"
import { CATALOG_KINDS, LOCKED_SECTIONS, LOCKED_STATUSES, SETTINGS_TABS, defaultSettings, moveSetting, toneLabels, validateCompany, type BadgeTone, type Company, type PanelSettings, type SettingsTab, type ShortcutId, type StatusSetting } from "../model"
import { mutateSettings, resetSettings, useSettings } from "../store"

const sectionInfo = Object.fromEntries([adminHome, ...adminSections].map(section => [section.id, section])) as Record<PanelSettings["sections"][number]["id"], typeof adminHome>
const shortcutLabels: Record<ShortcutId, string> = { "add-product": "إضافة منتج", "add-service": "إضافة خدمة", "add-bundle": "إضافة باقة", categories: "تصنيفات الكتالوج", company: "بيانات الشركة", coverage: "مناطق التغطية" }
const tones: BadgeTone[] = ["neutral", "warn", "info", "success", "danger", "gold"]
const saved = (ok: boolean) => ok ? "حُفظ في هذا المتصفح فقط — لم يُرسل إلى أي خادم." : "تم الحفظ لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم."

function Choice({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string; icon?: typeof Sun }[]; onChange: (value: string) => void }) {
  const marker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', value)
  return (
    <div className="rp-field">
      <span>{label}</span>
      <div ref={marker} className="rp-seg" role="group" aria-label={label}>
        {options.map(option => {
          const Icon = option.icon
          return <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{Icon && <Icon size={16} />}{option.label}</button>
        })}
      </div>
    </div>
  )
}

export function SettingsPage({ tab, pilot }: { tab: SettingsTab; pilot: boolean }) {
  const { toast } = usePanel()
  const access = useAccess("settings")
  const settings = useSettings()
  const preview = usePreviewState()
  const preferences = usePreferences()
  const [kind, setKind] = useState<CatalogKind>("product")
  const [base, setBase] = useState(settings)
  const [company, setCompany] = useState<Company>(settings.company)
  const [companyError, setCompanyError] = useState<string | null>(null)
  const [statuses, setStatuses] = useState<StatusSetting[]>(settings.statuses)
  // Settings replaced from outside the form (demo data, backup restore, clearing) replace the form's content too.
  if (base !== settings) { setBase(settings); setCompany(settings.company); setStatuses(settings.statuses) }
  const [statusError, setStatusError] = useState<string | null>(null)
  const [area, setArea] = useState("")
  const [areaError, setAreaError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [restore, setRestore] = useState<Backup | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const backupInput = useRef<HTMLInputElement>(null)
  const tabsMarker = useIndicator<HTMLElement>('[aria-current="page"]', tab)
  const kindMarker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', kind)
  const business = useBusiness()
  const team = useTeam()
  const activity = useActivity()
  const saveState = usePreviewSaveState()
  if (access === "none") return <PanelEmpty icon={<Settings2 size={30} />} title="لا تملك صلاحية الوصول إلى «الإعدادات»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"
  // What the owner typed but has not saved yet: the forms below show it, and let him save or drop it.
  const companyDirty = JSON.stringify(company) !== JSON.stringify(settings.company)
  const statusesDirty = JSON.stringify(statuses) !== JSON.stringify(settings.statuses)
  function discardCompany() { setCompany(settings.company); setCompanyError(null) }
  function discardStatuses() { setStatuses(settings.statuses); setStatusError(null) }
  const counts: Record<string, number> = {}
  for (const item of preview[kind].items) counts[item.type_id] = (counts[item.type_id] ?? 0) + 1

  function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const issue = validateCompany(company)
    if (issue) { setCompanyError(issue); return }
    setCompanyError(null)
    recordActivity("settings", "حفظ بيانات الشركة", company.name)
    toast("success", saved(mutateSettings(current => ({ ...current, company }))))
  }
  function saveStatuses() {
    if (statuses.some(status => !status.label.trim() || status.label.length > 40)) { setStatusError("أدخل اسماً لكل حالة بما لا يتجاوز 40 حرفاً."); return }
    if (new Set(statuses.map(status => status.label.trim())).size !== statuses.length) { setStatusError("لا يمكن تكرار اسم الحالة."); return }
    setStatusError(null)
    recordActivity("settings", "حفظ حالات الكتالوج", "تم تحديث أسماء الحالات وتوافرها.")
    toast("success", saved(mutateSettings(current => ({ ...current, statuses, defaultStatus: statuses.find(status => status.key === current.defaultStatus && status.available) ? current.defaultStatus : "draft" }))))
  }
  function addArea() {
    const value = area.trim()
    if (!value || value.length > 120) { setAreaError("أدخل اسم المنطقة بما لا يتجاوز 120 حرفاً."); return }
    if (settings.coverage.includes(value)) { setAreaError("المنطقة مضافة مسبقاً."); return }
    if (settings.coverage.length >= 100) { setAreaError("الحد الأقصى 100 منطقة."); return }
    setAreaError(null); setArea("")
    recordActivity("settings", "إضافة منطقة تغطية", value)
    toast("success", saved(mutateSettings(current => ({ ...current, coverage: [...current.coverage, value] }))))
  }
  function moveArea(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= settings.coverage.length) return
    const next = [...settings.coverage]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    mutateSettings(current => ({ ...current, coverage: next }))
  }
  function toggleSection(id: PanelSettings["sections"][number]["id"]) {
    if (LOCKED_SECTIONS.includes(id)) return
    recordActivity("settings", "إظهار أو إخفاء قسم", sectionInfo[id].label)
    toast("success", saved(mutateSettings(current => ({ ...current, sections: current.sections.map(section => section.id === id ? { ...section, visible: !section.visible } : section) }))))
  }
  function toggleShortcut(id: ShortcutId) {
    recordActivity("settings", "اختصارات الصفحة الرئيسية", shortcutLabels[id])
    toast("success", saved(mutateSettings(current => ({ ...current, shortcuts: current.shortcuts.map(shortcut => shortcut.id === id ? { ...shortcut, visible: !shortcut.visible } : shortcut) }))))
  }
  function downloadBackup() {
    exportBackup()
    recordActivity("data", "تصدير نسخة احتياطية", "تم تجهيز ملف نسخة احتياطية.")
    toast("success", "تم تجهيز ملف النسخة الاحتياطية.")
  }
  async function pickBackup(file: File | undefined) {
    if (!file) return
    const backup = await readBackupFile(file)
    if (!backup) { setRestore(null); setRestoreError("الملف غير صالح أو ليس نسخة احتياطية من هذه اللوحة. لم يتغير شيء."); return }
    setRestoreError(null)
    setRestore(backup)
  }
  function confirmRestore() {
    if (!restore) return
    const counts = backupCounts(restore)
    const when = restore.exported_at && !Number.isNaN(Date.parse(restore.exported_at)) ? formatDate(restore.exported_at, { dateStyle: "medium" }) : "غير معروف"
    applyBackup(restore)
    setCompany(restore.settings.company)
    setStatuses(restore.settings.statuses)
    setRestore(null)
    recordActivity("data", "استعادة نسخة احتياطية", "استُعيدت البيانات من ملف بتاريخ " + when + ": " + counts.items + " عنصر، " + counts.requests + " طلب.")
    toast("success", "تمت استعادة النسخة الاحتياطية.")
  }
  function doResetAll() {
    setConfirmReset(false)
    setCompany(defaultSettings().company)
    setStatuses(defaultSettings().statuses)
    recordActivity("settings", "إعادة ضبط الإعدادات", "أُعيدت الإعدادات إلى الوضع الافتراضي.")
    toast("info", resetSettings() ? "أُعيدت الإعدادات إلى الوضع الافتراضي، وحُفظ ذلك في هذا المتصفح فقط." : "تعذر حفظ الإعدادات في هذا المتصفح.")
  }
  const order = <T extends { id: string }>(list: T[], id: string, direction: -1 | 1, apply: (next: T[]) => void) => {
    const next = moveSetting(list, id, direction)
    if (next !== list) apply(next)
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>الإعدادات</h1><p>كل ما يمكن تغييره دون برمجة: التصنيفات، الشركة، التغطية، أقسام اللوحة، الحالات، البيانات، والعرض.</p></div>
        <div className="rp-page-actions"><PanelBadge tone="info">تُحفظ في هذا المتصفح</PanelBadge></div>
      </div>
      <nav ref={tabsMarker} className="rp-tabs" aria-label="أقسام الإعدادات">
        {SETTINGS_TABS.map(item => <Link key={item.id} href={"/admin/settings?tab=" + item.id} aria-current={tab === item.id ? "page" : undefined}>{item.label}</Link>)}
      </nav>
      {tab === "categories" && (
        <>
          <div ref={kindMarker} className="rp-seg" role="group" aria-label="نوع الكتالوج">
            {CATALOG_KINDS.map(option => <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>{kindLabels[option]}</button>)}
          </div>
          {pilot
            ? <section className="rp-card rp-card-pad rp-section"><PanelNote tone="info" title="التجربة المحلية">في وضع التجربة تُقرأ التصنيفات من قاعدة التجربة ولا تُعدَّل من هنا. إضافة التصنيفات وتعديلها من الإعدادات ستُربط بعد اعتماد الهيكل الجديد.</PanelNote></section>
            : <CategoryManager kind={kind} canEdit={editable} counts={counts} onChanged={message => { toast("success", message); recordActivity("settings", "تعديل تصنيفات " + kindLabels[kind], message) }} />}
        </>
      )}
      {tab === "company" && (
        <PanelForm className="rp-card rp-card-pad rp-section" onSubmit={saveCompany}>
          <div className="rp-card-head"><div><h2>بيانات الشركة</h2><p>تظهر في لوحة التحكم وفي الموقع الإلكتروني ورسائل واتساب.</p></div></div>
          {companyError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setCompanyError(null)}>إخفاء</PanelButton>}>{companyError}</PanelNote>}
          {companyDirty && editable && <PanelNote tone="gold" title="تعديلات غير محفوظة">ما غيّرته في بيانات الشركة لم يُحفظ بعد. التجاهل يعيد آخر ما حُفظ.</PanelNote>}
          <div className="rp-form-grid">
            <PanelField label="اسم الشركة" value={company.name} required maxLength={160} disabled={!editable} onChange={event => setCompany({ ...company, name: event.target.value })} />
            <PanelField label="الوصف المختصر" value={company.tagline} maxLength={160} disabled={!editable} onChange={event => setCompany({ ...company, tagline: event.target.value })} />
            <PanelField label="رقم الهاتف" value={company.phone} maxLength={30} dir="ltr" disabled={!editable} placeholder="+967 7xx xxx xxx" onChange={event => setCompany({ ...company, phone: event.target.value })} />
            <PanelField label="رقم واتساب" value={company.whatsapp} maxLength={30} dir="ltr" disabled={!editable} placeholder="+967 7xx xxx xxx" onChange={event => setCompany({ ...company, whatsapp: event.target.value })} />
            <PanelField label="البريد الإلكتروني" value={company.email} maxLength={160} dir="ltr" disabled={!editable} onChange={event => setCompany({ ...company, email: event.target.value })} />
            <PanelField label="العنوان" value={company.address} maxLength={300} disabled={!editable} onChange={event => setCompany({ ...company, address: event.target.value })} />
            <PanelField label="ساعات العمل (اختياري)" value={company.hours} maxLength={160} disabled={!editable} placeholder="مثال: السبت إلى الخميس، 8 صباحاً حتى 6 مساءً" hint="تظهر في صفحة التواصل وتذييل الموقع." onChange={event => setCompany({ ...company, hours: event.target.value })} />
            <PanelField label="رمز العملة" value={company.currency} required maxLength={3} dir="ltr" disabled={!editable} hint="ثلاثة أحرف كبيرة، مثل YER." onChange={event => setCompany({ ...company, currency: event.target.value.toUpperCase() })} />
            <PanelField label="ملاحظة الضريبة (اختياري)" value={company.taxNote} maxLength={300} disabled={!editable} onChange={event => setCompany({ ...company, taxNote: event.target.value })} />
          </div>
          <PanelTextarea label="شروط البيع والتسليم (اختياري)" value={company.terms} maxLength={2000} disabled={!editable} onChange={event => setCompany({ ...company, terms: event.target.value })} />
          {editable && <div className="rp-page-actions">{companyDirty && <PanelButton type="button" variant="ghost" onClick={discardCompany}>تجاهل التعديلات</PanelButton>}<PanelButton type="submit">حفظ بيانات الشركة</PanelButton></div>}
        </PanelForm>
      )}
      {tab === "coverage" && (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>مناطق التغطية</h2><p>المناطق التي تقدم فيها الشركة خدماتها. تظهر في الموقع وفي طلبات العملاء.</p></div></div>
          {areaError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setAreaError(null)}>إخفاء</PanelButton>}>{areaError}</PanelNote>}
          {editable && (
            <div className="rp-inline">
              <PanelField label="منطقة جديدة" value={area} maxLength={120} placeholder="مثال: حي السبعين" onChange={event => setArea(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addArea() } }} />
              <PanelButton onClick={addArea}><Plus size={16} />إضافة</PanelButton>
            </div>
          )}
          {settings.coverage.length === 0
            ? <PanelEmpty icon={<MapPin size={30} />} title="لم تحدد مناطق التغطية بعد" description="أضف المناطق التي تغطيها الشركة لتظهر للعميل في الموقع." />
            : (
              <ul className="rp-order">
                {settings.coverage.map((entry, index) => (
                  <li key={entry}>
                    <span>{entry}</span>
                    {editable && (
                      <div className="rp-row-actions">
                        <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label={"تحريك " + entry + " لأعلى"} onClick={() => moveArea(index, -1)}><ArrowUp size={15} /></PanelButton>
                        <PanelButton size="sm" variant="ghost" icon disabled={index === settings.coverage.length - 1} aria-label={"تحريك " + entry + " لأسفل"} onClick={() => moveArea(index, 1)}><ArrowDown size={15} /></PanelButton>
                        <PanelButton size="sm" variant="danger" icon aria-label={"حذف " + entry} onClick={() => { recordActivity("settings", "حذف منطقة تغطية", entry); toast("info", saved(mutateSettings(current => ({ ...current, coverage: current.coverage.filter(area => area !== entry) })))) }}><Trash2 size={15} /></PanelButton>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
        </section>
      )}
      {tab === "sections" && (
        <div className="rp-dash-grid">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>أقسام اللوحة</h2><p>اختر الأقسام التي تظهر في القائمة الجانبية ورتّبها. الرئيسية والإعدادات أساسيتان.</p></div></div>
            <ul className="rp-order rp-order--rich">
              {settings.sections.map((section, index) => {
                const info = sectionInfo[section.id]
                const Icon = info.icon
                const locked = LOCKED_SECTIONS.includes(section.id)
                return (
                  <li key={section.id}>
                    <span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span>
                    <div><strong>{info.label}</strong><small>{info.description}</small></div>
                    <label className="rp-check"><input type="checkbox" checked={section.visible} disabled={!editable || locked} onChange={() => toggleSection(section.id)} />ظاهر</label>
                    {editable && (
                      <div className="rp-row-actions">
                        <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label={"تحريك " + info.label + " لأعلى"} onClick={() => order(settings.sections, section.id, -1, next => mutateSettings(current => ({ ...current, sections: next })))}><ArrowUp size={15} /></PanelButton>
                        <PanelButton size="sm" variant="ghost" icon disabled={index === settings.sections.length - 1} aria-label={"تحريك " + info.label + " لأسفل"} onClick={() => order(settings.sections, section.id, 1, next => mutateSettings(current => ({ ...current, sections: next })))}><ArrowDown size={15} /></PanelButton>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>اختصارات الصفحة الرئيسية</h2><p>الأزرار السريعة التي تظهر في الرئيسية.</p></div></div>
            <ul className="rp-order rp-order--rich">
              {settings.shortcuts.map((shortcut, index) => (
                <li key={shortcut.id}>
                  <div><strong>{shortcutLabels[shortcut.id]}</strong></div>
                  <label className="rp-check"><input type="checkbox" checked={shortcut.visible} disabled={!editable} onChange={() => toggleShortcut(shortcut.id)} />ظاهر</label>
                  {editable && (
                    <div className="rp-row-actions">
                      <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label={"تحريك " + shortcutLabels[shortcut.id] + " لأعلى"} onClick={() => order(settings.shortcuts, shortcut.id, -1, next => mutateSettings(current => ({ ...current, shortcuts: next })))}><ArrowUp size={15} /></PanelButton>
                      <PanelButton size="sm" variant="ghost" icon disabled={index === settings.shortcuts.length - 1} aria-label={"تحريك " + shortcutLabels[shortcut.id] + " لأسفل"} onClick={() => order(settings.shortcuts, shortcut.id, 1, next => mutateSettings(current => ({ ...current, shortcuts: next })))}><ArrowDown size={15} /></PanelButton>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <PanelNote tone="info">إخفاء قسم لا يحذف بياناته، ويعيده هذا الخيار في أي وقت.</PanelNote>
          </section>
        </div>
      )}
      {tab === "statuses" && (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>حالات عناصر الكتالوج</h2><p>سمِّ الحالات بما يناسب عملك، واختر ما يتاح منها عند إضافة عنصر. المسودة والمنشور أساسيتان.</p></div></div>
          {statusError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setStatusError(null)}>إخفاء</PanelButton>}>{statusError}</PanelNote>}
          {statusesDirty && editable && <PanelNote tone="gold" title="تعديلات غير محفوظة">ما غيّرته في الحالات لم يُحفظ بعد. التجاهل يعيد آخر ما حُفظ.</PanelNote>}
          <ul className="rp-order rp-order--rich">
            {statuses.map((status, index) => (
              <li key={status.key}>
                <PanelBadge tone={status.tone}>{status.label || "—"}</PanelBadge>
                <PanelField label="الاسم" value={status.label} maxLength={40} disabled={!editable} onChange={event => setStatuses(current => current.map((entry, position) => position === index ? { ...entry, label: event.target.value } : entry))} />
                <PanelSelect label="اللون" value={status.tone} disabled={!editable} onChange={event => setStatuses(current => current.map((entry, position) => position === index ? { ...entry, tone: event.target.value as BadgeTone } : entry))}>
                  {tones.map(tone => <option key={tone} value={tone}>{toneLabels[tone]}</option>)}
                </PanelSelect>
                <label className="rp-check"><input type="checkbox" checked={status.available} disabled={!editable || LOCKED_STATUSES.includes(status.key)} onChange={event => setStatuses(current => current.map((entry, position) => position === index ? { ...entry, available: event.target.checked } : entry))} />متاحة</label>
              </li>
            ))}
          </ul>
          {editable && <div className="rp-page-actions">{statusesDirty && <PanelButton variant="ghost" onClick={discardStatuses}>تجاهل التعديلات</PanelButton>}<PanelButton onClick={saveStatuses}>حفظ الحالات</PanelButton></div>}
        </section>
      )}
      {tab === "data" && (
        <div className="rp-dash-grid">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>النسخ الاحتياطي</h2><p>كل ما أدخلته في اللوحة في ملف واحد: الإعدادات، الفريق، الكتالوج، المبيعات، وسجل النشاط.</p></div></div>
            <PanelNote tone="gold">في وضع المعاينة تُحفظ البيانات في هذا المتصفح فقط. احتفظ بنسخة احتياطية قبل مسح بيانات المتصفح أو الانتقال إلى جهاز آخر.</PanelNote>
            <dl className="rp-dl">
              <div><dt>عناصر الكتالوج</dt><dd className="rp-num">{CATALOG_KINDS.reduce((sum, entry) => sum + preview[entry].items.length, 0)}</dd></div>
              <div><dt>العملاء</dt><dd className="rp-num">{business.customers.length}</dd></div>
              <div><dt>الطلبات</dt><dd className="rp-num">{business.requests.length}</dd></div>
              <div><dt>عروض الأسعار</dt><dd className="rp-num">{business.quotes.length}</dd></div>
              <div><dt>أعضاء الفريق</dt><dd className="rp-num">{team.members.length}</dd></div>
              <div><dt>عمليات سجل النشاط</dt><dd className="rp-num">{activity.entries.length}</dd></div>
            </dl>
            <div className="rp-page-actions">
              <PanelButton onClick={downloadBackup}><Download size={16} />تصدير نسخة احتياطية</PanelButton>
              {editable && <PanelButton variant="ghost" onClick={() => backupInput.current?.click()}><Upload size={16} />استعادة من ملف</PanelButton>}
              {editable && <input ref={backupInput} type="file" accept="application/json,.json" className="rp-sr" tabIndex={-1} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void pickBackup(file) }} />}
            </div>
            {restoreError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setRestoreError(null)}>إخفاء</PanelButton>}>{restoreError}</PanelNote>}
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>حالة الحفظ</h2><p>أين تُحفظ البيانات الآن.</p></div></div>
            <PanelNote tone={saveState === "failed" ? "danger" : "info"}>
              {saveState === "failed" ? "تعذر الحفظ في هذا المتصفح. صدّر نسخة احتياطية قبل إغلاق الصفحة." : saveState === "saving" ? "جاري الحفظ في هذا المتصفح…" : "البيانات محفوظة في هذا المتصفح، في مساحة التخزين المحلية الخاصة به."}
            </PanelNote>
            <p className="rp-muted">عند ربط الخادم ستُحفظ البيانات على الخادم بدل المتصفح، وتظهر لكل من له صلاحية. هذه النسخة الاحتياطية مخصصة لوضع المعاينة فقط.</p>
          </section>
        </div>
      )}
      {tab === "display" && (
        <div className="rp-dash-grid">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>تفضيلات العرض</h2><p>خاصة بهذا المتصفح فقط.</p></div></div>
            <div className="rp-form-stack">
              <Choice label="المظهر" value={preferences.theme} onChange={value => updatePreferences({ theme: value as Preferences["theme"] })} options={[{ value: "light", label: "فاتح", icon: Sun }, { value: "dark", label: "داكن", icon: Moon }, { value: "system", label: "تلقائي", icon: Monitor }]} />
              <Choice label="كثافة العرض" value={preferences.density} onChange={value => updatePreferences({ density: value as Preferences["density"] })} options={[{ value: "compact", label: "مضغوطة" }, { value: "comfortable", label: "مريحة" }]} />
              <Choice label="الحركة" value={preferences.motion} onChange={value => updatePreferences({ motion: value as Preferences["motion"] })} options={[{ value: "system", label: "تلقائية" }, { value: "reduced", label: "مخفضة" }]} />
            </div>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>إعادة الضبط</h2><p>يعيد كل إعدادات اللوحة إلى الوضع الافتراضي، ولا يحذف تفضيلات العرض.</p></div></div>
            <PanelNote tone="info">تُحفظ الإعدادات في هذا المتصفح فقط. عند ربط الخادم ستُحفظ مع حسابك وتظهر لكل من له صلاحية.</PanelNote>
            {editable && <PanelButton variant="danger" onClick={() => setConfirmReset(true)}><RotateCcw size={16} />استعادة الإعدادات الافتراضية</PanelButton>}
          </section>
        </div>
      )}
      <PanelModal
        open={confirmReset}
        title="استعادة الإعدادات الافتراضية"
        onClose={() => setConfirmReset(false)}
        footer={<><PanelButton size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={doResetAll}><RotateCcw size={15} />إعادة الضبط</PanelButton></>}
      >
        <p>سيُستبدل كل ما يلي بالإعدادات الافتراضية: التصنيفات وخصائصها، وبيانات الشركة، ومناطق التغطية، وأقسام اللوحة واختصاراتها، وأسماء الحالات وتوافرها، ومحتوى الموقع كله. لا يمس ذلك تفضيلات العرض، ولا عناصر الكتالوج ولا المبيعات ولا العملاء ولا سجل النشاط. لا يمكن التراجع عن ذلك إلا باستعادة نسخة احتياطية.</p>
      </PanelModal>
      <PanelModal
        open={restore !== null}
        title="استعادة نسخة احتياطية"
        onClose={() => setRestore(null)}
        footer={<><PanelButton size="sm" variant="ghost" onClick={() => setRestore(null)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={confirmRestore}>استعادة الآن</PanelButton></>}
      >
        <p>{restore && (() => { const counts = backupCounts(restore); return "سيحل محتوى الملف محل كل البيانات الحالية في هذا المتصفح: " + counts.items + " عنصر، " + counts.customers + " عميل، " + counts.requests + " طلب، " + counts.quotes + " عرض سعر، " + counts.members + " عضو. لا يمكن التراجع عن ذلك." })()}</p>
      </PanelModal>
    </>
  )
}
