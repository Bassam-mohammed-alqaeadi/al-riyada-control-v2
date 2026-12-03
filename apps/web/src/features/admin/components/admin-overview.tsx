"use client"

import Link from "next/link"
import type { CSSProperties } from "react"
import { BriefcaseBusiness, CheckCircle2, Clock3, FilePenLine, Globe, Images, Package, Plus, Settings, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelNote } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { useIdentitySession } from "@/features/identity/use-session"
import { useCatalogOverview, type CatalogOverview } from "@/features/catalog/use-overview"
import { clearPreview, loadPreviewDemo, previewIsEmpty } from "@/features/catalog/preview-store"
import { kindLabels, statusLabels, type CatalogItem, type CatalogStatus } from "@/features/catalog/model"
import { adminSections } from "../sections"

const RADIUS = 66
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const statusTone = (status: CatalogStatus) => status === "published" ? "success" : status === "ready" ? "info" : status === "archived" ? "neutral" : "warn"
const priceLabel = (item: CatalogItem) => item.price_mode === "quote" ? "طلب عرض سعر" : (item.amount ?? "—") + " " + item.currency_code
const toneStyle = (ink: string, soft: string) => ({ "--rp-kpi-ink": `var(${ink})`, "--rp-kpi-soft": `var(${soft})`, "--rp-kpi-glow": `var(${soft})` }) as CSSProperties

function Dashboard({ data }: { data: CatalogOverview }) {
  const all = [...data.product.items, ...data.service.items]
  const total = data.product.total + data.service.total
  const loaded = all.length
  const count = (status: CatalogStatus) => all.filter(item => item.status === status).length
  const published = count("published"), ready = count("ready"), draft = count("draft"), archived = count("archived")
  const share = loaded ? Math.round((published / loaded) * 100) : 0
  const media = data.product.media + data.service.media
  const types = data.product.types + data.service.types
  const recent = [...data.product.items.slice(0, 4), ...data.service.items.slice(0, 4)]
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .slice(0, 6)
  const segments: [CatalogStatus, number, string][] = [["published", published, "var(--rp-success)"], ["ready", ready, "var(--rp-info)"], ["draft", draft, "var(--rp-gold-strong)"], ["archived", archived, "var(--rp-ink-3)"]]
  const visible = segments.filter(segment => segment[1] > 0)
  let offset = 0
  return (
    <>
      {!data.complete && <PanelNote tone="info">الإحصاءات التفصيلية محسوبة من أحدث {loaded} سجل من أصل {total}. افتح الكتالوج لعرض الباقي.</PanelNote>}
      <div className="rp-kpis" data-stagger="1">
        <article className="rp-card rp-kpi" style={toneStyle("--rp-success", "--rp-success-soft")}>
          <div className="rp-kpi-top"><span>نسبة النشر</span><span className="rp-kpi-icon"><CheckCircle2 size={20} /></span></div>
          <strong className="rp-num">{share}%</strong>
          <div className="rp-kpi-bar" aria-hidden="true"><i style={{ width: share + "%" }} /></div>
          <div className="rp-kpi-foot">{published} من {loaded} سجل</div>
        </article>
        <article className="rp-card rp-kpi" style={toneStyle("--rp-info", "--rp-info-soft")}>
          <div className="rp-kpi-top"><span>جاهز للمراجعة</span><span className="rp-kpi-icon"><Clock3 size={20} /></span></div>
          <strong className="rp-num">{ready}</strong>
          <div className="rp-kpi-foot">بانتظار اعتماد النشر</div>
        </article>
        <article className="rp-card rp-kpi" style={toneStyle("--rp-warn", "--rp-warn-soft")}>
          <div className="rp-kpi-top"><span>مسودات</span><span className="rp-kpi-icon"><FilePenLine size={20} /></span></div>
          <strong className="rp-num">{draft}</strong>
          <div className="rp-kpi-foot">قيد الإعداد</div>
        </article>
        <article className="rp-card rp-kpi">
          <div className="rp-kpi-top"><span>الوسائط</span><span className="rp-kpi-icon"><Images size={20} /></span></div>
          <strong className="rp-num">{media}</strong>
          <div className="rp-kpi-foot">صور وفيديو وملفات</div>
        </article>
      </div>
      <div className="rp-dash-grid" data-stagger="2">
        <div className="rp-page">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head">
              <div><h2>أحدث السجلات</h2><p>آخر ما أضيف إلى كتالوج المنتجات والخدمات.</p></div>
              <Link href="/admin/products" className="rp-btn rp-btn-ghost rp-btn-sm">فتح الكتالوج</Link>
            </div>
            {recent.length === 0
              ? <PanelEmpty icon={<Package size={30} />} title="لا توجد سجلات بعد" description="ابدأ بتعريف نوع، ثم أضف أول منتج أو خدمة." action={<Link href="/admin/products" className="rp-btn rp-btn-primary"><Plus size={16} />البدء</Link>} />
              : (
                <ul className="rp-recent">
                  {recent.map(item => {
                    const kind = data.product.items.includes(item) ? "product" : "service"
                    const cover = kind === "product" ? data.product.cover(item) : data.service.cover(item)
                    return (
                      <li key={item.id}>
                        <Link href={"/admin/" + (kind === "product" ? "products" : "services")}>
                          <span className="rp-thumb">
                            {cover
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={cover} alt="" loading="lazy" />
                              : <Package size={20} aria-hidden="true" />}
                          </span>
                          <span className="rp-recent-main"><strong>{item.name}</strong><small>{kindLabels[kind]} · {item.category ?? "بدون تصنيف"} · {item.code}</small></span>
                          <span className="rp-recent-side">
                            <span className="rp-price rp-num">{priceLabel(item)}</span>
                            <PanelBadge tone={statusTone(item.status)}>{statusLabels[item.status]}</PanelBadge>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>أقسام اللوحة</h2><p>ما هو متاح الآن وما هو قيد التطوير.</p></div></div>
            <ul className="rp-roadmap">
              {adminSections.map(section => {
                const Icon = section.icon
                return (
                  <li key={section.slug}>
                    <span className="rp-kpi-icon" aria-hidden="true"><Icon size={18} /></span>
                    <div><strong>{section.label}</strong><small>{section.description}</small></div>
                    <PanelBadge tone={section.state === "ready" ? "success" : "neutral"}>{section.state === "ready" ? "متاح" : "قيد التطوير"}</PanelBadge>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
        <div className="rp-page">
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>توزيع الحالات</h2><p>{loaded ? "حالات السجلات المحمّلة" : "لا توجد سجلات"}</p></div></div>
            <div className="rp-ring-wrap">
              <div className="rp-ring">
                <svg viewBox="0 0 168 168" role="img" aria-label={"توزيع الحالات: " + visible.map(segment => statusLabels[segment[0]] + " " + segment[1]).join("، ")}>
                  <circle className="rp-ring-track" cx="84" cy="84" r={RADIUS} />
                  {visible.map(([status, value, color]) => {
                    const length = Math.max(0, (value / loaded) * CIRCUMFERENCE - (visible.length > 1 ? 3 : 0))
                    const element = <circle key={status} cx="84" cy="84" r={RADIUS} stroke={color} strokeDasharray={`${length} ${CIRCUMFERENCE - length}`} strokeDashoffset={-offset} />
                    offset += length + (visible.length > 1 ? 3 : 0)
                    return element
                  })}
                </svg>
                <div className="rp-ring-center"><strong className="rp-num">{loaded}</strong><small>سجل</small></div>
              </div>
              <ul className="rp-legend">
                {segments.map(([status, value, color]) => <li key={status}><i style={{ background: color }} aria-hidden="true" />{statusLabels[status]}<b className="rp-num">{value}</b></li>)}
              </ul>
            </div>
            <p className="rp-muted">الأنواع المعرّفة: {types} · إجمالي السجلات: {total}</p>
          </section>
          <section className="rp-card rp-card-pad rp-section">
            <div className="rp-card-head"><div><h2>إجراءات سريعة</h2><p>انتقل مباشرة إلى المهمة.</p></div></div>
            <div className="rp-quick rp-quick--stack">
              <Link href="/admin/products"><span><Plus size={18} /></span>إضافة منتج</Link>
              <Link href="/admin/services"><span><BriefcaseBusiness size={18} /></span>إضافة خدمة</Link>
              <Link href="/admin/settings"><span><Settings size={18} /></span>إعدادات المنصة</Link>
              <Link href="/admin/website"><span><Globe size={18} /></span>الموقع الإلكتروني</Link>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export function AdminOverview() {
  const { pilot } = usePanel()
  const session = useIdentitySession(pilot)
  const allowed = session.state === "ready" && !!session.profile && !session.profile.must_change_password && session.profile.permissions.includes("catalog.read")
  const overview = useCatalogOverview(pilot, allowed)
  const data = overview.state === "ready" ? overview.data : undefined
  const productPublished = data?.product.items.filter(item => item.status === "published").length ?? 0
  const servicePublished = data?.service.items.filter(item => item.status === "published").length ?? 0
  return (
    <>
      <section className="rp-hero">
        <div className="rp-hero-copy">
          <span className="rp-eyebrow">لوحة التحكم · الإصدار الأول</span>
          <h1>أدِر <span>منتجاتك وخدماتك</span></h1>
          <p>من مكان واحد: عرّف الأنواع وخصائصها، أضف السجلات ووسائطها، ثم انشرها لتظهر في الموقع العام عند إطلاقه.</p>
          <div className="rp-hero-actions">
            <Link href="/admin/products" className="rp-btn rp-btn-primary"><Plus size={17} />إضافة منتج</Link>
            <Link href="/admin/services" className="rp-btn rp-btn-ghost"><BriefcaseBusiness size={17} />إضافة خدمة</Link>
          </div>
        </div>
        <div className="rp-hero-meta">
          <div className="rp-hero-stat"><small>المنتجات</small><strong className="rp-num">{data ? data.product.total : "—"}</strong><span>{data ? productPublished + " منشور" : "—"}</span></div>
          <div className="rp-hero-stat"><small>الخدمات والباقات</small><strong className="rp-num">{data ? data.service.total : "—"}</strong><span>{data ? servicePublished + " منشور" : "—"}</span></div>
          <div className="rp-hero-stat"><small>الأنواع المعرّفة</small><strong className="rp-num">{data ? data.product.types + data.service.types : "—"}</strong><span>منتجات وخدمات</span></div>
          <div className="rp-hero-stat"><small>الوسائط</small><strong className="rp-num">{data ? data.product.media + data.service.media : "—"}</strong><span>صور وفيديو وملفات</span></div>
        </div>
      </section>
      {!pilot && (
        <PanelNote
          tone="gold"
          title="وضع معاينة التصميم"
          action={previewIsEmpty()
            ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
            : <PanelButton size="sm" variant="ghost" onClick={clearPreview}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
        >
          البيانات المعروضة مؤقتة داخل هذا التبويب ولا تُرسل إلى الخادم. السجلات التجريبية أمثلة للمعاينة فقط، وتستبدلها بمنتجاتك وخدماتك.
        </PanelNote>
      )}
      {pilot && session.state === "guest" && <PanelNote tone="gold" title="سجّل الدخول" action={<Link href="/identity" className="rp-btn rp-btn-soft rp-btn-sm">تسجيل الدخول</Link>}>تظهر أرقام الكتالوج بعد الدخول إلى التجربة المحلية.</PanelNote>}
      {pilot && session.state === "error" && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={session.retry}>إعادة المحاولة</PanelButton>}>{session.message ?? "تعذر التحقق من الجلسة."}</PanelNote>}
      {pilot && session.state === "ready" && !allowed && <PanelNote tone="info">يلزم حساب مخول بإدارة الكتالوج لعرض الأرقام. غيّر كلمة المرور المؤقتة أولاً إن وجدت.</PanelNote>}
      {overview.state === "error" && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={overview.reload}>إعادة المحاولة</PanelButton>}>{overview.error}</PanelNote>}
      {overview.state === "loading" && (
        <div className="rp-page" aria-busy="true" aria-label="جاري التحميل">
          <div className="rp-kpis">{[0, 1, 2, 3].map(index => <span key={index} className="rp-skeleton rp-skeleton-card" />)}</div>
          <span className="rp-skeleton rp-skeleton-card" />
        </div>
      )}
      {data && <Dashboard data={data} />}
    </>
  )
}
