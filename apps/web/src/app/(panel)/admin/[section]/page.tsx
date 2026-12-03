import { notFound } from "next/navigation"
import { adminSections } from "@/features/admin/sections"
import { AdminSectionView } from "@/features/admin/components/admin-section-view"

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  const definition = adminSections.find(item => item.slug === section)
  if (!definition) notFound()
  return <AdminSectionView section={definition} />
}
