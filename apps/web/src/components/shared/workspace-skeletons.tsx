import { Skeleton } from "@/components/ui/skeleton"
import { SurfaceCard } from "./surface-card"
import { PageSkeleton } from "./page-skeleton"

const userColumns = ["الاسم والبريد", "الدور", "الحالة", "تاريخ الإنشاء", "الإجراءات"]

export function UsersTableSkeleton({ rows = 6 }: { rows?: number }) {
  return <div role="status" aria-busy="true" className="shared-table-loading">
    <span className="sr-only">جارٍ تحميل المستخدمين</span>
    <div aria-hidden="true">
      <div className="shared-table-frame"><div className="shared-table-scroll table-scroll">
        <table className="shared-data-table shared-users-table"><thead><tr>{userColumns.map(label => <th key={label}>{label}</th>)}</tr></thead>
          <tbody>{Array.from({ length: Math.max(1, Math.min(15, rows)) }, (_, i) => <tr key={i}>
            <td><Skeleton className="loading-line loading-name" /><Skeleton className="loading-line loading-subline" /></td>
            <td><Skeleton className="loading-line loading-role" /></td>
            <td><Skeleton className="loading-pill" /></td>
            <td><Skeleton className="loading-line loading-date" /></td>
            <td><div className="loading-actions">{Array.from({ length: 3 }, (_, j) => <Skeleton key={j} className="loading-icon" />)}</div></td>
          </tr>)}</tbody>
        </table>
      </div></div>
      <div className="shared-table-footer"><Skeleton className="loading-line loading-summary" /><div className="loading-actions"><Skeleton className="loading-pill" /><Skeleton className="loading-pill" /></div></div>
    </div>
  </div>
}

export function UsersPageSkeleton() {
  return <PageSkeleton label="جارٍ تحميل المستخدمين">
    <SurfaceCard className="p-4"><div className="loading-toolbar shared-table-toolbar"><Skeleton className="loading-search" /><Skeleton className="loading-filter" /><Skeleton className="loading-filter" /></div><UsersTableSkeleton /></SurfaceCard>
  </PageSkeleton>
}

export function RolesSkeleton() {
  return <div role="status" aria-busy="true">
    <span className="sr-only">جارٍ تحميل الأدوار والصلاحيات</span>
    <div aria-hidden="true" className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <SurfaceCard className="p-3 space-y-2"><Skeleton className="skeleton-title" />{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="loading-role-row" />)}</SurfaceCard>
      <SurfaceCard className="p-4 sm:p-5"><Skeleton className="skeleton-title" /><Skeleton className="skeleton-description" />
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="loading-permission-group"><Skeleton className="loading-line loading-summary" /><div className="loading-permission-grid">{Array.from({ length: 4 }, (_, j) => <div className="loading-permission" key={j}><Skeleton className="loading-checkbox" /><Skeleton className="loading-line" /></div>)}</div></div>)}
      </SurfaceCard>
    </div>
  </div>
}
