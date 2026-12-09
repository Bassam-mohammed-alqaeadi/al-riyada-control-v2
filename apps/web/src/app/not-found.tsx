import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { SiteShell } from "@/features/site/components/site-shell"
import { SiteMessage } from "@/features/site/components/site-ui"
import { sitePreviewEnabled } from "@/features/site/preview"
import "@/features/site/site.css"

// Addresses that match no page. In the design preview the public website answers with its own 404 page; panel
// addresses use the panel's own not-found file.
export default function NotFound() {
  if (sitePreviewEnabled()) return <SiteShell year={new Date().getFullYear()}><SiteMessage title="الصفحة غير موجودة" text="لم نجد الصفحة المطلوبة. يمكنك العودة إلى الصفحة الرئيسية." /></SiteShell>
  return <EmptyState title="الصفحة غير موجودة" description="لم يتم العثور على المسار المطلوب." action={<Link className="button-primary" href="/">العودة إلى الرئيسية</Link>} />
}
