import { notFound } from "next/navigation"
import { LayoutLab } from "@/features/layout-lab/components/layout-lab"
export const dynamic = "force-dynamic"
export default function LayoutLabPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <LayoutLab/>
}
