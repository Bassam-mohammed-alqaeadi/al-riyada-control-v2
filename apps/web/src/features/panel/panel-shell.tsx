"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useIdentitySession } from "@/features/identity/use-session"
import { liveAdminAccess } from "@/features/admin/live-access"
import { AlertTriangle, Eye, Sparkles } from "lucide-react"
import { PanelButton } from "./ui"
import { PanelSidebar } from "./panel-sidebar"
import { PanelTopbar } from "./panel-topbar"
import { usePanel } from "./panel-provider"
import { mutateTeam, useTeam, viewerName } from "@/features/team/store"
import { usePreviewPersistence, usePreviewSaveState } from "@/features/preview/persist"
import { hasDemoItems, useDemoAutoload } from "@/features/catalog/demo"
import { usePreviewState } from "@/features/catalog/use-preview"

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { pilot } = usePanel()
  return pilot ? <LivePanelShell>{children}</LivePanelShell> : <PreviewPanelShell>{children}</PreviewPanelShell>
}

function LivePanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = usePanel()
  const session = useIdentitySession(true)
  const router = useRouter()
  const pathname = usePathname()
  const profile = session.profile
  const mustChange = profile?.must_change_password === true
  useEffect(() => {
    if (session.state === "guest" || mustChange) router.replace("/identity")
  }, [session.state, mustChange, router])
  if (session.state === "error") return <main className="rp-content" id="main-content"><p role="alert">{session.message || "تعذر الاتصال بالخادم."}</p><PanelButton onClick={session.retry}>إعادة المحاولة</PanelButton></main>
  if (session.state !== "ready" || !profile || mustChange) return <main className="rp-content" id="main-content"><p role="status">جارٍ التحقق من الجلسة…</p></main>
  const section = pathname.split("/")[2] || "home"
  const allowed = liveAdminAccess(profile, section)
  return <div className={`rp-shell${collapsed ? " rp-collapsed" : ""}`}>
    <PanelSidebar liveProfile={profile} />
    <div className="rp-main">
      <PanelTopbar liveProfile={profile} />
      <main className="rp-content" id="main-content">
        {allowed ? <div key={pathname} className="rp-page">{children}</div> : <section className="rp-card rp-card-pad">
          <h1>هذا القسم غير متاح لحسابك في النسخة المتصلة</h1>
          <p>تجد العمليات المدعومة حسب صلاحياتك في لوحة التحكم وإدارة الحساب.</p>
          <Link className="rp-btn rp-btn-primary" href="/admin">العودة إلى لوحة التحكم</Link>
        </section>}
      </main>
    </div>
  </div>
}

function PreviewPanelShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = usePanel()
  const pathname = usePathname()
  const team = useTeam()
  const viewing = viewerName(team)
  usePreviewPersistence()
  useDemoAutoload()
  const catalog = usePreviewState()
  const saveState = usePreviewSaveState()
  return (
    <div className={`rp-shell${collapsed ? " rp-collapsed" : ""}`}>
      <PanelSidebar />
      <div className="rp-main">
        <PanelTopbar />
        {hasDemoItems(catalog) && (
          <div className="rp-banner rp-banner--quiet">
            <Sparkles size={18} aria-hidden="true" />
            <span>بيانات تجريبية للمعاينة، وتُمسح من زر «مسح بيانات المعاينة».</span>
          </div>
        )}
        {viewing && (
          <div className="rp-banner" role="status">
            <Eye size={18} aria-hidden="true" />
            <span>تعاين اللوحة الآن كما يراها <b>{viewing}</b>.</span>
            <PanelButton size="sm" variant="soft" onClick={() => mutateTeam(current => ({ ...current, viewer: null }))}>العودة إلى عرض المالك</PanelButton>
          </div>
        )}
        {saveState === "failed" && (
          <div className="rp-banner" role="alert" data-tone="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>تعذر حفظ البيانات في هذا المتصفح (التخزين محجوب أو ممتلئ). ما تدخله الآن سيُفقد عند إعادة التحميل؛ صدّر نسخة احتياطية من «الإعدادات ← البيانات».</span>
          </div>
        )}
        <main className="rp-content" id="main-content">
          <div key={pathname} className="rp-page">{children}</div>
        </main>
      </div>
    </div>
  )
}
