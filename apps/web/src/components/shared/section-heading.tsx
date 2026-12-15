import type { ReactNode } from "react"

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <div className="shared-section-heading">
      <div>{eyebrow && <span className="shared-section-eyebrow">{eyebrow}</span>}<h2>{title}</h2>{description && <p>{description}</p>}</div>
      {action && <div className="shared-section-action">{action}</div>}
    </div>
  )
}
