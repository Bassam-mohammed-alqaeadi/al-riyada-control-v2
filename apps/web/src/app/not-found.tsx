import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
export default function NotFound() { return <EmptyState title="الصفحة غير موجودة" description="لم يتم العثور على المسار المطلوب." action={<Link className="button-primary" href="/">العودة إلى الرئيسية</Link>}/> }
