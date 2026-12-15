import { Database, Globe, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/shared/status-badge"
import { PageHeading } from "@/components/shared/page-heading"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { DataTable } from "@/components/shared/data-table"

export function DiagnosticsView({ api, database }: { api: boolean; database: boolean }) {
  return <div className="workspace-page" data-connected={api}>
    <PageHeading title="جاهزية بيئة العمل" description="فحص الاتصال بين مكونات المنصة." context="النظام" actions={<form action="/" method="get"><Button type="submit" variant="secondary">إعادة الفحص</Button></form>}/>
    <div className="admin-shortcuts">
      <SurfaceCard className="admin-shortcut">
        <span className="admin-shortcut-icon"><Globe size={16}/></span>
        <span className="admin-shortcut-copy"><strong>الواجهة الأمامية</strong><small>Next.js · localhost:3000</small></span>
        <StatusBadge tone="green" label="تعمل"/>
      </SurfaceCard>
      <SurfaceCard className="admin-shortcut">
        <span className="admin-shortcut-icon"><Server size={16}/></span>
        <span className="admin-shortcut-copy"><strong>خادم Laravel</strong><small>API · 127.0.0.1:8000</small></span>
        <StatusBadge tone={api ? "green" : "red"} label={api ? "يستجيب" : "غير متاح"}/>
      </SurfaceCard>
      <SurfaceCard className="admin-shortcut">
        <span className="admin-shortcut-icon"><Database size={16}/></span>
        <span className="admin-shortcut-copy"><strong>قاعدة البيانات</strong><small>PostgreSQL · 127.0.0.1:5432</small></span>
        <StatusBadge tone={database ? "green" : "amber"} label={database ? "متصلة" : "غير متحققة"}/>
      </SurfaceCard>
    </div>
    <SurfaceCard className="workspace-table-card">
      <CardHeader title="حالة الخدمات" description="نتائج الفحص الفعلية عند تحميل الصفحة"/>
      <DataTable label="حالة الخدمات"><thead><tr><th scope="col">الخدمة</th><th scope="col">التفاصيل</th><th scope="col">الحالة</th></tr></thead><tbody>
        <tr><td>الواجهة الأمامية</td><td>Next.js App Router</td><td><StatusBadge tone="green" label="تعمل"/></td></tr>
        <tr><td>خادم Laravel</td><td>استجابة الواجهة البرمجية</td><td><StatusBadge tone={api ? "green" : "red"} label={api ? "يستجيب" : "غير متاح"}/></td></tr>
        <tr><td>قاعدة البيانات</td><td>PostgreSQL · فحص الاتصال</td><td><StatusBadge tone={database ? "green" : "amber"} label={database ? "متصلة" : "لم يتحقق الاتصال"}/></td></tr>
      </tbody></DataTable>
    </SurfaceCard>
  </div>
}
