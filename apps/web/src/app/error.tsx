"use client"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
 return <EmptyState title="تعذر عرض الصفحة" description="حدث خطأ أثناء التحميل." action={<Button onClick={reset}>إعادة المحاولة</Button>}/>
}
