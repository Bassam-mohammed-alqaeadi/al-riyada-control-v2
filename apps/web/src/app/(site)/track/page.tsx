import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteTrack } from "@/features/site/components/track-page"
import { sitePreviewEnabled } from "@/features/site/preview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "تتبّع الطلب" }

const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value

export default async function TrackPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  if (!sitePreviewEnabled()) notFound()
  return <SiteTrack initialReference={first(query.ref)?.slice(0, 40)} />
}
