// Navigation registry for the control panel, organised by business function (owner direction 2026-12-03).
// It is not an authorization registry: what a staff member may do is decided in the team section.
import type { LucideIcon } from "lucide-react"
import { BarChart3, CalendarClock, ClipboardList, Globe, History, LayoutDashboard, Package, Settings, UserCog, Users } from "lucide-react"
import type { SectionId } from "@/features/settings/model"

export type AdminSection = { id: SectionId; slug: string | null; href: string; label: string; description: string; icon: LucideIcon }

export const adminHome: AdminSection = { id: "home", slug: null, href: "/admin", label: "الرئيسية", description: "ملخص الأعمال وما يحتاج انتباهك.", icon: LayoutDashboard }

export const adminSections: AdminSection[] = [
  { id: "sales", slug: "sales", href: "/admin/sales", label: "المبيعات", description: "طلبات العملاء وعروض الأسعار ومتابعة حالتها.", icon: ClipboardList },
  { id: "customers", slug: "customers", href: "/admin/customers", label: "العملاء", description: "سجلات العملاء وبيانات الاتصال بهم.", icon: Users },
  { id: "catalog", slug: "catalog", href: "/admin/catalog", label: "الكتالوج", description: "المنتجات والخدمات والباقات: التصنيفات، الأسعار، الصور، والنشر.", icon: Package },
  { id: "website", slug: "website", href: "/admin/website", label: "الموقع الإلكتروني", description: "صفحات الموقع ومحتواه وبيانات التواصل.", icon: Globe },
  { id: "team", slug: "team", href: "/admin/team", label: "الفريق", description: "أعضاء الفريق وصلاحيات كل عضو.", icon: UserCog },
  { id: "activity", slug: "activity", href: "/admin/activity", label: "سجل النشاط", description: "من فعل ماذا ومتى داخل اللوحة.", icon: History },
  { id: "operations", slug: "operations", href: "/admin/operations", label: "العمليات", description: "متابعة العمل اليومي: أين يقف كل طلب وأي عرض يحتاج متابعة.", icon: CalendarClock },
  { id: "analytics", slug: "analytics", href: "/admin/analytics", label: "التحليلات", description: "أرقام الطلبات وعروض الأسعار والعملاء ومخططاتها عبر الزمن.", icon: BarChart3 },
  { id: "settings", slug: "settings", href: "/admin/settings", label: "الإعدادات", description: "بيانات الشركة، تصنيفات الكتالوج، أقسام اللوحة، وتفضيلات العرض.", icon: Settings },
]

export function adminSection(slug: string): AdminSection | undefined {
  return adminSections.find(section => section.slug === slug)
}
