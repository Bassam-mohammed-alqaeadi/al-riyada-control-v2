"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Checkbox, PasswordField, TextareaField } from "@/components/ui/form-controls"
import { SelectMenu } from "@/components/ui/select-menu"
import { PageHeading } from "@/components/shared/page-heading"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { FormModal, ConfirmModal, ViewModal, DetailGrid } from "@/components/shared/modal"
import { DataTable, TableFooter } from "@/components/shared/data-table"
import { Pagination, TableSearch, TableToolbar } from "@/components/shared/table-controls"
import { TableSkeleton } from "@/components/shared/loading-states"
import { ResultNotice } from "@/components/shared/result-notice"
import { OperationFeedbackModal } from "@/components/shared/operation-feedback-modal"

const records = ["عنصر تجريبي أول", "عنصر تجريبي ثانٍ", "عنصر تجريبي ثالث"]
export function Showcase() {
 const [choice,setChoice]=useState(""); const [query,setQuery]=useState(""); const [page,setPage]=useState(1)
 const [modal,setModal]=useState<"form"|"confirm"|"view"|null>(null)
 const [feedback,setFeedback]=useState<"success"|"error"|null>(null)
 const [loading,setLoading]=useState(false)
 const filtered=records.filter(item=>item.includes(query)); const last=Math.max(1,Math.ceil(filtered.length/2)); const current=Math.min(page,last)
 return <div className="space-y-4">
   <PageHeading title="معرض المكونات" description="معاينة تطويرية للمكونات الأصلية بألوان الريادة كنترول. جميع البيانات هنا توضيحية وغير محفوظة."/>
   <SurfaceCard className="p-4 sm:p-5"><CardHeader title="الأزرار والحالات"/>
    <div className="flex flex-wrap items-center gap-2"><Button>أساسي</Button><Button variant="secondary">ثانوي</Button><Button variant="outline">حدود</Button><Button variant="ghost">شفاف</Button><Button variant="view">عرض</Button><Button variant="edit">تعديل</Button><Button variant="success">نجاح</Button><Button variant="security">أمان</Button><Button variant="destructive">حذف</Button><Button disabled>معطل</Button></div>
    <div className="mt-4 flex flex-wrap gap-2"><StatusBadge label="نشط" tone="green"/><StatusBadge label="انتظار" tone="amber"/><StatusBadge label="خطأ" tone="red"/><StatusBadge label="معلومات" tone="blue"/><StatusBadge label="أمان" tone="violet"/><StatusBadge label="مسودة"/></div>
   </SurfaceCard>
   <SurfaceCard className="p-4 sm:p-5"><CardHeader title="الحقول" description="التحقق والتحديد والتفاعل مع لوحة المفاتيح"/>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="اسم العنصر" placeholder="أدخل الاسم" required/><Field label="البريد الإلكتروني" type="email" error="مثال على رسالة خطأ"/><SelectMenu label="التصنيف" field value={choice} options={["الأول","الثاني","الثالث"]} onChange={setChoice}/><PasswordField label="كلمة المرور" placeholder="قيمة تجريبية"/><TextareaField label="ملاحظات" rows={3}/><label className="flex items-center gap-2"><Checkbox/> تحديد الخيار</label></div>
   </SurfaceCard>
   <SurfaceCard className="p-4 sm:p-5"><CardHeader title="الجداول" actions={<Button onClick={()=>setLoading(v=>!v)} variant="secondary">{loading?"عرض الجدول":"حالة التحميل"}</Button>}/>
    {loading?<TableSkeleton columns={["الاسم","الحالة"]} rows={3}/>:<><TableToolbar><TableSearch value={query} onValueChange={v=>{setQuery(v);setPage(1)}}/></TableToolbar><DataTable label="جدول توضيحي" empty={!filtered.length?<EmptyState kind="search"/>:undefined}><thead><tr><th scope="col">الاسم</th><th scope="col">الحالة</th></tr></thead><tbody>{filtered.slice((current-1)*2,current*2).map(item=><tr key={item}><td>{item}</td><td><StatusBadge label="نشط" tone="green"/></td></tr>)}</tbody></DataTable><TableFooter summary={`${filtered.length} عناصر توضيحية`} pagination={<Pagination page={current} lastPage={last} onChange={setPage}/>}/></>}
   </SurfaceCard>
   <SurfaceCard className="p-4 sm:p-5"><CardHeader title="النوافذ ونتائج العمليات"/><div className="flex flex-wrap gap-2"><Button onClick={()=>setModal("form")}>نموذج</Button><Button variant="secondary" onClick={()=>setModal("view")}>عرض التفاصيل</Button><Button variant="destructive" onClick={()=>setModal("confirm")}>تأكيد</Button><Button variant="success" onClick={()=>setFeedback("success")}>نتيجة نجاح</Button><Button variant="destructive" onClick={()=>setFeedback("error")}>نتيجة خطأ</Button></div><div className="mt-4"><ResultNotice tone="info" title="معاينة" message="هذه أمثلة للمكونات وليست عمليات أعمال حقيقية."/></div></SurfaceCard>
   <FormModal open={modal==="form"} title="إضافة عنصر تجريبي" onClose={()=>setModal(null)} onSubmit={e=>{e.preventDefault();setModal(null);setFeedback("success")}}><Field label="الاسم" required/></FormModal>
   <ConfirmModal open={modal==="confirm"} title="تأكيد تجريبي" confirmVariant="destructive" onClose={()=>setModal(null)} onSubmit={e=>{e.preventDefault();setModal(null);setFeedback("success")}}>لا تُحذف أي بيانات في هذه المعاينة.</ConfirmModal>
   <ViewModal open={modal==="view"} title="تفاصيل تجريبية" onClose={()=>setModal(null)}><DetailGrid items={[{label:"الاسم",value:"عنصر تجريبي"},{label:"الحالة",value:<StatusBadge label="نشط" tone="green"/>}]}/></ViewModal>
   <OperationFeedbackModal busy={false} result={feedback?{tone:feedback,message:feedback==="error"?"رسالة خطأ تجريبية":"نجحت المعاينة"}:null} onDismiss={()=>setFeedback(null)}/>
 </div>
}
