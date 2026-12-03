import Link from "next/link"
import { Building2, ChevronLeft, FileText, History, LayoutTemplate, LockKeyhole, Settings2, ShieldCheck, Users } from "lucide-react"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { PageLayout, ResourceListLayout, MasterDetailLayout, SettingsLayout, StudioLayout } from "@/components/patterns/page-layouts"
import type { AdminSection } from "../sections"
import { CatalogWorkspace } from "@/features/catalog/components/catalog-workspace"

function SettingsHub({ pilot }: { pilot: boolean }) {
  const groups = [
    { title: "الشركة والفروع", description: "بيانات الشركة ووسائل الاتصال وإدارة الفروع.", icon: Building2 },
    { title: "المستخدمون", description: "الحسابات والتفعيل وإسناد الأدوار.", icon: Users },
    { title: "الأدوار والصلاحيات", description: "تحديد القدرات المسموح بها ومراجعتها.", icon: ShieldCheck },
    { title: "سجل التدقيق", description: "مراجعة العمليات الإدارية المسجلة.", icon: History },
    { title: "أمان الحساب", description: "تغيير كلمة المرور؛ إدارة الأجهزة والاستعادة لم تكتمل بعد.", icon: LockKeyhole },
  ]
  return <SettingsLayout navigation={<div className="arc-stack"><CardHeader title="مجموعات الإعدادات"/><nav aria-label="مجموعات الإعدادات" className="arc-business-links"><a href="#personal-settings"><Settings2 size={18}/> الإعدادات الشخصية <ChevronLeft size={16}/></a><a href="#organization-settings"><Building2 size={18}/> المؤسسة والهوية <ChevronLeft size={16}/></a></nav></div>}>
    <SurfaceCard id="personal-settings" className="workspace-panel arc-stack"><CardHeader title="الإعدادات الشخصية" description="تخصيص تجربة مساحة العمل على هذا المتصفح." actions={<StatusBadge tone="blue" label="معاينة محلية"/>}/><div className="arc-business-links"><Link href="/preferences"><span className="admin-shortcut-icon"><Settings2 size={19}/></span><span><strong>المظهر والتفضيلات</strong><small>الألوان، كثافة العرض، الحركة، القائمة والبحث.</small></span><ChevronLeft size={16}/></Link></div><p className="arc-muted">تفضيلات مساحة المعاينة لا تتزامن مع الحساب بعد.</p></SurfaceCard>
    <SurfaceCard id="organization-settings" className="workspace-panel arc-stack"><CardHeader title="المؤسسة والهوية" description="الخدمات المتاحة ضمن تجربة الهوية المحلية المعزولة." actions={<StatusBadge tone={pilot?"blue":"neutral"} label={pilot?"تجربة محلية":"التجربة مغلقة"}/>}/><ul className="arc-stack">{groups.map(({title,description,icon:Icon})=><li key={title} className="flex items-start gap-3"><span className="admin-shortcut-icon"><Icon size={19} aria-hidden="true"/></span><div><strong>{title}</strong><p className="arc-muted">{description}</p></div></li>)}</ul>{pilot?<Link href="/identity" className="admin-text-link">فتح إدارة الهوية التجريبية <ChevronLeft size={16}/></Link>:<p className="arc-muted">لا يمكن تعديل بيانات المؤسسة من هذه المعاينة. تظل إدارة الهوية مغلقة افتراضياً.</p>}</SurfaceCard>
  </SettingsLayout>
}

function CustomizationHub() {
  return <StudioLayout tools={<div className="arc-stack"><CardHeader title="أدوات التخصيص"/><div className="arc-business-links"><Link href="/layout-lab"><span className="admin-shortcut-icon"><LayoutTemplate size={19}/></span><span><strong>مختبر التخطيطات</strong><small>معاينة النماذج وطرق العرض</small></span><ChevronLeft size={16}/></Link><Link href="/design-system"><span className="admin-shortcut-icon"><FileText size={19}/></span><span><strong>معرض المكونات</strong><small>مكونات التصميم المشتركة</small></span><ChevronLeft size={16}/></Link></div></div>} canvas={<div className="arc-stack"><CardHeader title="مساحة التخصيص" actions={<StatusBadge tone="blue" label="معاينة تطويرية"/>}/><p className="arc-muted">جرّب النماذج وطرق العرض في المختبر قبل اعتماد إعدادات السجلات.</p><Link href="/layout-lab" className="admin-text-link">فتح المعاينة التفاعلية <ChevronLeft size={16}/></Link><EmptyState icon={<LayoutTemplate size={28}/>} title="لا يوجد محرر إعدادات دائم بعد" description="حفظ التعريفات ونشرها وربطها بالسجلات الفعلية من الأعمال المتبقية."/></div>} properties={<><CardHeader title="الخصائص"/><EmptyState kind="selection"/></>}/>
}

export function AdminSectionView({ section }: { section: AdminSection }) {
  const pilot=process.env.NODE_ENV==="development"&&process.env.IDENTITY_PILOT==="true"
  const Icon=section.icon
  const unavailable=<EmptyState icon={<Icon size={28} strokeWidth={1.65}/>} title="لم يتم ربط هذا القسم بعد" description="ستضاف العمليات الفعلية عند تنفيذ وحدة الأعمال وعقودها."/>
  const heading=<CardHeader title={"إدارة "+section.label} actions={<StatusBadge tone="neutral" label="قيد التطوير"/>}/>
  return <PageLayout title={section.label} description={section.description} context={<>مساحة العمل <ChevronLeft size={12} aria-hidden="true"/> {section.label}</>} actions={<Link href="/admin" className="admin-text-link">الرئيسية</Link>}>
    {section.slug==="products"||section.slug==="services"?<CatalogWorkspace key={section.slug} initialKind={section.slug==="products"?"product":"service"} pilot={pilot}/>:section.slug==="requests"?<MasterDetailLayout list={<>{heading}{unavailable}</>} detail={<EmptyState kind="selection"/>}/>:section.slug==="settings"?<SettingsHub pilot={pilot}/>:section.slug==="customization"?<CustomizationHub/>:<ResourceListLayout toolbar={heading}>{unavailable}</ResourceListLayout>}
  </PageLayout>
}
