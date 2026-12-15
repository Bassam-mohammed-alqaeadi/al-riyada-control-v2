import type { ReactNode } from "react"

export function DataTable({ label, children, empty, className = "" }: {
  label: string
  children: ReactNode
  empty?: ReactNode
  className?: string
}) {
  return <div className="shared-table-frame">
    <div className="table-scroll shared-table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className={`shared-data-table ${className}`.trim()}>
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
    {empty && <div className="shared-table-empty">{empty}</div>}
  </div>
}

export function TableFooter({ summary, pagination, actions }: {
  summary: ReactNode
  pagination?: ReactNode
  actions?: ReactNode
}) {
  return <div className="shared-table-footer">
    <span className="shared-table-summary">{summary}</span>
    {pagination && <div className="shared-table-pagination">{pagination}</div>}
    {actions && <div className="shared-table-actions">{actions}</div>}
  </div>
}
