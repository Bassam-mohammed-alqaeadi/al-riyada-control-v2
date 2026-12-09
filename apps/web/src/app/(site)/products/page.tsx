import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteProducts } from "@/features/site/components/products-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "المنتجات" }

export default function Page() {
  if (!sitePreviewEnabled()) notFound()
  return <SiteProducts  />
}
