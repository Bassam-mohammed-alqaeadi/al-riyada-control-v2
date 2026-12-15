import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteRequest } from "@/features/site/components/request-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "اطلب خدمة" }

const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value

export default async function RequestPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  if (!sitePreviewEnabled()) notFound()
  const qty = Number(first(query.qty))
  return <SiteRequest initialItem={first(query.item)} initialArea={first(query.area)?.slice(0, 120)} initialQty={Number.isInteger(qty) && qty > 1 ? Math.min(qty, 99) : undefined} />
}
