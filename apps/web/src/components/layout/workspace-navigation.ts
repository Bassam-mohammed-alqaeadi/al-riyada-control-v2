import { Activity, SlidersHorizontal } from "lucide-react"
import { adminHome, adminSections } from "@/features/admin/sections"

const preview = process.env.NODE_ENV === "development"
export const workspaceHome = preview ? "/admin" : "/"
export const workspaceNavigation = [
  ...(preview ? [
    { ...adminHome, group: "main" },
    ...adminSections.map(section => ({ label: section.label, icon: section.icon, href: section.href, group: "main" })),
    { label: "الإعدادات الشخصية", icon: SlidersHorizontal, href: "/preferences", group: "main" },
  ] : []),
  { label: "جاهزية بيئة العمل", icon: Activity, href: "/readiness", group: "main" },
]
export const workspaceGroups = [
  { id: "main", label: "" },
] as const
