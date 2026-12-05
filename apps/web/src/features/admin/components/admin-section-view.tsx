import { CatalogTabs, CatalogWorkspace } from "@/features/catalog/components/catalog-workspace"
import { SalesPage } from "@/features/business/components/sales-page"
import { CustomersPage } from "@/features/business/components/customers-page"
import { TeamPage } from "@/features/team/components/team-page"
import { ActivityPage } from "@/features/activity/components/activity-page"
// The analytics screen brings the chart library with it, so it is fetched when that section is opened and not
// before: the other sections do not carry it.
import { AnalyticsLazy } from "@/features/analytics/components/analytics-lazy"
import { OperationsPage } from "@/features/operations/components/operations-page"
import { WebsitePage } from "@/features/website/components/website-page"
import { SettingsPage } from "@/features/settings/components/settings-page"
import { SETTINGS_TABS, WEBSITE_TABS, type SettingsTab, type WebsiteTab } from "@/features/settings/model"
import type { AdminSection } from "../sections"

type Query = Record<string, string | string[] | undefined>
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value

// Routes a section to its screen. The pilot flag is decided on the server; every screen below is a client component.
export function AdminSectionView({ section, query }: { section: AdminSection; query: Query }) {
  const pilot = process.env.NODE_ENV === "development" && process.env.IDENTITY_PILOT === "true"
  if (section.id === "catalog") {
    const tab = first(query.tab)
    const kind = tab === "services" ? "service" : tab === "bundles" ? "bundle" : "product"
    const active = tab === "services" || tab === "bundles" ? tab : "products"
    return (
      <>
        <div className="rp-page-head"><div><h1>الكتالوج</h1><p>منتجاتك وخدماتك وباقاتك: اختر التصنيف، ثم أضف الاسم والسعر والصور.</p></div></div>
        <CatalogTabs active={active} pilot={pilot} />
        <CatalogWorkspace key={kind + ":" + (first(query.new) === "1" ? "1" : "0") + ":" + (first(query.open) ?? "")} kind={kind} pilot={pilot} newItem={first(query.new) === "1"} openItem={first(query.open)} />
      </>
    )
  }
  if (section.id === "sales") return <SalesPage key={first(query.tab)} tab={first(query.tab) === "quotes" ? "quotes" : "requests"} open={first(query.open)} quote={first(query.quote) === "1"} />
  if (section.id === "customers") return <CustomersPage key={first(query.open) ?? ""} open={first(query.open)} />
  if (section.id === "website") {
    const tab = first(query.tab)
    return <WebsitePage tab={WEBSITE_TABS.find(entry => entry.id === tab)?.id ?? "pages" as WebsiteTab} />
  }
  if (section.id === "team") return <TeamPage />
  if (section.id === "activity") return <ActivityPage />
  if (section.id === "analytics") return <AnalyticsLazy />
  if (section.id === "operations") return <OperationsPage />
  if (section.id === "settings") {
    const tab = first(query.tab)
    const active = SETTINGS_TABS.find(entry => entry.id === tab)?.id ?? "categories"
    return <SettingsPage key={active} tab={active as SettingsTab} pilot={pilot} />
  }
  return null
}
