import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteContact } from "@/features/site/components/contact-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "تواصل معنا" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteContact  />
}
