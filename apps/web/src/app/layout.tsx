import { activeLocale, locales } from "@/lib/localization"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import "./globals.css"
import "@/components/layout/workspace-sidebar.css"
import "@/components/layout/workspace-header.css"
import "@/components/patterns/patterns.css"
import "@/components/layout/commercial-workspace.css"

export const metadata: Metadata = {
  title: "الريادة كنترول | بيئة التطوير",
  description: "واجهة التحقق الهندسي الأولية",
  robots: { index: false, follow: false },
  icons: { icon: "/brand/company-logo.webp" },
}
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang={activeLocale} dir={locales[activeLocale].dir}><body className="antialiased">{children}</body></html>
}
