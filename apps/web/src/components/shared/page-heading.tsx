import type { ReactNode } from "react"

export function PageHeading({ title, description, context, actions }: {
  title: string
  description?: string
  context?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="page-heading">
      <div>
        {context && <div className="breadcrumbs">{context}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}
