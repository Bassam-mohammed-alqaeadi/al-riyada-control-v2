import type { HTMLAttributes, ReactNode } from "react"

export function SurfaceCard({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`surface shared-card ${className}`.trim()} {...props} />
}

export function CardHeader({ title, description, eyebrow, actions }: {
  title: string
  description?: string
  eyebrow?: string
  actions?: ReactNode
}) {
  return <div className="card-heading shared-card-heading">
    <div className="shared-card-heading-copy">
      {eyebrow && <div className="section-eyebrow">{eyebrow}</div>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {actions && <div className="shared-card-heading-actions">{actions}</div>}
  </div>
}
