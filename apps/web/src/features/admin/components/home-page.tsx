"use client"

// Home: what the owner needs first — the figures of the business, what needs attention, how the business is doing,
// and the next step. Every card can be reordered or hidden; the arrangement is kept with the display preferences.
import { useState, type CSSProperties } from "react"
import Link from "next/link"
import { ArrowUpLeft, Building2, CheckCircle2, Circle, ClipboardList, FileText, FolderTree, MapPin, Package, Plus, Settings2, SlidersHorizontal, Trash2, Users } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelNote } from "@/features/panel/ui"
import { PanelCount } from "@/features/panel/motion"
import { WidgetBoard, type WidgetItem } from "@/features/panel/widgets"
import { usePanel } from "@/features/panel/panel-provider"
import { useIdentitySession } from "@/features/identity/use-session"
import { useCatalogOverview } from "@/features/catalog/use-overview"
import { clearPreviewDemo, loadPreviewDemo } from "@/features/catalog/demo"
import { previewIsEmpty } from "@/features/catalog/preview-store"
import { formatAmount, kindLabels, priceModeLabels, type CatalogItem } from "@/features/catalog/model"
import { useBusiness } from "@/features/business/use-business"
import { businessIsEmpty } from "@/features/business/model"
import { useSettings } from "@/features/settings/store"
import { CATALOG_KINDS, statusSetting, visibleShortcuts, type ShortcutId } from "@/features/settings/model"
import { accessFor, useTeam } from "@/features/team/store"
import { AnalyticsSummary } from "@/features/analytics/components/analytics-summary"
import { adminSections } from "../sections"

const shortcutInfo: Record<ShortcutId, { label: string; href: string; icon: typeof Plus; needsEdit?: boolean }> = {
  "add-product": { label: "إضافة منتج", href: "/admin/catalog?tab=products&new=1", icon: Plus, needsEdit: true },
  "add-service": { label: "إضافة خدمة", href: "/admin/catalog?tab=services&new=1", icon: Plus, needsEdit: true },
  "add-bundle": { label: "إضافة باقة", href: "/admin/catalog?tab=bundles&new=1", icon: Plus, needsEdit: true },
  categories: { label: "تصنيفات الكتالوج", href: "/admin/settings?tab=categories", icon: FolderTree },
  company: { label: "بيانات الشركة", href: "/admin/settings?tab=company", icon: Building2 },
  coverage: { label: "مناطق التغطية", href: "/admin/settings?tab=coverage", icon: MapPin },
}
const priceLabel = (item: CatalogItem) => item.price_mode === "quote" ? priceModeLabels.quote : formatAmount(item.amount) + " " + item.currency_code
const tone = (soft: string, ink: string) => ({ "--rp-kpi-soft": `var(--rp-${soft})`, "--rp-kpi-ink": `var(--rp-${ink})` }) as CSSProperties

function Figure({ label, value, foot, icon: Icon, style, delay }: { label: string; value: number | null; foot: string; icon: typeof Plus; style: CSSProperties; delay: number }) {
  return (
    <div className="rp-card rp-kpi" style={style}>
      <div className="rp-kpi-top"><span>{label}</span><span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span></div>
      <strong>{value === null ? <span className="rp-num">—</span> : <PanelCount value={value} delay={delay} />}</strong>
      <div className="rp-kpi-foot" data-tone="neutral">{foot}</div>
    </div>
  )
}

export function HomePage() {
  const { pilot } = usePanel()
  const session = useIdentitySession(pilot)
  const allowed = session.state === "ready" && !!session.profile && !session.profile.must_change_password && session.profile.permissions.includes("catalog.read")
  const overview = useCatalogOverview(pilot, allowed)
  const business = useBusiness()
  const settings = useSettings()
  const team = useTeam()
  const [editing, setEditing] = useState(false)
  const can = (section: Parameters<typeof accessFor>[1]) => accessFor(team, section) !== "none"
  const canEdit = (section: Parameters<typeof accessFor>[1]) => accessFor(team, section) === "edit"
  const company = settings.company
  const data = overview.state === "ready" ? overview.data : undefined
  const entries = data ? CATALOG_KINDS.flatMap(kind => data[kind].items.map(item => ({ item, kind, cover: data[kind].cover(item) }))) : []
  const published = entries.filter(entry => entry.item.status === "published")
  const categoryName = (id: string) => CATALOG_KINDS.flatMap(kind => settings.categories[kind]).find(category => category.id === id)?.name ?? "بدون تصنيف"
  const categoryCount = CATALOG_KINDS.reduce((sum, kind) => sum + settings.categories[kind].length, 0)
  const newRequests = business.requests.filter(request => request.status === "new").length
  const draftQuotes = business.quotes.filter(quote => quote.status === "draft").length
  const shortcuts = visibleShortcuts(settings)
    .map(id => ({ id, ...shortcutInfo[id] }))
    .filter(shortcut => shortcut.id === "categories" ? can("settings") : shortcut.id === "company" || shortcut.id === "coverage" ? can("settings") : canEdit("catalog"))
  const steps = [
    { id: "company", done: Boolean(company.phone || company.whatsapp || company.email), label: "أكمل بيانات الاتصال بالشركة", hint: "الهاتف أو واتساب أو البريد الإلكتروني", href: "/admin/settings?tab=company", section: "settings" as const },
    { id: "categories", done: categoryCount > 0, label: "أضف تصنيفاً واحداً على الأقل", hint: "التصنيف يحدد الخصائص التي تظهر عند إضافة عنصر", href: "/admin/settings?tab=categories", section: "settings" as const },
    { id: "item", done: entries.length > 0, label: "أضف أول منتج أو خدمة", hint: "التصنيف، ثم الاسم والسعر والصور", href: "/admin/catalog", section: "catalog" as const },
    { id: "team", done: team.members.length > 0, label: "أضف عضو فريق وحدد صلاحياته", hint: "اختياري", href: "/admin/team", section: "team" as const },
    { id: "website", done: Boolean(settings.website.heroTitle || settings.website.about || settings.website.seoTitle), label: "جهّز محتوى الموقع الإلكتروني", hint: "اختياري", href: "/admin/website", section: "website" as const },
  ].filter(step => can(step.section))
  const doneSteps = steps.filter(step => step.done).length
  const attention = [
    can("sales") && newRequests > 0 && { id: "requests", icon: ClipboardList, label: "طلبات جديدة بانتظار المراجعة", count: newRequests, href: "/admin/sales?tab=requests", action: "مراجعة الطلبات" },
    can("sales") && draftQuotes > 0 && { id: "quotes", icon: FileText, label: "عروض أسعار لم تُرسل للعملاء", count: draftQuotes, href: "/admin/sales?tab=quotes", action: "فتح العروض" },
    can("catalog") && entries.length > published.length && { id: "catalog", icon: Package, label: "عناصر غير منشورة", count: entries.length - published.length, href: "/admin/catalog", action: "فتح الكتالوج" },
    can("settings") && settings.coverage.length === 0 && { id: "coverage", icon: MapPin, label: "لم تحدد مناطق التغطية بعد", count: 0, href: "/admin/settings?tab=coverage", action: "تحديد المناطق" },
  ].filter((entry): entry is { id: string; icon: typeof Plus; label: string; count: number; href: string; action: string } => Boolean(entry))
  const metrics: Record<string, string> = {
    sales: business.requests.length + " طلب · " + business.quotes.length + " عرض سعر",
    customers: business.customers.length + " عميل",
    catalog: entries.length + " عنصر · " + published.length + " منشور",
    website: settings.website.heroTitle || settings.website.about ? "محتوى مخصص" : "محتوى افتراضي",
    team: team.members.length + " عضو",
    analytics: "مخططات المبيعات والعملاء",
    settings: categoryCount + " تصنيف",
  }
  const sections = settings.sections.filter(section => section.visible && can(section.id)).map(section => adminSections.find(entry => entry.id === section.id)).filter((entry): entry is (typeof adminSections)[number] => Boolean(entry))
  const seesFigures = can("sales") || can("customers") || can("catalog")

  const widgets: WidgetItem[] = []
  if (seesFigures) {
    widgets.push({
      id: "figures",
      title: "أرقام الأعمال",
      span: 2,
      content: (
        <div className="rp-kpis">
          {can("sales") && <Figure label="طلبات جديدة" value={newRequests} foot="بانتظار المراجعة" icon={ClipboardList} style={tone("gold-soft", "gold")} delay={0} />}
          {can("sales") && <Figure label="عروض أسعار" value={business.quotes.length} foot={draftQuotes + " لم تُرسل"} icon={FileText} style={tone("info-soft", "info")} delay={60} />}
          {can("customers") && <Figure label="العملاء" value={business.customers.length} foot="سجل موحد" icon={Users} style={tone("success-soft", "success")} delay={120} />}
          {can("catalog") && <Figure label="عناصر منشورة" value={published.length} foot={"من أصل " + entries.length} icon={Package} style={tone("warn-soft", "warn")} delay={180} />}
        </div>
      ),
    })
  }
  widgets.push({
    id: "attention",
    title: "يحتاج انتباهك",
    span: 2,
    content: (
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head"><div><h2>يحتاج انتباهك</h2><p>ما ينتظر إجراءً منك الآن.</p></div></div>
        {attention.length === 0
          ? <PanelNote tone="success" title="لا يوجد ما يحتاج انتباهك الآن">كل الطلبات والعروض محدّثة، وجميع العناصر منشورة.</PanelNote>
          : (
            <ul className="rp-attention">
              {attention.map(entry => {
                const Icon = entry.icon
                return (
                  <li key={entry.id}>
                    <span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span>
                    <div><strong>{entry.label}</strong>{entry.count > 0 && <small>{entry.count} بانتظارك</small>}</div>
                    <Link href={entry.href} className="rp-btn rp-btn-ghost rp-btn-sm">{entry.action}<ArrowUpLeft size={15} /></Link>
                  </li>
                )
              })}
            </ul>
          )}
      </section>
    ),
  })
  if (accessFor(team, "analytics") !== "none" && can("sales")) widgets.push({ id: "summary", title: "كيف تسير الأعمال", span: 2, content: <AnalyticsSummary /> })
  if (can("catalog")) {
    widgets.push({
      id: "published",
      title: "آخر ما نُشر",
      content: (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head">
            <div><h2>آخر ما نُشر</h2><p>العناصر التي تظهر للزوار عند إطلاق الموقع.</p></div>
            <Link href="/admin/catalog" className="rp-btn rp-btn-ghost rp-btn-sm">فتح الكتالوج</Link>
          </div>
          {published.length === 0
            ? <PanelEmpty icon={<Package size={30} />} title="لا توجد عناصر منشورة" description="أضف عنصراً وانشره ليظهر هنا." action={canEdit("catalog") ? <Link href="/admin/catalog?tab=products&new=1" className="rp-btn rp-btn-primary"><Plus size={16} />إضافة منتج</Link> : undefined} />
            : (
              <ul className="rp-recent">
                {published.slice(0, 6).map(({ item, kind, cover }) => (
                  <li key={item.id}>
                    <Link href={"/admin/catalog?tab=" + (kind === "product" ? "products" : kind === "service" ? "services" : "bundles")}>
                      <span className="rp-thumb">
                        {cover
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={cover} alt="" loading="lazy" />
                          : <Package size={20} aria-hidden="true" />}
                      </span>
                      <span className="rp-recent-main"><strong>{item.name}</strong><small>{kindLabels[kind]} · {categoryName(item.type_id)}</small></span>
                      <span className="rp-recent-side">
                        <span className="rp-price rp-num">{priceLabel(item)}</span>
                        <PanelBadge tone={statusSetting(settings, item.status).tone}>{statusSetting(settings, item.status).label}</PanelBadge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </section>
      ),
    })
  }
  if (steps.length > 0) {
    widgets.push({
      id: "steps",
      title: "خطوات تهيئة اللوحة",
      content: (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head">
            <div><h2>خطوات تهيئة اللوحة</h2><p>أنجزت {doneSteps} من {steps.length}.</p></div>
            <PanelBadge tone={doneSteps === steps.length ? "success" : "gold"}>{doneSteps === steps.length ? "مكتملة" : steps.length - doneSteps + " متبقية"}</PanelBadge>
          </div>
          <div className="rp-kpi-bar" aria-hidden="true"><i style={{ width: (steps.length ? Math.round((doneSteps / steps.length) * 100) : 0) + "%" }} /></div>
          <ul className="rp-steps">
            {steps.map(step => (
              <li key={step.id} data-done={step.done}>
                {step.done ? <CheckCircle2 size={19} aria-hidden="true" /> : <Circle size={19} aria-hidden="true" />}
                <div><strong>{step.label}</strong><small>{step.hint}</small></div>
                {!step.done && <Link href={step.href} className="rp-btn rp-btn-ghost rp-btn-sm">ابدأ</Link>}
              </li>
            ))}
          </ul>
        </section>
      ),
    })
  }
  widgets.push({
    id: "sections",
    title: "أقسام اللوحة",
    content: (
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head"><div><h2>أقسام اللوحة</h2><p>نظرة سريعة على كل قسم.</p></div></div>
        {sections.length === 0
          ? <PanelNote tone="info">لا تملك صلاحية الوصول إلى أي قسم. تواصل مع مالك اللوحة.</PanelNote>
          : (
            <ul className="rp-roadmap">
              {sections.map(section => {
                const Icon = section.icon
                return (
                  <li key={section.id}>
                    <span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span>
                    <div><strong>{section.label}</strong><small>{metrics[section.id]}</small></div>
                    <Link href={section.href} className="rp-btn rp-btn-ghost rp-btn-sm" aria-label={"فتح " + section.label}><ArrowUpLeft size={15} /></Link>
                  </li>
                )
              })}
            </ul>
          )}
      </section>
    ),
  })
  if (shortcuts.length > 0) {
    widgets.push({
      id: "shortcuts",
      title: "اختصارات",
      content: (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>اختصارات</h2><p>انتقل مباشرة إلى المهمة. تُدار من الإعدادات.</p></div><Link href="/admin/settings?tab=sections" className="rp-btn rp-btn-ghost rp-btn-sm"><Settings2 size={15} />تخصيص</Link></div>
          <div className="rp-quick">
            {shortcuts.map(shortcut => {
              const Icon = shortcut.icon
              return <Link key={shortcut.id} href={shortcut.href}><span><Icon size={18} /></span>{shortcut.label}</Link>
            })}
          </div>
        </section>
      ),
    })
  }

  return (
    <>
      <div className="rp-page-head">
        <div>
          <span className="rp-eyebrow">{company.tagline}</span>
          <h1>{company.name}</h1>
          <p>تابع طلبات العملاء وعروض الأسعار، وأدِر منتجاتك وخدماتك وفريقك وموقعك الإلكتروني من مكان واحد.</p>
        </div>
        <div className="rp-page-actions">
          <PanelButton variant="ghost" aria-pressed={editing} onClick={() => setEditing(current => !current)}><SlidersHorizontal size={16} />{editing ? "إنهاء التخصيص" : "تخصيص البطاقات"}</PanelButton>
        </div>
      </div>
      {!pilot && (
        <PanelNote
          tone="gold"
          title="وضع معاينة التصميم"
          action={previewIsEmpty() && businessIsEmpty(business)
            ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
            : <PanelButton size="sm" variant="ghost" onClick={clearPreviewDemo}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
        >
          البيانات المعروضة محفوظة في هذا المتصفح فقط ولا تُرسل إلى أي خادم، وتبقى بعد إعادة تحميل الصفحة. احتفظ بنسخة احتياطية من «الإعدادات ← البيانات» قبل مسح بيانات المتصفح أو الانتقال إلى جهاز آخر.
        </PanelNote>
      )}
      {pilot && session.state === "guest" && <PanelNote tone="gold" title="سجّل الدخول" action={<Link href="/identity" className="rp-btn rp-btn-soft rp-btn-sm">تسجيل الدخول</Link>}>تظهر أرقام الكتالوج بعد الدخول إلى التجربة المحلية.</PanelNote>}
      {pilot && session.state === "error" && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={session.retry}>إعادة المحاولة</PanelButton>}>{session.message ?? "تعذر التحقق من الجلسة."}</PanelNote>}
      {pilot && session.state === "ready" && !allowed && <PanelNote tone="info">يلزم حساب مخول بإدارة الكتالوج لعرض الأرقام. غيّر كلمة المرور المؤقتة أولاً إن وجدت.</PanelNote>}
      {overview.state === "error" && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={overview.reload}>إعادة المحاولة</PanelButton>}>{overview.error}</PanelNote>}
      {overview.state === "loading" && (
        <div className="rp-kpis" aria-busy="true" aria-label="جاري التحميل">
          {[0, 1, 2, 3].map(index => <span key={index} className="rp-skeleton rp-skeleton-card" />)}
        </div>
      )}
      {data && !data.complete && <PanelNote tone="info">الإحصاءات التفصيلية محسوبة من أحدث {entries.length} عنصر. افتح الكتالوج لعرض الباقي.</PanelNote>}
      <WidgetBoard widgets={widgets} editing={editing} onDone={() => setEditing(false)} />
    </>
  )
}
