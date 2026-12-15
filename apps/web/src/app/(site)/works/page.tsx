import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteWorks } from "@/features/site/components/works-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "أعمالنا" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteWorks />
}
