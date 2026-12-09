import { notFound } from "next/navigation"
import { adminSection } from "@/features/admin/sections"
import { AdminSectionView } from "@/features/admin/components/admin-section-view"

export default async function SectionPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { section } = await params
  const definition = adminSection(section)
  if (!definition) notFound()
  return <AdminSectionView section={definition} query={await searchParams} />
}
