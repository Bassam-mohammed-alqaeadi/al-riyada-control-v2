"use client"

// Public website settings: pages, home content, the company's own statements, questions, contact links and
// search-engine text. The website at / reads the same settings, so every change here shows in its preview.
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ExternalLink, Globe, Plus, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelNote, PanelSelect, PanelSwitch, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { useIndicator } from "@/features/panel/use-indicator"
import { usePreviewState } from "@/features/catalog/use-preview"
import { MediaManager } from "@/features/catalog/components/media-manager"
import { HomeSectionsEditor } from "./home-sections"
import { SITE_HERO_SLOT, clearSlotMedia, describeSlotMedia, linkSlotMedia, removeSlotMedia, reorderSlotMedia, siteCaseSlot, uploadSlotMedia } from "@/features/catalog/slot-media"
import { slotMedia } from "@/features/site/model"
import type { MediaKind } from "@/features/catalog/model"
import { useAccess } from "@/features/team/store"
import { recordActivity } from "@/features/activity/store"
import { useSettings, mutateSettings } from "@/features/settings/store"
import { PanelSaved, useSavedFlag } from "@/features/panel/motion"
import { CATALOG_KINDS, DISPLAY_LIMITS, HERO_CTA_TARGETS, INSECT_MODES, LOCKED_PAGES, MAX_CASES, MAX_FAQ, MAX_REVIEWS, MAX_STATS, MAX_STEPS, MAX_WHY, WEBSITE_PAGE_IDS, WEBSITE_TABS, heroCtaTargetLabels, insectModeLabels, moveSetting, validateWebsite, websitePageLabels, type Website, type WebsiteCase, type WebsiteFaq, type WebsitePageId, type WebsiteReview, type WebsiteStat, type WebsiteStep, type WebsiteTab, type WebsiteWhy } from "@/features/settings/model"

const entryId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10)
const limit = (message: string) => `الحد الأقصى ${message}.`
const stepLabels: Record<WebsiteTab, { title: string; text: string }> = {
  pages: { title: "الصفحات", text: "الصفحات التي تظهر في قائمة الموقع، ومعاينة الموقع نفسه." },
  home: { title: "الصفحة الرئيسية", text: "العنوان والنص التعريفي وسطر الوعد وشريط الإعلان وخطوات الطلب." },
  about: { title: "من نحن والثقة", text: "نبذة الشركة وما تلتزم به من سلامة وضمان، وأرقامها وتقييمات عملائها." },
  faq: { title: "الأسئلة الشائعة", text: "الأسئلة التي تظهر للزائر في الموقع." },
  contact: { title: "التواصل والظهور", text: "روابط حسابات التواصل ونص الظهور في محركات البحث." },
  media: { title: "الصور والفيديو", text: "ما يظهر للزائر من صور وفيديو، وواجهة الصفحة الرئيسية، وحالات قبل وبعد." },
  interact: { title: "التفاعل", text: "أدوات التفاعل في الموقع، وحركة الحشرات في خلفية الواجهة." },
}

export function WebsitePage({ tab }: { tab: WebsiteTab }) {
  const { toast } = usePanel()
  const access = useAccess("website")
  const settings = useSettings()
  const catalog = usePreviewState()
  const [base, setBase] = useState(settings.website)
  const [draft, setDraft] = useState<Website>(settings.website)
  const [error, setError] = useState<string | null>(null)
  const { saved: justSaved, markSaved } = useSavedFlag()
  const [mediaBusy, setMediaBusy] = useState(false)
  const tabsMarker = useIndicator<HTMLElement>('[aria-current="page"]', tab)
  const insectsMarker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', draft.insects)
  const [mediaError, setMediaError] = useState<string | null>(null)
  // Settings replaced from outside the form (demo data, backup restore, clearing) replace the form's content too.
  if (base !== settings.website) { setBase(settings.website); setDraft(settings.website) }
  if (access === "none") return <PanelEmpty icon={<Globe size={30} />} title="لا تملك صلاحية الوصول إلى «الموقع الإلكتروني»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"
  const company = settings.company
  // The draft differs from the last saved website settings: show it, and let the owner save or drop it.
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings.website)
  function discardDraft() { setDraft(settings.website); setError(null) }
  const published = (kind: "product" | "service" | "bundle") => catalog[kind].items.filter(item => item.status === "published").length
  const patch = (next: Partial<Website>) => setDraft(current => ({ ...current, ...next }))
  const listActions = <T extends { id: string }>(list: T[], set: (next: T[]) => void, max: number, unit: string, blank: T) => ({
    add: () => { if (list.length >= max) { setError(limit(max + " " + unit)); return } setError(null); set([...list, blank]) },
    remove: (id: string) => set(list.filter(entry => entry.id !== id)),
    move: (id: string, direction: -1 | 1) => set(moveSetting(list, id, direction)),
    update: (id: string, next: Partial<T>) => set(list.map(entry => entry.id === id ? { ...entry, ...next } : entry)),
  })
  const steps = listActions<WebsiteStep>(draft.steps, steps => patch({ steps }), MAX_STEPS, "خطوات", { id: entryId(), title: "", description: "" })
  const questions = listActions<WebsiteFaq>(draft.faq, faq => patch({ faq }), MAX_FAQ, "سؤالاً", { id: entryId(), question: "", answer: "" })
  const reasons = listActions<WebsiteWhy>(draft.why, entries => patch({ why: entries }), MAX_WHY, "أسباب", { id: entryId(), title: "", description: "" })
  // What the visitor sees depends on what the owner has entered; this list shows what is still open.
  const publishedTotal = CATALOG_KINDS.reduce((total, kind) => total + published(kind), 0)
  const snippet = (text: string) => text.trim().slice(0, 60) + (text.trim().length > 60 ? "…" : "")
  const checks = [
    { label: "بيانات التواصل", done: Boolean(company.phone || company.whatsapp || company.email), detail: company.phone || company.whatsapp || company.email || "لا توجد بيانات بعد", href: "/admin/settings?tab=company" },
    { label: "ساعات العمل", done: Boolean(company.hours), detail: company.hours || "غير محددة", href: "/admin/settings?tab=company" },
    { label: "مناطق التغطية", done: settings.coverage.length > 0, detail: settings.coverage.length > 0 ? settings.coverage.length + " منطقة" : "لا توجد مناطق بعد", href: "/admin/settings?tab=coverage" },
    { label: "نبذة الشركة", done: Boolean(draft.about.trim()), detail: draft.about.trim() ? snippet(draft.about) : "غير مكتوبة", href: "/admin/website?tab=about" },
    { label: "لماذا تختارنا", done: draft.why.length > 0, detail: draft.why.length > 0 ? draft.why.length + " نقاط" : "لا توجد نقاط بعد", href: "/admin/website?tab=about" },
    { label: "السلامة والمواد", done: Boolean(draft.safety.trim()), detail: draft.safety.trim() ? snippet(draft.safety) : "غير مكتوبة", href: "/admin/website?tab=about" },
    { label: "الضمان", done: Boolean(draft.guarantee.trim()), detail: draft.guarantee.trim() ? snippet(draft.guarantee) : "غير مكتوب", href: "/admin/website?tab=about" },
    { label: "أرقام الشركة", done: draft.stats.length > 0, detail: draft.stats.length > 0 ? draft.stats.length + " أرقام" : "لا توجد أرقام بعد", href: "/admin/website?tab=about" },
    { label: "تقييمات العملاء", done: draft.reviews.length > 0, detail: draft.reviews.length > 0 ? draft.reviews.length + " تقييمات" : "لا توجد تقييمات بعد", href: "/admin/website?tab=about" },
    { label: "عناصر منشورة في الكتالوج", done: publishedTotal > 0, detail: publishedTotal > 0 ? publishedTotal + " عنصر منشور" : "لا توجد عناصر منشورة بعد", href: "/admin/catalog" },
  ]
  const completed = checks.filter(check => check.done).length
  const stats = listActions<WebsiteStat>(draft.stats, values => patch({ stats: values }), MAX_STATS, "أرقام", { id: entryId(), value: "", label: "" })
  const reviews = listActions<WebsiteReview>(draft.reviews, entries => patch({ reviews: entries }), MAX_REVIEWS, "تقييماً", { id: entryId(), name: "", area: "", text: "", rating: 5 })
  const cases = listActions<WebsiteCase>(draft.cases, entries => patch({ cases: entries }), MAX_CASES, "حالات", { id: entryId(), title: "", text: "" })
  const rowActions = <T extends { id: string }>(actions: ReturnType<typeof listActions<T>>, entry: T, index: number, total: number, label: string) => editable && (
    <div className="rp-row-actions">
      <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label={"تحريك " + label + " لأعلى"} onClick={() => actions.move(entry.id, -1)}><ArrowUp size={15} /></PanelButton>
      <PanelButton size="sm" variant="ghost" icon disabled={index === total - 1} aria-label={"تحريك " + label + " لأسفل"} onClick={() => actions.move(entry.id, 1)}><ArrowDown size={15} /></PanelButton>
      <PanelButton size="sm" variant="danger" icon aria-label={"حذف " + label} onClick={() => actions.remove(entry.id)}><Trash2 size={15} /></PanelButton>
    </div>
  )
  // Pictures and videos of the website itself are written to the preview store at once; the switches and the texts
  // of the cases are saved with the rest of the website settings by the save button.
  async function run(message: string, action: () => Promise<void> | void) {
    setMediaBusy(true); setMediaError(null)
    try { await action(); toast("success", message) }
    catch (failure) { setMediaError(failure instanceof Error ? failure.message : "تعذر تنفيذ العملية.") }
    finally { setMediaBusy(false) }
  }
  const slotManager = (slot: string, limit: number, kinds: MediaKind[], title: string) => (
    <MediaManager
      media={slotMedia(catalog, slot)}
      loading={false}
      canEdit={editable}
      busy={mediaBusy}
      resetToken={0}
      limit={limit}
      kinds={kinds}
      title={title}
      onUpload={files => void run("تم رفع الملف.", () => uploadSlotMedia(slot, files))}
      onLink={(url, mediaKind, linkTitle) => void run("تم حفظ الرابط الخارجي.", () => linkSlotMedia(slot, url, mediaKind, linkTitle))}
      onMove={(index, direction) => {
        const ids = slotMedia(catalog, slot).map(entry => entry.id)
        const target = index + direction
        if (target < 0 || target >= ids.length) return
        const next = [...ids]
        next[index] = ids[target]
        next[target] = ids[index]
        reorderSlotMedia(slot, next)
      }}
      onReorder={ids => reorderSlotMedia(slot, ids)}
      onDescribe={(entry, alt) => describeSlotMedia(slot, entry.id, alt)}
      onRemove={entry => removeSlotMedia(slot, entry.id)}
      onReload={() => setMediaError(null)}
    />
  )
  function togglePage(id: WebsitePageId) {
    setDraft(current => ({ ...current, pages: current.pages.map(page => page.id === id ? { ...page, visible: !page.visible } : page) }))
  }
  function toggleInsectPage(id: WebsitePageId) {
    setDraft(current => ({ ...current, insectPages: current.insectPages.includes(id) ? current.insectPages.filter(entry => entry !== id) : [...current.insectPages, id] }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const issue = validateWebsite(draft)
    if (issue) { setError(issue); return }
    const saved = mutateSettings(current => ({ ...current, website: draft }))
    // A case the owner deleted takes its two pictures with it; the media of the other cases stays.
    for (const entry of settings.website.cases) if (!draft.cases.some(kept => kept.id === entry.id)) clearSlotMedia(siteCaseSlot(entry.id))
    setError(null)
    markSaved()
    recordActivity("website", "حفظ محتوى الموقع", stepLabels[tab].title)
    toast("success", saved ? "حُفظ في هذا المتصفح فقط — لم يُرسل إلى أي خادم." : "تم الحفظ لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.")
  }

  return (
    <>
      <div className="rp-page-head">
        <div><h1>الموقع الإلكتروني</h1><p>صفحات الموقع ومحتواه. ما تحفظه هنا يظهر للزائر في الموقع.</p></div>
        <div className="rp-page-actions">
          <PanelBadge tone="warn">الموقع العام لم يُطلق بعد</PanelBadge>
          <Link href="/" className="rp-btn rp-btn-soft"><ExternalLink size={16} />معاينة الموقع</Link>
        </div>
      </div>
      <PanelNote tone="gold" title="معاينة تفاعلية مؤقتة">هذه الإعدادات تُحفظ في المتصفح، ويقرأها الموقع في وضع المعاينة. عند إطلاق الموقع وربط الخادم ستُقرأ منه مباشرة.</PanelNote>
      <nav ref={tabsMarker} className="rp-tabs" aria-label="أقسام الموقع الإلكتروني">
        {WEBSITE_TABS.map(item => <Link key={item.id} href={"/admin/website?tab=" + item.id} aria-current={tab === item.id ? "page" : undefined}>{item.label}</Link>)}
      </nav>
      <PanelForm className="rp-page" onSubmit={submit}>
        {error && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setError(null)}>إخفاء</PanelButton>}>{error}</PanelNote>}
        {dirty && editable && (
          <PanelNote tone="gold" title="تعديلات غير محفوظة" action={<><PanelButton size="sm" variant="ghost" onClick={discardDraft}>تجاهل التعديلات</PanelButton><PanelButton size="sm" type="submit">حفظ التعديلات</PanelButton></>}>
            ما غيّرته هنا لم يُحفظ بعد، ولن يظهر في معاينة الموقع حتى تحفظه. التجاهل يعيد آخر ما حُفظ. ملفات الصور والفيديو تُحفظ فور رفعها.
          </PanelNote>
        )}

        {tab === "pages" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>اكتمال محتوى الموقع</h2><p>ما يكتمل هنا يظهر للزائر. الباقي اختياري ويمكن إضافته في أي وقت.</p></div><PanelBadge tone={completed === checks.length ? "success" : "gold"}>{completed + " من " + checks.length}</PanelBadge></div>
              <dl className="rp-dl">
                {checks.map(check => (
                  <div key={check.label}>
                    <dt>{check.label} {check.done && <PanelBadge tone="success">مكتمل</PanelBadge>}</dt>
                    <dd>{check.detail}{!check.done && <> · <Link href={check.href} className="rp-btn rp-btn-ghost rp-btn-sm">إضافة</Link></>}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>{stepLabels.pages.title}</h2><p>{stepLabels.pages.text}</p></div></div>
              <div className="rp-checks rp-checks--grid">
                {WEBSITE_PAGE_IDS.map(id => (
                  <label key={id} className="rp-check">
                    <input type="checkbox" checked={LOCKED_PAGES.includes(id) ? true : draft.pages.find(page => page.id === id)?.visible ?? true} disabled={!editable || LOCKED_PAGES.includes(id)} onChange={() => togglePage(id)} />
                    {websitePageLabels[id]}
                    {LOCKED_PAGES.includes(id) && <span className="rp-muted"> · إلزامية</span>}
                  </label>
                ))}
              </div>
              <PanelNote tone="info">الصفحة المخفية تختفي من قائمة الموقع ورابطها، ولا يحذف ذلك محتواها. صفحتا «الرئيسية» و«تواصل معنا» إلزاميتان وتظهران دائماً. صفحة «أعمالنا» لا تظهر في القائمة إلا إذا أضفت فيها حالة واحدة على الأقل بصورتيها.</PanelNote>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>معاينة الموقع</h2><p>يفتح الموقع في هذا التبويب، فتبقى البيانات المؤقتة التي أدخلتها متاحة.</p></div><Link href="/" className="rp-btn rp-btn-primary"><ExternalLink size={16} />فتح معاينة الموقع</Link></div>
              <dl className="rp-dl">
                {CATALOG_KINDS.map(kind => <div key={kind}><dt>{kind === "product" ? "منتجات منشورة" : kind === "service" ? "خدمات منشورة" : "باقات منشورة"}</dt><dd className="rp-num">{published(kind)}</dd></div>)}
                <div><dt>مناطق التغطية</dt><dd className="rp-num">{settings.coverage.length}</dd></div>
              </dl>
              <PanelNote tone="info">يظهر للزائر ما نشرته فقط. العناصر بحالة «مسودة» أو «جاهز للنشر» تبقى داخل اللوحة.</PanelNote>
            </section>
          </>
        )}

        {tab === "home" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>واجهة الصفحة الرئيسية</h2><p>أول ما يقرأه الزائر.</p></div></div>
              <PanelField label="العنوان الرئيسي" value={draft.heroTitle} maxLength={120} disabled={!editable} placeholder={company.name + " " + company.tagline} onChange={event => patch({ heroTitle: event.target.value })} hint={draft.heroTitle.length + " من 120 حرفاً"} />
              <PanelTextarea label="النص التعريفي" value={draft.heroSubtitle} maxLength={300} disabled={!editable} placeholder="سطر يوضح ما تقدمه الشركة للعميل." onChange={event => patch({ heroSubtitle: event.target.value })} />
              <PanelField label="سطر الوعد (اختياري)" value={draft.promise} maxLength={160} disabled={!editable} placeholder="مثال: معاينة خلال 24 ساعة" onChange={event => patch({ promise: event.target.value })} hint="يظهر كشارة تحت العنوان. اكتب ما تلتزم به فعلاً." />
              <PanelField label="شريط الإعلان (اختياري)" value={draft.announcement} maxLength={160} disabled={!editable} placeholder="مثال: خدمة الطوارئ متاحة طوال الأسبوع" onChange={event => patch({ announcement: event.target.value })} />
              <label className="rp-check"><input type="checkbox" checked={draft.showPrices} disabled={!editable} onChange={event => patch({ showPrices: event.target.checked })} />إظهار الأسعار في صفحات المنتجات والخدمات</label>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>أزرار الواجهة</h2><p>الزران تحت العنوان في الصفحة الرئيسية. غيّر نص كل زر ووجهته من صفحات الموقع نفسه.</p></div></div>
              <div className="rp-form-grid">
                <PanelField label="نص الزر الرئيسي" value={draft.heroPrimaryLabel} maxLength={40} required disabled={!editable} onChange={event => patch({ heroPrimaryLabel: event.target.value })} />
                <PanelSelect label="وجهة الزر الرئيسي" value={draft.heroPrimaryTarget} disabled={!editable} onChange={event => patch({ heroPrimaryTarget: event.target.value as Website["heroPrimaryTarget"] })}>
                  {HERO_CTA_TARGETS.map(target => <option key={target} value={target}>{heroCtaTargetLabels[target]}</option>)}
                </PanelSelect>
                <PanelField label="نص الزر الثاني (اختياري)" value={draft.heroSecondaryLabel} maxLength={40} disabled={!editable} placeholder="اتركه فارغاً لإخفاء الزر الثاني" onChange={event => patch({ heroSecondaryLabel: event.target.value })} />
                <PanelSelect label="وجهة الزر الثاني" value={draft.heroSecondaryTarget} disabled={!editable} onChange={event => patch({ heroSecondaryTarget: event.target.value as Website["heroSecondaryTarget"] })}>
                  {HERO_CTA_TARGETS.map(target => <option key={target} value={target}>{heroCtaTargetLabels[target]}</option>)}
                </PanelSelect>
              </div>
              <PanelNote tone="info">الزر الثاني لا يظهر للزائر إن كانت وجهته صفحة بلا محتوى منشور (خدمات بلا عناصر منشورة مثلاً)، حتى لو كتبت نصاً له.</PanelNote>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>أقسام الصفحة الرئيسية</h2><p>رتّب الأقسام التي تظهر تحت الواجهة، أو أخفِ ما لا تحتاجه. يُحفظ الترتيب مع بقية إعدادات الموقع.</p></div></div>
              <HomeSectionsEditor value={draft.homeSections} onChange={homeSections => patch({ homeSections })} disabled={!editable} />
              <PanelNote tone="info">الواجهة في أعلى الصفحة وشريط «جاهزون لخدمتك» في آخرها يبقيان دائماً. القسم الذي لا محتوى له لا يظهر للزائر حتى لو كان ظاهراً هنا.</PanelNote>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>حدود العرض في الصفحة الرئيسية</h2><p>كم يعرض الموقع من كل قائمة في الرئيسية. التقييمات والأرقام لها حدها من عدد ما أدخلته (حتى 12 تقييماً وحتى 4 أرقام).</p></div></div>
              <div className="rp-form-grid">
                <PanelField label="منتجات في الرئيسية" type="number" value={draft.displayLimits.homeProducts} min={DISPLAY_LIMITS.homeProducts.min} max={DISPLAY_LIMITS.homeProducts.max} disabled={!editable} hint="بين 1 و12، الافتراضي 4." onChange={event => patch({ displayLimits: { ...draft.displayLimits, homeProducts: Number(event.target.value) } })} />
                <PanelField label="باقات في الرئيسية" type="number" value={draft.displayLimits.homeBundles} min={DISPLAY_LIMITS.homeBundles.min} max={DISPLAY_LIMITS.homeBundles.max} disabled={!editable} hint="بين 1 و12، الافتراضي 3." onChange={event => patch({ displayLimits: { ...draft.displayLimits, homeBundles: Number(event.target.value) } })} />
                <PanelField label="أسئلة في الرئيسية" type="number" value={draft.displayLimits.homeFaq} min={DISPLAY_LIMITS.homeFaq.min} max={DISPLAY_LIMITS.homeFaq.max} disabled={!editable} hint="بين 1 و10، الافتراضي 5. كل الأسئلة في صفحة الأسئلة." onChange={event => patch({ displayLimits: { ...draft.displayLimits, homeFaq: Number(event.target.value) } })} />
                <PanelField label="روابط الوصول السريع" type="number" value={draft.displayLimits.quickLinks} min={DISPLAY_LIMITS.quickLinks.min} max={DISPLAY_LIMITS.quickLinks.max} disabled={!editable} hint="بين 1 و12، الافتراضي 6. روابط تصنيفات الخدمات تحت الواجهة." onChange={event => patch({ displayLimits: { ...draft.displayLimits, quickLinks: Number(event.target.value) } })} />
              </div>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>خطوات الطلب</h2><p>تظهر في الصفحة الرئيسية وصفحة الخدمات. احذفها كلها إن لم ترغب في عرضها.</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={steps.add}><Plus size={15} />إضافة خطوة</PanelButton>}</div>
              {draft.steps.length === 0 ? <p className="rp-muted">لا توجد خطوات. لن يظهر قسم «طريقة العمل» في الموقع.</p> : (
                <ul className="rp-site-list">
                  {draft.steps.map((step, index) => (
                    <li key={step.id} className="rp-site-entry">
                      <div className="rp-form-grid">
                        <PanelField label={"عنوان الخطوة " + (index + 1)} value={step.title} maxLength={80} disabled={!editable} onChange={event => steps.update(step.id, { title: event.target.value })} />
                        <PanelField label="الوصف" value={step.description} maxLength={240} disabled={!editable} onChange={event => steps.update(step.id, { description: event.target.value })} />
                      </div>
                      {rowActions(steps, step, index, draft.steps.length, "الخطوة " + (index + 1))}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {tab === "about" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>نبذة الشركة</h2><p>تظهر في صفحة «من نحن».</p></div></div>
              <PanelTextarea label="النبذة" value={draft.about} maxLength={2000} rows={6} disabled={!editable} placeholder="عرّف بالشركة ونشاطها وما تقدمه." onChange={event => patch({ about: event.target.value })} hint={draft.about.length + " من 2000 حرف"} />
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>السلامة والضمان</h2><p>لا يظهر هذان القسمان في الموقع إلا إذا كتبت نصاً. اكتب ما تلتزم به فعلاً فقط.</p></div></div>
              <PanelTextarea label="السلامة والمواد (اختياري)" value={draft.safety} maxLength={600} rows={4} disabled={!editable} placeholder="مثال: نوع المواد المستخدمة وتعليمات ما بعد الرش." onChange={event => patch({ safety: event.target.value })} />
              <PanelTextarea label="الضمان (اختياري)" value={draft.guarantee} maxLength={600} rows={4} disabled={!editable} placeholder="مثال: مدة الضمان وما يشمله." onChange={event => patch({ guarantee: event.target.value })} />
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>لماذا تختارنا</h2><p>حتى 6 أسباب تظهر في الصفحة الرئيسية بعد الخدمات. لا يظهر القسم في الموقع ما دام فارغاً.</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={reasons.add}><Plus size={15} />إضافة سبب</PanelButton>}</div>
              {draft.why.length === 0 ? <p className="rp-muted">لا توجد أسباب مضافة.</p> : (
                <ul className="rp-site-list">
                  {draft.why.map((entry, index) => (
                    <li key={entry.id} className="rp-site-entry">
                      <div className="rp-form-grid">
                        <PanelField label={"العنوان " + (index + 1)} value={entry.title} maxLength={60} disabled={!editable} placeholder="مثال: معاينة قبل التنفيذ" onChange={event => reasons.update(entry.id, { title: event.target.value })} />
                        <PanelField label="الوصف" value={entry.description} maxLength={200} disabled={!editable} onChange={event => reasons.update(entry.id, { description: event.target.value })} />
                      </div>
                      {rowActions(reasons, entry, index, draft.why.length, "السبب " + (index + 1))}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>أرقام الشركة</h2><p>حتى 4 أرقام تظهر في الصفحة الرئيسية. اتركها فارغة إن لم ترد عرضها.</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={stats.add}><Plus size={15} />إضافة رقم</PanelButton>}</div>
              {draft.stats.length === 0 ? <p className="rp-muted">لا توجد أرقام.</p> : (
                <ul className="rp-site-list">
                  {draft.stats.map((stat, index) => (
                    <li key={stat.id} className="rp-site-entry">
                      <div className="rp-form-grid">
                        <PanelField label="الرقم" value={stat.value} maxLength={40} disabled={!editable} placeholder="مثال: +10" onChange={event => stats.update(stat.id, { value: event.target.value })} />
                        <PanelField label="الوصف" value={stat.label} maxLength={60} disabled={!editable} placeholder="مثال: سنوات خبرة" onChange={event => stats.update(stat.id, { label: event.target.value })} />
                      </div>
                      {rowActions(stats, stat, index, draft.stats.length, "الرقم " + (index + 1))}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>تقييمات العملاء</h2><p>تقييمات تضيفها يدوياً. جلب تقييمات Google تلقائياً يحتاج ربط الخادم.</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={reviews.add}><Plus size={15} />إضافة تقييم</PanelButton>}</div>
              {draft.reviews.length === 0 ? <p className="rp-muted">لا توجد تقييمات.</p> : (
                <ul className="rp-site-list">
                  {draft.reviews.map((review, index) => (
                    <li key={review.id} className="rp-site-entry">
                      <div className="rp-form-grid">
                        <PanelField label="اسم العميل" value={review.name} maxLength={80} disabled={!editable} onChange={event => reviews.update(review.id, { name: event.target.value })} />
                        <PanelField label="المنطقة (اختياري)" value={review.area} maxLength={80} disabled={!editable} onChange={event => reviews.update(review.id, { area: event.target.value })} />
                        <PanelSelect label="التقييم" value={review.rating} disabled={!editable} onChange={event => reviews.update(review.id, { rating: Number(event.target.value) })}>
                          {[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value + " من 5"}</option>)}
                        </PanelSelect>
                      </div>
                      <PanelTextarea label="نص التقييم" value={review.text} maxLength={500} rows={3} disabled={!editable} onChange={event => reviews.update(review.id, { text: event.target.value })} />
                      {rowActions(reviews, review, index, draft.reviews.length, "التقييم " + (index + 1))}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {tab === "faq" && (
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>{stepLabels.faq.title}</h2><p>{stepLabels.faq.text}</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={questions.add}><Plus size={15} />إضافة سؤال</PanelButton>}</div>
            {draft.faq.length === 0 ? <p className="rp-muted">لا توجد أسئلة. لن تظهر صفحة الأسئلة في الموقع إلا إذا أضفت سؤالاً واحداً على الأقل.</p> : (
              <ul className="rp-site-list">
                {draft.faq.map((entry, index) => (
                  <li key={entry.id} className="rp-site-entry">
                    <PanelField label={"السؤال " + (index + 1)} value={entry.question} maxLength={160} disabled={!editable} onChange={event => questions.update(entry.id, { question: event.target.value })} />
                    <PanelTextarea label="الإجابة" value={entry.answer} maxLength={600} rows={3} disabled={!editable} onChange={event => questions.update(entry.id, { answer: event.target.value })} />
                    {rowActions(questions, entry, index, draft.faq.length, "السؤال " + (index + 1))}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "contact" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>بيانات التواصل</h2><p>أرقام الشركة وبريدها وعنوانها تأتي من بيانات الشركة، وتظهر في أعلى الموقع وفي تذييله.</p></div><Link href="/admin/settings?tab=company" className="rp-btn rp-btn-ghost rp-btn-sm">تعديل بيانات الشركة</Link></div>
              <dl className="rp-dl">
                <div><dt>الهاتف</dt><dd className="rp-num">{company.phone || "غير محدد"}</dd></div>
                <div><dt>واتساب</dt><dd className="rp-num">{company.whatsapp || "غير محدد"}</dd></div>
                <div><dt>البريد الإلكتروني</dt><dd>{company.email || "غير محدد"}</dd></div>
                <div><dt>العنوان</dt><dd>{company.address || "غير محدد"}</dd></div>
                <div><dt>ساعات العمل</dt><dd>{company.hours || "غير محدد"}</dd></div>
              </dl>
              <div className="rp-form-grid">
                <PanelField label="رابط فيسبوك (اختياري)" value={draft.social.facebook} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, facebook: event.target.value } })} />
                <PanelField label="رابط إنستغرام (اختياري)" value={draft.social.instagram} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, instagram: event.target.value } })} />
                <PanelField label="رابط منصة إكس (اختياري)" value={draft.social.x} maxLength={300} dir="ltr" disabled={!editable} placeholder="https://" onChange={event => patch({ social: { ...draft.social, x: event.target.value } })} />
              </div>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>الظهور في محركات البحث</h2><p>العنوان والوصف اللذان يظهران في نتائج البحث. يُحفظان الآن، ويطبقهما الخادم عند إطلاق الموقع وربطه.</p></div></div>
              <PanelField label="عنوان الصفحة" value={draft.seoTitle} maxLength={70} disabled={!editable} placeholder={company.name} onChange={event => patch({ seoTitle: event.target.value })} hint={draft.seoTitle.length + " من 70 حرفاً"} />
              <PanelTextarea label="وصف الصفحة" value={draft.seoDescription} maxLength={160} disabled={!editable} onChange={event => patch({ seoDescription: event.target.value })} />
              <PanelNote tone="info">في وضع المعاينة يعرض الموقع اسم الشركة وعنوانها الافتراضي؛ تطبيق هذا النص يحتاج ربط الخادم.</PanelNote>
            </section>
          </>
        )}

        {tab === "media" && (
          <>
            {mediaError && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setMediaError(null)}>إخفاء</PanelButton>}>{mediaError}</PanelNote>}
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>ما يظهر للزائر</h2><p>لا يظهر للزائر صورة أو فيديو ما لم ترفعه. هذه المفاتيح تخفي ما رفعته في كل الموقع، وتُحفظ بزر الحفظ.</p></div></div>
              <div className="rp-switches">
                <PanelSwitch label="صور المنتجات والخدمات" hint="في صفحة كل عنصر وفي بطاقات القوائم." checked={draft.showGallery} disabled={!editable} onChange={next => patch({ showGallery: next })} />
                <PanelSwitch label="فيديوهات العناصر" hint="في صفحة كل عنصر." checked={draft.showVideos} disabled={!editable} onChange={next => patch({ showVideos: next })} />
                <PanelSwitch label="صورة أو فيديو الواجهة الرئيسية" hint="في أعلى الصفحة الرئيسية." checked={draft.showHeroMedia} disabled={!editable} onChange={next => patch({ showHeroMedia: next })} />
                <PanelSwitch label="صفحة أعمالنا (قبل وبعد)" hint="في قائمة الموقع وفي صفحتها." checked={draft.showWorks} disabled={!editable} onChange={next => patch({ showWorks: next })} />
              </div>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>واجهة الصفحة الرئيسية</h2><p>صورة واحدة أو فيديو واحد يظهر في خلفية الواجهة. اتركه فارغاً لتبقى الواجهة كما هي.</p></div></div>
              {slotManager(SITE_HERO_SLOT, 1, ["image", "video"], "ملف الواجهة")}
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>أعمالنا: قبل وبعد</h2><p>كل حالة تحتاج عنواناً وصورتين: الأولى «قبل» والثانية «بعد». لا تظهر الحالة في الموقع إلا بصورتيها، وتُحفظ نصوصها بزر الحفظ.</p></div>{editable && <PanelButton size="sm" variant="ghost" onClick={cases.add}><Plus size={15} />إضافة حالة</PanelButton>}</div>
              {draft.cases.length === 0 ? <p className="rp-muted">لا توجد حالات. لن تظهر صفحة «أعمالنا» في الموقع.</p> : (
                <ul className="rp-site-list">
                  {draft.cases.map((entry, index) => (
                    <li key={entry.id} className="rp-site-entry">
                      <div className="rp-form-grid">
                        <PanelField label={"عنوان الحالة " + (index + 1)} value={entry.title} maxLength={80} disabled={!editable} placeholder="مثال: مكافحة الصراصير في مطبخ" onChange={event => cases.update(entry.id, { title: event.target.value })} />
                        <PanelField label="وصف مختصر (اختياري)" value={entry.text} maxLength={300} disabled={!editable} onChange={event => cases.update(entry.id, { text: event.target.value })} />
                      </div>
                      {rowActions(cases, entry, index, draft.cases.length, "الحالة " + (index + 1))}
                      {slotManager(siteCaseSlot(entry.id), 2, ["image"], "صورتا الحالة: الأولى «قبل» والثانية «بعد»")}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {tab === "interact" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>أدوات التفاعل</h2><p>كل أداة تظهر للزائر فقط إذا كانت بياناتها موجودة. أوقف ما لا تريده، ويُحفظ بزر الحفظ.</p></div></div>
              <div className="rp-switches">
                <PanelSwitch label="مُرشِد الخدمة" hint="ثلاثة أسئلة ثم الخدمات المناسبة. في الصفحة الرئيسية وصفحة الخدمات، ويحتاج إلى تصنيف خدمات واحد على الأقل." checked={draft.showGuide} disabled={!editable} onChange={next => patch({ showGuide: next })} />
                <PanelSwitch label="فاحص التغطية" hint="يكتب الزائر منطقته فيعرف إن كانت ضمن قائمة التغطية. في الصفحة الرئيسية وصفحة التواصل." checked={draft.showCoverageCheck} disabled={!editable} onChange={next => patch({ showCoverageCheck: next })} />
                <PanelSwitch label="حاسبة الباقات" hint="اختيار باقة وعددها ثم الإجمالي حسب السعر المعلن. في صفحة الباقات، وتحتاج باقة بسعر ثابت." checked={draft.showBundleCalculator} disabled={!editable} onChange={next => patch({ showBundleCalculator: next })} />
                <PanelSwitch label="عدّادات الأرقام" hint="أرقام الشركة في الصفحة الرئيسية تُعدّ عند ظهورها." checked={draft.showCounters} disabled={!editable} onChange={next => patch({ showCounters: next })} />
                <PanelSwitch label="شرائح التقييمات" hint="تقييمات العملاء تُعرض واحداً بعد الآخر بدل الشبكة." checked={draft.showReviewsCarousel} disabled={!editable} onChange={next => patch({ showReviewsCarousel: next })} />
                <PanelSwitch label="بحث الأسئلة الشائعة" hint="حقل بحث في صفحة الأسئلة." checked={draft.showFaqSearch} disabled={!editable} onChange={next => patch({ showFaqSearch: next })} />
                <PanelSwitch label="تتبّع الطلب" hint="صفحة يدخل فيها الزائر الرقم المرجعي ورقم الهاتف ليرى حالة طلبه." checked={draft.showTracking} disabled={!editable} onChange={next => patch({ showTracking: next })} />
              </div>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>حركة الحشرات</h2><p>ظلال حشرات صغيرة شبه شفافة تتحرك ببطء في خلفية الواجهة. لا تعترض النقر، وتتوقف عند تفضيل تقليل الحركة.</p></div></div>
              <div ref={insectsMarker} className="rp-seg" role="group" aria-label="حركة الحشرات">
                {INSECT_MODES.map(mode => <button key={mode} type="button" aria-pressed={draft.insects === mode} disabled={!editable} onClick={() => patch({ insects: mode })}>{insectModeLabels[mode]}</button>)}
              </div>
              <div className="rp-checks rp-checks--grid">
                {WEBSITE_PAGE_IDS.map(id => (
                  <label key={id} className="rp-check">
                    <input type="checkbox" checked={draft.insectPages.includes(id)} disabled={!editable || draft.insects === "off"} onChange={() => toggleInsectPage(id)} />
                    {websitePageLabels[id]}
                  </label>
                ))}
              </div>
              <PanelNote tone="info">هادئ: خمس حشرات بطيئة. نشط: تسع حشرات أسرع قليلاً. اختر الصفحات التي تظهر فيها. الزائر الذي يفعّل «تقليل الحركة» في جهازه لا يرى الحشرات حتى لو كانت مفعّلة.</PanelNote>
            </section>
          </>
        )}

        {editable && <div className="rp-page-actions"><PanelSaved show={justSaved} /><PanelButton type="submit">حفظ إعدادات الموقع</PanelButton></div>}
      </PanelForm>
    </>
  )
}
