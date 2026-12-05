import type { ReactNode } from "react"
import { Inbox, SearchX, ShieldOff, ListChecks } from "lucide-react"

type EmptyKind = "empty" | "search" | "forbidden" | "selection"

interface EmptyStateProps {
  kind?: EmptyKind
  icon?: ReactNode
  title?: string
  description?: string
  action?: ReactNode
}

const defaults = {
  empty: { icon: Inbox, title: "لا توجد بيانات", description: "ستظهر البيانات هنا عند توفرها." },
  search: { icon: SearchX, title: "لا توجد نتائج مطابقة", description: "جرّب تغيير البحث أو عوامل التصفية." },
  forbidden: { icon: ShieldOff, title: "ليس لديك صلاحية الوصول", description: "تواصل مع مدير النظام إذا كنت بحاجة إلى هذه الصلاحية." },
  selection: { icon: ListChecks, title: "اختر عنصرًا", description: "اختر عنصرًا لعرض تفاصيله." },
}

export function EmptyState({ kind = "empty", icon, title, description, action }: EmptyStateProps) {
  const preset = defaults[kind]
  const Icon = preset.icon
  return (
    <div className={`shared-empty-state shared-empty-state--${kind}`}>
      <div className="shared-empty-copy" role="status">
        <span className="shared-empty-icon" aria-hidden="true">{icon ?? <Icon size={28} strokeWidth={1.65} />}</span>
        <h2>{title ?? preset.title}</h2>
        <p>{description ?? preset.description}</p>
      </div>
      {action && <div className="shared-empty-action">{action}</div>}
    </div>
  )
}
