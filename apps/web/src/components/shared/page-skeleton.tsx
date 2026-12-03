import type { ReactNode } from "react"
import { Skeleton } from "@/components/ui/skeleton"

export function PageSkeleton({ children, label = "جارٍ تحميل الصفحة" }: {
  children?: ReactNode
  label?: string
}) {
  return (
    <div role="status" aria-busy="true" className="page-skeleton">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <Skeleton className="skeleton-title" />
        <Skeleton className="skeleton-description" />
        {children}
      </div>
    </div>
  )
}
