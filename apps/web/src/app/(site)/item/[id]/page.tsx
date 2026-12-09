import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteItem } from "@/features/site/components/item-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "التفاصيل" }

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!sitePreviewEnabled()) notFound()
  return <SiteItem id={id} />
}
