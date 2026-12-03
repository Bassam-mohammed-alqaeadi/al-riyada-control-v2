"use client"

// Public website settings: pages, home content, contact details and search-engine text. The public site is not
// launched yet; these settings prepare it and are kept in the browser until the backend owns them.
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Globe, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelNote, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { usePreviewState } from "@/features/catalog/use-preview"
import { useAccess } from "@/features/team/store"
import { useSettings, mutateSettings } from "@/features/settings/store"
import { LOCKED_PAGES, WEBSITE_PAGE_IDS, validateWebsite, websitePageLabels, type Website } from "@/features/settings/model"

export function WebsitePage() {
  const { toast } = usePanel()
  const access = useAccess("website")
  const settings = useSettings()
  const catalog = usePreviewState()
  const [draft, setDraft] = useState<Website>(settings.website)
  const [error, setError] = useState<string | null>(null)
  if (access === "none") return <PanelEmpty icon={<Globe size={30} />} title="لا تملك صلاحية الوصول إلى «الموقع الإلكتروني»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"
  const company = settings.company
  const visiblePages = draft.pages.filter(page => page.visible)
  const published = (kind: "product" | "service" | "bundle") => catalog[kind].items.filter(item => item.status === "published").length
  function patch(next: Partial<Website>) { setDraft(current => ({ ...current, ...next })) }
  function togglePage(id: Website["pages"][number]["id"]) {
    setDraft(current => ({ ...current, pages: current.pages.map(page => page.id === id ? { ...page, visible: !page.visible } : page) }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const issue = validateWebsite(draft)
    if (issue) { setError(issue); return }
    const saved = mutateSettings(current => ({ ...current, website: draft }))
    setError(null)
    toast("success", saved ? "تم حفظ إعدادات الموقع." : "تم الحفظ لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.")
  }
  return (
    <>
      <div className="rp-page-head">
        <div><h1>الموقع الإلكتروني</h1><p>صفحات الموقع ومحتوى الصفحة الرئيسية وبيانات التواصل.</p></div>
        <div className="rp-page-actions"><PanelBadge tone="warn">الموقع العام لم يُطلق بعد</PanelBadge></div>
      </div>
      <PanelNote tone="gold" title="معاينة تفاعلية مؤقتة">هذه الإعدادات تُجهَّز للموقع العام وتُحفظ في المتصفح. عند إطلاق الموقع وربط الخادم ستُقرأ منه مباشرة.</PanelNote>
      <div className="rp-dash-grid">
        <form className="rp-page" onSubmit={submit} noValidate>
          {error && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setError(null)}>إخفاء</PanelButton>}>{error}</PanelNote>}
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>الصفحات والقوائم</h2><p>الصفحات التي تظهر في قائمة الموقع. الصفحة الرئيسية وصفحة التواصل أساسيتان.</p></div></div>
            <div className="rp-checks rp-checks--grid">
              {WEBSITE_PAGE_IDS.map(id => (
                <label key={id} className="rp-check">
                  <input type="checkbox" checked={draft.pages.find(page => page.id === id)?.visible ?? true} disabled={!editable || LOCKED_PAGES.includes(id)} onChange={() => togglePage(id)} />
                  {websitePageLabels[id]}
                </label>
              ))}
            </div>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>الصفحة الرئيسية</h2><p>العنوان والنص التعريفي وشريط الإعلان العلوي.</p></div></div>
            <PanelField label="العنوان الرئيسي" value={draft.heroTitle} maxLength={120} disabled={!editable} placeholder={company.name + " " + company.tagline} onChange={event => patch({ heroTitle: event.target.value })} hint={draft.heroTitle.length + " / 120"} />
            <PanelTextarea label="النص التعريفي" value={draft.heroSubtitle} maxLength={300} disabled={!editable} placeholder="سطر يوضح ما تقدمه الشركة للعميل." onChange={event => patch({ heroSubtitle: event.target.value })} />
            <PanelField label="شريط الإعلان (اختياري)" value={draft.announcement} maxLength={160} disabled={!editable} placeholder="مثال: خدمة الطوارئ متاحة طوال الأسبوع" onChange={event => patch({ announcement: event.target.value })} />
            <label className="rp-check"><input type="checkbox" checked={draft.showPrices} disabled={!editable} onChange={event => patch({ showPrices: event.target.checked })} />إظهار الأسعار في صفحات المنتجات والخدمات</label>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>التواصل والروابط</h2><p>أرقام الشركة وبريدها وعنوانها تأتي من بيانات الشركة.</p></div><Link href="/admin/settings?tab=company" className="rp-btn rp-btn-ghost rp-btn-sm">تعديل بيانات الشركة</Link></div>
            <dl className="rp-dl">
              <div><dt>الهاتف</dt><dd className="rp-num">{company.phone || "غير محدد"}</dd></div>
              <div><dt>واتساب</dt><dd className="rp-num">{company.whatsapp || "غير محدد"}</dd></div>
              <div><dt>البريد الإلكتروني</dt><dd>{company.email || "غير محدد"}</dd></div>
              <div><dt>العنوان</dt><dd>{company.address || "غير محدد"}</dd></div>
            </dl>
            <div className="rp-form-grid">
              <PanelField label="رابط فيسبوك (اختياري)" value={draft.social.facebook} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, facebook: event.target.value } })} />
              <PanelField label="رابط إنستغرام (اختياري)" value={draft.social.instagram} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, instagram: event.target.value } })} />
              <PanelField label="رابط منصة إكس (اختياري)" value={draft.social.x} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, x: event.target.value } })} />
            </div>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>الظهور في محركات البحث</h2><p>العنوان والوصف اللذان يظهران في نتائج البحث.</p></div></div>
            <PanelField label="عنوان الصفحة" value={draft.seoTitle} maxLength={70} disabled={!editable} placeholder={company.name} onChange={event => patch({ seoTitle: event.target.value })} hint={draft.seoTitle.length + " / 70"} />
            <PanelTextarea label="وصف الصفحة" value={draft.seoDescription} maxLength={160} disabled={!editable} onChange={event => patch({ seoDescription: event.target.value })} />
          </section>
          {editable && <div className="rp-page-actions"><PanelButton type="submit">حفظ إعدادات الموقع</PanelButton></div>}
        </form>
        <div className="rp-page">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>معاينة شكل الموقع</h2><p>توضيح تقريبي لكيفية ظهور الصفحة الرئيسية.</p></div></div>
            <div className="rp-site">
              {draft.announcement && <div className="rp-site-bar">{draft.announcement}</div>}
              <div className="rp-site-head"><strong>{company.name}</strong><nav>{visiblePages.map(page => <span key={page.id}>{websitePageLabels[page.id]}</span>)}</nav></div>
              <div className="rp-site-hero">
                <h3>{draft.heroTitle || company.name + " " + company.tagline}</h3>
                <p>{draft.heroSubtitle || "النص التعريفي يظهر هنا."}</p>
                <span className="rp-site-cta">تواصل معنا</span>
              </div>
              <div className="rp-site-stats">
                <div><small>منتجات منشورة</small><b className="rp-num">{published("product")}</b></div>
                <div><small>خدمات منشورة</small><b className="rp-num">{published("service")}</b></div>
                <div><small>باقات منشورة</small><b className="rp-num">{published("bundle")}</b></div>
              </div>
              <div className="rp-site-foot">
                {company.phone && <span><Phone size={14} />{company.phone}</span>}
                {company.whatsapp && <span><MessageCircle size={14} />{company.whatsapp}</span>}
                {company.email && <span><Mail size={14} />{company.email}</span>}
                {company.address && <span><MapPin size={14} />{company.address}</span>}
                {!company.phone && !company.whatsapp && !company.email && !company.address && <span>أضف بيانات التواصل من إعدادات الشركة لتظهر هنا.</span>}
              </div>
            </div>
            {settings.coverage.length > 0 && <p className="rp-muted">مناطق التغطية: {settings.coverage.join("، ")}</p>}
          </section>
        </div>
      </div>
    </>
  )
}
