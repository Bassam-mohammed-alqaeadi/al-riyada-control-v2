import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"

export default function PanelNotFound() {
  return <EmptyState title="الصفحة غير موجودة" description="لم يتم العثور على هذا القسم في لوحة التحكم." action={<Link className="button-primary" href="/admin">العودة إلى لوحة التحكم</Link>} />
}
