import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteServices } from "@/features/site/components/services-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "الخدمات" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteServices  />
}
