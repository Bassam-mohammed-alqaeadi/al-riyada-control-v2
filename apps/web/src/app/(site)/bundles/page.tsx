import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteBundles } from "@/features/site/components/bundles-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "الباقات والعقود" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteBundles  />
}
