import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteFaq } from "@/features/site/components/faq-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "الأسئلة الشائعة" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteFaq  />
}
