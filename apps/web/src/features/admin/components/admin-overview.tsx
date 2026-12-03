import Link from "next/link"
import { ArrowUpLeft, ChevronLeft, ClipboardList, Globe } from "lucide-react"
import { PageLayout } from "@/components/patterns/page-layouts"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { EmptyState } from "@/components/shared/empty-state"
import { adminSections, adminHref } from "../sections"

export function AdminOverview() {
  const highlights = adminSections.filter(s => ["products", "services", "requests", "customers"].includes(s.slug))
  const commercial = adminSections.filter(s => ["products", "services", "requests", "customers", "sales"].includes(s.slug))
  return <PageLayout title="نظرة عامة على الأعمال" description="مساحة إدارة الريادة كنترول." context={<>مساحة العمل <ChevronLeft size={12} aria-hidden="true"/> الرئيسية</>} actions={<Link href="/admin/requests" className="arc-quick-trigger" style={{ textDecoration: "none" }}>مساحة الطلبات <ArrowUpLeft size={14}/></Link>}>
    <div className="admin-shortcuts">
      {highlights.map(section => {
        const Icon = section.icon
        return <Link key={section.slug} href={adminHref(section)} className="shared-card surface admin-shortcut">
          <span className="admin-shortcut-icon"><Icon size={16}/></span>
          <span className="admin-shortcut-copy"><strong>{section.label}</strong><small>{section.description}</small></span>
          <ChevronLeft size={14} className="admin-shortcut-arrow"/>
        </Link>
      })}
    </div>
    <div className="arc-business-grid">
      <SurfaceCard className="workspace-panel arc-stack"><CardHeader title="مسار العمل التجاري" description="انتقل إلى القسم المناسب للمتابعة."/>
        <div className="arc-business-links">{commercial.map(section => { const Icon = section.icon; return <Link key={section.slug} href={adminHref(section)}><span className="admin-shortcut-icon"><Icon size={17}/></span><span><strong>{section.label}</strong><small>{section.description}</small></span><ChevronLeft size={15}/></Link> })}</div>
      </SurfaceCard>
      <div className="arc-stack">
        <SurfaceCard className="workspace-panel arc-stack"><CardHeader title="متابعة الطلبات" actions={<Link href="/admin/requests" className="admin-text-link">فتح القسم</Link>}/><EmptyState icon={<ClipboardList size={26}/>} title="لا توجد طلبات مسجلة" description="ستظهر الطلبات هنا عند تفعيل وحدة الطلبات."/><Link href="/admin/requests" className="button-primary" style={{ width: "100%", textDecoration: "none" }}>الانتقال إلى الطلبات</Link></SurfaceCard>
        <SurfaceCard className="workspace-panel arc-stack"><CardHeader title="الحضور الرقمي" description="إدارة واجهة الشركة التجارية."/><Link href="/admin/website" className="arc-business-website"><Globe size={18}/> الموقع الإلكتروني <ChevronLeft size={15}/></Link></SurfaceCard>
      </div>
    </div>
  </PageLayout>
}
