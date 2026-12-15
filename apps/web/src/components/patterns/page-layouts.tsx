import type { ReactNode } from "react"
import { PageHeading } from "@/components/shared/page-heading"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"

type PageProps = { title: string; description?: string; context?: ReactNode; actions?: ReactNode; children: ReactNode }
export function PageLayout({ title, description, context, actions, children }: PageProps) {
  return <div className="workspace-page arc-page"><PageHeading title={title} description={description} context={context} actions={actions}/>{children}</div>
}
export function DashboardLayout({ summary, main, secondary }: { summary?: ReactNode; main: ReactNode; secondary?: ReactNode }) {
  return <div className="arc-stack">{summary}<div className={secondary ? "arc-grid arc-dashboard" : "arc-stack"}><div className="arc-stack">{main}</div>{secondary && <aside className="arc-stack">{secondary}</aside>}</div></div>
}
export function ResourceListLayout({ toolbar, children, footer }: { toolbar?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return <SurfaceCard className="workspace-table-card arc-stack">{toolbar}{children}{footer}</SurfaceCard>
}
export function MasterDetailLayout({ list, detail, mobileDetail }: { list: ReactNode; detail: ReactNode; mobileDetail?: boolean }) {
  return <div className="arc-grid arc-master-detail" data-mobile-detail={mobileDetail === undefined ? undefined : String(mobileDetail)}><SurfaceCard className="arc-pane arc-list-pane">{list}</SurfaceCard><SurfaceCard className="arc-pane arc-detail-pane">{detail}</SurfaceCard></div>
}
export function RecordDetailsLayout({ summary, navigation, main, secondary }: { summary: ReactNode; navigation?: ReactNode; main: ReactNode; secondary?: ReactNode }) {
  return <div className="arc-stack"><SurfaceCard className="workspace-panel">{summary}</SurfaceCard>{navigation}<DashboardLayout main={main} secondary={secondary}/></div>
}
export function FormLayout({ children, actions, onSubmit }: { children: ReactNode; actions: ReactNode; onSubmit: React.FormEventHandler<HTMLFormElement> }) {
  return <form className="arc-stack" onSubmit={onSubmit}>{children}<div className="arc-form-actions">{actions}</div></form>
}
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <SurfaceCard className="workspace-panel arc-form-section"><CardHeader title={title} description={description}/><div className="arc-fields">{children}</div></SurfaceCard>
}
export function SettingsLayout({ navigation, children }: { navigation: ReactNode; children: ReactNode }) {
  return <div className="arc-grid arc-settings"><SurfaceCard className="arc-pane">{navigation}</SurfaceCard><div className="arc-stack">{children}</div></div>
}
export function StudioLayout({ tools, canvas, properties }: { tools: ReactNode; canvas: ReactNode; properties: ReactNode }) {
  return <div className="arc-grid arc-studio"><SurfaceCard className="arc-pane">{tools}</SurfaceCard><SurfaceCard className="arc-pane arc-canvas">{canvas}</SurfaceCard><SurfaceCard className="arc-pane">{properties}</SurfaceCard></div>
}
export function WizardLayout({ steps, current, children, actions }: { steps: readonly string[]; current: number; children: ReactNode; actions: ReactNode }) {
  return <SurfaceCard className="workspace-panel arc-stack"><ol className="arc-steps" aria-label="خطوات العملية">{steps.map((step,i)=><li key={step} aria-current={i===current?"step":undefined} data-complete={i<current}><span>{i+1}</span><strong>{step}</strong></li>)}</ol>{children}<div className="arc-form-actions">{actions}</div></SurfaceCard>
}
