"use client"

// Public website settings: pages, home content, the company's own statements, questions, contact links and
// search-engine text. The website at / reads the same settings, so every change here shows in its preview.
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ExternalLink, Globe, Plus, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { usePreviewState } from "@/features/catalog/use-preview"
import { useAccess } from "@/features/team/store"
import { recordActivity } from "@/features/activity/store"
import { useSettings, mutateSettings } from "@/features/settings/store"
import { CATALOG_KINDS, LOCKED_PAGES, MAX_FAQ, MAX_REVIEWS, MAX_STATS, MAX_STEPS, MAX_WHY, WEBSITE_PAGE_IDS, WEBSITE_TABS, moveSetting, validateWebsite, websitePageLabels, type Website, type WebsiteFaq, type WebsitePageId, type WebsiteReview, type WebsiteStat, type WebsiteStep, type WebsiteTab, type WebsiteWhy } from "@/features/settings/model"

const entryId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10)
const limit = (message: string) => `الحد الأقصى ${message}.`
const stepLabels: Record<WebsiteTab, { title: string; text: string }> = {
  pages: { title: "الصفحات", text: "الصفحات التي تظهر في قائمة الموقع، ومعاينة الموقع نفسه." },
  home: { title: "الصفحة الرئيسية", text: "العنوان والنص التعريفي وسطر الوعد وشريط الإعلان وخطوات الطلب." },
  about: { title: "من نحن والثقة", text: "نبذة الشركة وما تلتزم به من سلامة وضمان، وأرقامها وتقييمات عملائها." },
  faq: { title: "الأسئلة الشائعة", text: "الأسئلة التي تظهر للزائر في الموقع." },
  contact: { title: "التواصل والظهور", text: "روابط حسابات التواصل ونص الظهور في محركات البحث." },
}

export function WebsitePage({ tab }: { tab: WebsiteTab }) {
  const { toast } = usePanel()
  const access = useAccess("website")
  const settings = useSettings()
  const catalog = usePreviewState()
  const [base, setBase] = useState(settings.website)
  const [draft, setDraft] = useState<Website>(settings.website)
  const [error, setError] = useState<string | null>(null)
  // Settings replaced from outside the form (demo data, backup restore, clearing) replace the form's content too.
  if (base !== settings.website) { setBase(settings.website); setDraft(settings.website) }
  if (access === "none") return <PanelEmpty icon={<Globe size={30} />} title="لا تملك صلاحية الوصول إلى «الموقع الإلكتروني»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"
  const company = settings.company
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
  const checks = [
    { label: "بيانات التواصل", done: Boolean(company.phone || company.whatsapp || company.email), href: "/admin/settings?tab=company" },
    { label: "ساعات العمل", done: Boolean(company.hours), href: "/admin/settings?tab=company" },
    { label: "مناطق التغطية", done: settings.coverage.length > 0, href: "/admin/settings?tab=coverage" },
    { label: "نبذة الشركة", done: Boolean(draft.about.trim()), href: "/admin/website?tab=about" },
    { label: "لماذا تختارنا", done: draft.why.length > 0, href: "/admin/website?tab=about" },
    { label: "السلامة والمواد", done: Boolean(draft.safety.trim()), href: "/admin/website?tab=about" },
    { label: "الضمان", done: Boolean(draft.guarantee.trim()), href: "/admin/website?tab=about" },
    { label: "أرقام الشركة", done: draft.stats.length > 0, href: "/admin/website?tab=about" },
    { label: "تقييمات العملاء", done: draft.reviews.length > 0, href: "/admin/website?tab=about" },
    { label: "عناصر منشورة في الكتالوج", done: CATALOG_KINDS.some(kind => published(kind) > 0), href: "/admin/catalog" },
  ]
  const completed = checks.filter(check => check.done).length
  const stats = listActions<WebsiteStat>(draft.stats, values => patch({ stats: values }), MAX_STATS, "أرقام", { id: entryId(), value: "", label: "" })
  const reviews = listActions<WebsiteReview>(draft.reviews, entries => patch({ reviews: entries }), MAX_REVIEWS, "تقييماً", { id: entryId(), name: "", area: "", text: "", rating: 5 })
  const rowActions = <T extends { id: string }>(actions: ReturnType<typeof listActions<T>>, entry: T, index: number, total: number, label: string) => editable && (
    <div className="rp-row-actions">
      <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label={"تحريك " + label + " لأعلى"} onClick={() => actions.move(entry.id, -1)}><ArrowUp size={15} /></PanelButton>
      <PanelButton size="sm" variant="ghost" icon disabled={index === total - 1} aria-label={"تحريك " + label + " لأسفل"} onClick={() => actions.move(entry.id, 1)}><ArrowDown size={15} /></PanelButton>
      <PanelButton size="sm" variant="danger" icon aria-label={"حذف " + label} onClick={() => actions.remove(entry.id)}><Trash2 size={15} /></PanelButton>
    </div>
  )
  function togglePage(id: WebsitePageId) {
    setDraft(current => ({ ...current, pages: current.pages.map(page => page.id === id ? { ...page, visible: !page.visible } : page) }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const issue = validateWebsite(draft)
    if (issue) { setError(issue); return }
    const saved = mutateSettings(current => ({ ...current, website: draft }))
    setError(null)
    recordActivity("website", "حفظ محتوى الموقع", stepLabels[tab].title)
    toast("success", saved ? "تم حفظ إعدادات الموقع." : "تم الحفظ لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.")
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
      <nav className="rp-tabs" aria-label="أقسام الموقع الإلكتروني">
        {WEBSITE_TABS.map(item => <Link key={item.id} href={"/admin/website?tab=" + item.id} aria-current={tab === item.id ? "page" : undefined}>{item.label}</Link>)}
      </nav>
      <PanelForm className="rp-page" onSubmit={submit}>
        {error && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setError(null)}>إخفاء</PanelButton>}>{error}</PanelNote>}

        {tab === "pages" && (
          <>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>اكتمال محتوى الموقع</h2><p>ما يكتمل هنا يظهر للزائر. الباقي اختياري ويمكن إضافته في أي وقت.</p></div><PanelBadge tone={completed === checks.length ? "success" : "gold"}>{completed + " من " + checks.length}</PanelBadge></div>
              <dl className="rp-dl">
                {checks.map(check => (
                  <div key={check.label}>
                    <dt>{check.label}</dt>
                    <dd>{check.done ? <PanelBadge tone="success">مكتمل</PanelBadge> : <Link href={check.href} className="rp-btn rp-btn-ghost rp-btn-sm">إضافة</Link>}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>{stepLabels.pages.title}</h2><p>{stepLabels.pages.text}</p></div></div>
              <div className="rp-checks rp-checks--grid">
                {WEBSITE_PAGE_IDS.map(id => (
                  <label key={id} className="rp-check">
                    <input type="checkbox" checked={draft.pages.find(page => page.id === id)?.visible ?? true} disabled={!editable || LOCKED_PAGES.includes(id)} onChange={() => togglePage(id)} />
                    {websitePageLabels[id]}
                  </label>
                ))}
              </div>
              <PanelNote tone="info">الصفحة المخفية تختفي من قائمة الموقع ورابطها، ولا يحذف ذلك محتواها.</PanelNote>
            </section>
            <section className="rp-card rp-card-pad rp-section">
              <div className="rp-card-head"><div><h2>معاينة الموقع</h2><p>يفتح الموقع في هذا التبويب، فتبقى البيانات المؤقتة التي أدخلتها متاحة.</p></div><Link href="/" className="rp-btn rp-btn-primary"><ExternalLink size={16} />فتح الموقع</Link></div>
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

        {editable && <div className="rp-page-actions"><PanelButton type="submit">حفظ إعدادات الموقع</PanelButton></div>}
      </PanelForm>
    </>
  )
}
