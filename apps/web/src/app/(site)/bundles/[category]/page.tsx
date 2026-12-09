import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteCategory } from "@/features/site/components/category-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "باقات" }

export default async function BundleCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  if (!sitePreviewEnabled()) notFound()
  return <SiteCategory kind="bundle" id={category} />
}
