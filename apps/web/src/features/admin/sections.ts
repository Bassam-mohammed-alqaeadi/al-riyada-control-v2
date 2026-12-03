// Preview routes only. This registry is not an authorization or business capability registry.
import { BriefcaseBusiness, ClipboardList, Globe, LayoutDashboard, Package, Receipt, Settings, SlidersHorizontal, Users } from "lucide-react"

export const adminHome = { label: "الرئيسية", href: "/admin", icon: LayoutDashboard } as const
export const adminSections = [
  { slug: "products", label: "المنتجات", icon: Package, group: "catalog", description: "إدارة المنتجات وتصنيفاتها وخصائصها وأسعارها." },
  { slug: "services", label: "الخدمات والباقات", icon: BriefcaseBusiness, group: "catalog", description: "إدارة الخدمات وأنواعها وتفاصيل تقديمها." },
  { slug: "requests", label: "مركز الطلبات", icon: ClipboardList, group: "operations", description: "متابعة طلبات المنتجات والخدمات والاستفسارات." },
  { slug: "customers", label: "العملاء", icon: Users, group: "business", description: "إدارة سجلات العملاء والأفراد والمؤسسات." },
  { slug: "sales", label: "عروض الأسعار والمبيعات", icon: Receipt, group: "business", description: "إدارة عروض الأسعار ومتابعة المبيعات وفق نطاق الإصدار." },
  { slug: "website", label: "الموقع الإلكتروني", icon: Globe, group: "platform", description: "إدارة صفحات الموقع والمحتوى والوسائط والقوائم." },
  { slug: "customization", label: "التخصيص", icon: SlidersHorizontal, group: "platform", description: "إدارة أنواع السجلات والحقول والنماذج القابلة للتكوين." },
  { slug: "settings", label: "الإعدادات", icon: Settings, group: "platform", description: "إدارة إعدادات الشركة والمنصة والمستخدمين عند تنفيذها." },
] as const

export type AdminSection = (typeof adminSections)[number]
export function adminHref(section: AdminSection) { return "/admin/" + section.slug }
