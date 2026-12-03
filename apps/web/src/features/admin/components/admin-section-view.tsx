import Link from "next/link"
import { ArrowUpLeft, Sparkles } from "lucide-react"
import { PanelBadge, PanelNote } from "@/features/panel/ui"
import { CatalogWorkspace } from "@/features/catalog/components/catalog-workspace"
import type { AdminSection } from "../sections"
import { AdminSettings } from "./admin-settings"

// Planned scope only, taken from DOC-003 (R1). Nothing here is an implemented capability.
const planned: Record<string, { lead: string; capabilities: string[]; note?: string }> = {
  requests: {
    lead: "استلام طلبات المنتجات والخدمات من الموقع العام ومتابعة كل طلب برقم مرجعي.",
    capabilities: ["طلب ضيف أو عميل برقم مرجعي لا يكشف البيانات", "متابعة حالة الطلب من اللوحة", "زر واتساب برسالة جاهزة للتواصل اليدوي", "ملخص طلبات في لوحة الإدارة"],
  },
  customers: {
    lead: "سجلات العملاء ببيانات اتصال أساسية: أفراد، شركات ومنشآت، وجهات حكومية.",
    capabilities: ["بيانات عميل أساسية مرتبطة بالطلبات", "سجل موحد للعميل دون تكرار", "لا تُنشأ سجلات عملاء قبل ربط وحدة الطلبات"],
  },
  sales: {
    lead: "إدارة عروض الأسعار ومتابعة المبيعات ضمن نطاق الإصدار الأول.",
    capabilities: ["باقات ثابتة معلنة للخدمات", "عرض سعر بعد المعاينة", "اعتماد السعر والنشر من المالك أو مدير مفوض"],
    note: "البيع المباشر لا يُفعَّل قبل اعتماد سياسات التسليم والمرتجعات والضرائب.",
  },
  website: {
    lead: "إدارة صفحات الموقع العام ومحتواه ووسائطه وقوائمه.",
    capabilities: ["موقع متجاوب بالعربية والإنجليزية", "صفحات ومحتوى وقوائم دون نشر كود", "إعدادات الهوية والتواصل والتغطية", "الكتالوج المنشور يغذي صفحات المنتجات والخدمات"],
  },
  customization: {
    lead: "أنواع السجلات والحقول والنماذج القابلة للتكوين.",
    capabilities: ["تعريف أنواع منتجات وخدمات جديدة دون كود", "خصائص مخصصة لكل نوع مع تحقق في الخادم", "معاينة ونشر آمن للتغييرات العادية"],
  },
}

function PlannedSection({ section }: { section: AdminSection }) {
  const Icon = section.icon
  const content = planned[section.slug]
  return (
    <>
      <div className="rp-page-head">
        <div><h1>{section.label}</h1><p>{section.description}</p></div>
        <div className="rp-page-actions"><PanelBadge tone="warn">قيد التطوير</PanelBadge></div>
      </div>
      <div className="rp-soon">
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head">
            <div><h2>ما سيوفره هذا القسم</h2><p>{content.lead}</p></div>
            <span className="rp-kpi-icon" aria-hidden="true"><Icon size={20} /></span>
          </div>
          <ul className="rp-soon-list">
            {content.capabilities.map(capability => <li key={capability}><Sparkles size={16} aria-hidden="true" /><span>{capability}</span></li>)}
          </ul>
          {content.note && <PanelNote tone="gold">{content.note}</PanelNote>}
        </section>
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>حالة التنفيذ</h2><p>لم تُربط أي عملية بهذا القسم بعد.</p></div></div>
          <PanelNote tone="info">هذا القسم مخطط له ضمن الإصدار الأول. لا تُعرض هنا أي بيانات ولا تُنفَّذ أي عملية حتى تكتمل وحدته وعقده.</PanelNote>
          <div className="rp-quick">
            <Link href="/admin/products"><span><ArrowUpLeft size={18} /></span>كتالوج المنتجات</Link>
            <Link href="/admin/services"><span><ArrowUpLeft size={18} /></span>كتالوج الخدمات</Link>
          </div>
        </section>
      </div>
    </>
  )
}

export function AdminSectionView({ section }: { section: AdminSection }) {
  const pilot = process.env.NODE_ENV === "development" && process.env.IDENTITY_PILOT === "true"
  if (section.slug === "products" || section.slug === "services") {
    return (
      <>
        <div className="rp-page-head"><div><h1>{section.label}</h1><p>{section.description}</p></div></div>
        <CatalogWorkspace key={section.slug} initialKind={section.slug === "products" ? "product" : "service"} pilot={pilot} />
      </>
    )
  }
  if (section.slug === "settings") return <AdminSettings pilot={pilot} />
  return <PlannedSection section={section} />
}
