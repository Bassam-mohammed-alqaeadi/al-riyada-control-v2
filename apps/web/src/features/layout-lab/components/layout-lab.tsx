"use client"
import { useState } from "react"
import { DynamicViewPreview } from "./dynamic-view-preview"
import { DynamicFormPreview } from "./dynamic-form-preview"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { SelectMenu } from "@/components/ui/select-menu"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { DataTable, TableFooter } from "@/components/shared/data-table"
import { Tabs, TableSearch, TableToolbar, Pagination } from "@/components/shared/table-controls"
import { DetailGrid, FormModal, ConfirmModal } from "@/components/shared/modal"
import { ResultNotice } from "@/components/shared/result-notice"
import { TableSkeleton } from "@/components/shared/loading-states"
import { PageLayout, DashboardLayout, ResourceListLayout, MasterDetailLayout, RecordDetailsLayout, FormLayout, FormSection, SettingsLayout, StudioLayout, WizardLayout } from "@/components/patterns/page-layouts"
import { CardGrid, BoardView, TimelineView } from "@/components/patterns/data-views"

const patterns = [{value:"dashboard",label:"الرئيسية"},{value:"list",label:"السجلات"},{value:"split",label:"قائمة وتفاصيل"},{value:"details",label:"تفاصيل السجل"},{value:"form",label:"النموذج"},{value:"settings",label:"الإعدادات"},{value:"studio",label:"المحرر"},{value:"wizard",label:"الخطوات"},{value:"dynamic",label:"نموذج ديناميكي"},{value:"dynamic-view",label:"عرض ديناميكي"}] as const
type Pattern = typeof patterns[number]["value"]
type RecordItem = { id: number; name: string; status: "مسودة" | "نشط" }
const initial: RecordItem[] = [{id:1,name:"عنصر توضيحي 1",status:"نشط"},{id:2,name:"عنصر توضيحي 2",status:"مسودة"},{id:3,name:"عنصر توضيحي 3",status:"نشط"},{id:4,name:"عنصر توضيحي 4",status:"مسودة"}]
const steps = ["البيانات الأساسية","الخيارات","المراجعة"] as const
const settings = ["عام","المظهر","التفضيلات"] as const
const detailTabs = [{value:"summary",label:"المعلومات"},{value:"activity",label:"النشاط"}] as const
function DemoCard({title,children}: {title:string;children:React.ReactNode}) { return <SurfaceCard className="workspace-panel arc-stack"><CardHeader title={title}/>{children}</SurfaceCard> }
export function LayoutLab() {
  const [pattern,setPattern]=useState<Pattern>("dashboard")
  return <PageLayout title="مختبر تخطيطات الشاشات" description="تجربة أنماط توزيع المحتوى والتفاعلات باستخدام المكونات المعتمدة." context="أدوات التطوير">
    <ResultNotice tone="info" message="جميع السجلات في المختبر توضيحية؛ التغييرات في الذاكرة فقط ولا ترسل إلى Laravel."/>
    <Tabs value={pattern} items={patterns.map(p=>({...p}))} onChange={setPattern} label="تخطيطات الشاشات"/>
    {pattern==="dynamic"?<DynamicFormPreview/>:pattern==="dynamic-view"?<DynamicViewPreview/>:<PatternPreview key={pattern} pattern={pattern}/>}
  </PageLayout>
}
function PatternPreview({pattern}: {pattern:Pattern}) {
  const [records,setRecords]=useState(initial)
  const [query,setQuery]=useState("")
  const [page,setPage]=useState(1)
  const [status,setStatus]=useState("الكل")
  const [view,setView]=useState<"table"|"grid"|"board">("table")
  const [selected,setSelected]=useState<number|null>(null)
  const [tab,setTab]=useState<"summary"|"activity">("summary")
  const [setting,setSetting]=useState<typeof settings[number]>("عام")
  const [name,setName]=useState("")
  const [option,setOption]=useState("")
  const [reference,setReference]=useState("")
  const [step,setStep]=useState(0)
  const [notice,setNotice]=useState("")
  const [state,setState]=useState<"ready"|"loading"|"empty"|"error"|"forbidden"|"offline">("ready")
  const [modal,setModal]=useState<"add"|"delete"|null>(null)
  const [sequence,setSequence]=useState(5)
  const current=records.find(item=>item.id===selected)
  const filtered=records.filter(item=>item.name.includes(query)&&(status==="الكل"||item.status===status))
  const last=Math.max(1,Math.ceil(filtered.length/3)), visiblePage=Math.min(page,last)
  function add() { const value=name.trim(); if(!value)return; setRecords(old=>[...old,{id:sequence,name:value,status:"مسودة"}]);setSequence(sequence+1);setName("");setModal(null);setNotice("أضيف العنصر إلى المعاينة فقط.") }
  const detail=(item:RecordItem)=><DetailGrid items={[{label:"الاسم",value:item.name},{label:"الحالة",value:<StatusBadge label={item.status} tone={item.status==="نشط"?"green":"neutral"}/>}]} />
  return <div className="arc-stack">
    {notice && <ResultNotice tone="success" message={notice} onDismiss={()=>setNotice("")}/>}
    {pattern==="dashboard" && <DashboardLayout summary={<CardGrid>{["المنتجات","الخدمات","الطلبات","العملاء"].map(label=><DemoCard key={label} title={label}><p className="arc-muted">ملخص توضيحي</p></DemoCard>)}</CardGrid>} main={<DemoCard title="العمليات الأخيرة"><TimelineView items={[{id:"1",title:"إنشاء عنصر",detail:"حدث توضيحي"},{id:"2",title:"مراجعة البيانات",detail:"حدث توضيحي"}]}/></DemoCard>} secondary={<DemoCard title="متابعة العمل"><EmptyState title="لا توجد مهام في المعاينة"/></DemoCard>}/>}
    {pattern==="list" && <>
      <ResourceListLayout toolbar={<><TableToolbar><TableSearch value={query} onValueChange={value=>{setQuery(value);setPage(1)}}/><SelectMenu label="الحالة" value={status} options={["الكل","نشط","مسودة"]} onChange={value=>{setStatus(value);setPage(1)}}/><Button onClick={()=>{setName("");setModal("add")}}>إضافة عنصر</Button></TableToolbar><Tabs value={view} items={[{value:"table",label:"جدول"},{value:"grid",label:"بطاقات"},{value:"board",label:"مراحل"}]} onChange={setView} label="طريقة العرض"/><Tabs value={state} items={[{value:"ready",label:"البيانات"},{value:"loading",label:"تحميل"},{value:"empty",label:"فراغ"},{value:"error",label:"خطأ"},{value:"forbidden",label:"صلاحية"},{value:"offline",label:"انقطاع"}]} onChange={setState} label="حالة العرض"/></>}>
        {state==="loading"?<TableSkeleton columns={["الاسم","الحالة"]} rows={3}/>:state==="empty"?<EmptyState/>:state==="error"?<ResultNotice tone="error" message="تعذر تحميل المثال." actions={<Button onClick={()=>setState("ready")}>إعادة المحاولة</Button>}/>:state==="forbidden"?<EmptyState kind="forbidden"/>:state==="offline"?<ResultNotice tone="info" message="محاكاة انقطاع الاتصال؛ لم ترسل أي طلبات." actions={<Button onClick={()=>setState("ready")}>إعادة الاتصال</Button>}/>:!filtered.length?<EmptyState kind="search"/>:view==="table"?<><DataTable label="السجلات التوضيحية"><thead><tr><th scope="col">الاسم</th><th scope="col">الحالة</th><th scope="col">الإجراءات</th></tr></thead><tbody>{filtered.slice((visiblePage-1)*3,visiblePage*3).map(item=><tr key={item.id}><td>{item.name}</td><td><StatusBadge label={item.status}/></td><td><Button variant="destructive" size="sm" onClick={()=>{setSelected(item.id);setModal("delete")}}>حذف</Button></td></tr>)}</tbody></DataTable><TableFooter summary={filtered.length+" عناصر توضيحية"} pagination={<Pagination page={visiblePage} lastPage={last} onChange={setPage}/>}/></>:view==="grid"?<CardGrid>{filtered.map(item=><DemoCard key={item.id} title={item.name}><StatusBadge label={item.status}/></DemoCard>)}</CardGrid>:<BoardView columns={["مسودة","نشط"].map(label=>({id:label,title:label,children:<div className="arc-stack">{filtered.filter(item=>item.status===label).map(item=><DemoCard key={item.id} title={item.name}><Button variant="secondary" onClick={()=>setRecords(old=>old.map(r=>r.id===item.id?{...r,status:r.status==="نشط"?"مسودة":"نشط"}:r))}>نقل للمرحلة الأخرى</Button></DemoCard>)}</div>}))}/>}
      </ResourceListLayout>
      <FormModal open={modal==="add"} title="إضافة عنصر توضيحي" onClose={()=>setModal(null)} onSubmit={e=>{e.preventDefault();add()}} submitDisabled={!name.trim()}><Field label="الاسم" value={name} onChange={e=>setName(e.target.value)} required/></FormModal>
      <ConfirmModal open={modal==="delete"} title="حذف عنصر توضيحي" confirmVariant="destructive" confirmLabel="حذف" onClose={()=>setModal(null)} onSubmit={e=>{e.preventDefault();setRecords(old=>old.filter(item=>item.id!==selected));setModal(null);setNotice("حذف العنصر من المعاينة فقط.")}}>لا يؤثر الحذف على بيانات المنصة.</ConfirmModal>
    </>}
    {pattern==="split" && <MasterDetailLayout mobileDetail={!!current} list={<><CardHeader title="السجلات"/><div className="arc-stack">{records.map(item=><Button key={item.id} variant={selected===item.id?"default":"secondary"} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>{item.name}</Button>)}</div></>} detail={current?<div className="arc-stack"><Button variant="ghost" onClick={()=>setSelected(null)}>العودة إلى القائمة</Button><CardHeader title={current.name}/>{detail(current)}</div>:<EmptyState kind="selection"/>}/>}
    {pattern==="details" && <RecordDetailsLayout summary={<><CardHeader title="سجل توضيحي" actions={<StatusBadge label="نشط" tone="green"/>}/>{detail(initial[0])}</>} navigation={<Tabs value={tab} items={detailTabs.map(item=>({...item}))} onChange={setTab}/>} main={<DemoCard title={tab==="summary"?"البيانات":"سجل النشاط"}>{tab==="summary"?detail(initial[0]):<TimelineView items={[{id:"1",title:"تم الإنشاء",detail:"حدث توضيحي"}]}/>}</DemoCard>} secondary={<DemoCard title="معلومات إضافية"><p className="arc-muted">لا توجد ارتباطات فعلية.</p></DemoCard>}/>}
    {pattern==="form" && <FormLayout onSubmit={e=>{e.preventDefault();if(name.trim())setNotice("تم التحقق من النموذج؛ لا حفظ فعلي.")}} actions={<><Button type="button" variant="secondary" onClick={()=>{setName("");setOption("");setReference("");setNotice("")}}>إعادة ضبط</Button><Button type="submit" disabled={!name.trim()}>حفظ تجريبي</Button></>}><FormSection title="البيانات الأساسية"><Field label="الاسم" value={name} onChange={e=>setName(e.target.value)} required/><SelectMenu label="النوع" field value={option} options={["الأول","الثاني"]} onChange={setOption}/></FormSection><FormSection title="بيانات إضافية"><Field label="مرجع توضيحي" placeholder="اختياري" value={reference} onChange={e=>setReference(e.target.value)}/></FormSection></FormLayout>}
    {pattern==="settings" && <SettingsLayout navigation={<div className="arc-stack">{settings.map(item=><Button key={item} variant={setting===item?"default":"secondary"} aria-pressed={setting===item} onClick={()=>setSetting(item)}>{item}</Button>)}</div>}><DemoCard title={setting}><Field key={setting} label={"قيمة "+setting} placeholder="قيمة توضيحية"/><Button onClick={()=>setNotice("تمت معاينة الإجراء فقط.")}>تطبيق تجريبي</Button></DemoCard></SettingsLayout>}
    {pattern==="studio" && <StudioLayout tools={<><CardHeader title="العناصر"/><div className="arc-stack">{["عنوان","نص","حقل"].map(item=><Button key={item} variant={option===item?"default":"secondary"} onClick={()=>{setOption(item);setName(item)}}>{item}</Button>)}</div></>} canvas={<><CardHeader title="المعاينة"/>{option==="حقل"?<Field label={name||"حقل"}/>:option?<div className="arc-canvas-element">{option==="عنوان"?<h3>{name}</h3>:<p>{name}</p>}</div>:<EmptyState kind="selection" title="اختر عنصراً للمعاينة"/>}</>} properties={<><CardHeader title="الخصائص"/>{option?<Field label="النص" value={name} onChange={e=>setName(e.target.value)}/>:<p className="arc-muted">لا يوجد عنصر محدد</p>}</>}/>}
    {pattern==="wizard" && <WizardLayout steps={steps} current={step} actions={<><Button variant="secondary" disabled={step===0} onClick={()=>setStep(s=>s-1)}>السابق</Button><Button disabled={step===0&&!name.trim()||step===1&&!option} onClick={()=>step<2?setStep(s=>s+1):setNotice("اكتملت المعاينة دون حفظ.")}>{step===2?"إنهاء":"التالي"}</Button></>}>{step===0?<Field label="الاسم" value={name} onChange={e=>setName(e.target.value)} required/>:step===1?<SelectMenu label="الخيار" field value={option} options={["الأول","الثاني"]} onChange={setOption}/>:<DetailGrid items={[{label:"الاسم",value:name},{label:"الخيار",value:option}]}/>}</WizardLayout>}
  </div>
}
