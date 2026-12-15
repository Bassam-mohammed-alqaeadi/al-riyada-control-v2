"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/form-controls"
import { SurfaceCard, CardHeader } from "@/components/shared/surface-card"
import { PageLayout, SettingsLayout } from "@/components/patterns/page-layouts"
import { ResultNotice } from "@/components/shared/result-notice"
import { ConfirmModal } from "@/components/shared/modal"
import { usePreferences,updatePreferences,resetPreferences } from "@/lib/preferences/store"
import { RECENT_SEARCH_KEY } from "@/lib/recent-searches"
import { defaultTimeZone,locales } from "@/lib/localization"
import type { Preferences } from "@/lib/preferences/definition"
const groups=["المظهر","اللغة","مساحة العمل","الحركة","البحث","الحساب"] as const
function Choices<T extends string>({label,value,items,onChange}:{label:string;value:T;items:readonly {value:T;label:string}[];onChange:(v:T)=>void}){
 return <fieldset className="pref-field"><legend>{label}</legend><div className="pref-options">{items.map(item=><Button key={item.value} type="button" variant={item.value===value?"default":"secondary"} aria-pressed={item.value===value} onClick={()=>onChange(item.value)}>{item.label}</Button>)}</div></fieldset>
}
export function PreferencesView(){
 const p=usePreferences()
 const [group,setGroup]=useState<typeof groups[number]>("المظهر")
 const [notice,setNotice]=useState<{tone:"success"|"error";message:string}|null>(null)
 const [reset,setReset]=useState(false)
 function change(patch:Partial<Preferences>){const ok=updatePreferences(patch);setNotice({tone:ok?"success":"error",message:ok?"تم حفظ التفضيلات على هذا الجهاز.":"تم تطبيق التفضيلات مؤقتاً؛ تعذر التخزين المحلي."})}
 function clear(){try{window.localStorage.removeItem(RECENT_SEARCH_KEY);setNotice({tone:"success",message:"تم مسح سجل البحث."})}catch{setNotice({tone:"error",message:"تعذر مسح التخزين المحلي."})}}
 return <PageLayout title="الإعدادات الشخصية" description="تفضيلات جهازك الحالي؛ لا تغير إعدادات الشركة أو حسابات المستخدمين." context="حساب المستخدم" actions={<Button variant="secondary" onClick={()=>setReset(true)}>استعادة الافتراضيات</Button>}>
 {notice&&<ResultNotice {...notice} onDismiss={()=>setNotice(null)}/>}
 <SettingsLayout navigation={<div className="arc-stack">{groups.map(item=><Button key={item} variant={group===item?"default":"secondary"} aria-pressed={group===item} onClick={()=>setGroup(item)}>{item}</Button>)}</div>}>
 <SurfaceCard className="workspace-panel arc-stack"><CardHeader title={group}/>
 {group==="المظهر"&&<Choices label="مظهر الواجهة" value={p.theme} items={[{value:"light",label:"فاتح"},{value:"dark",label:"داكن"},{value:"system",label:"حسب الجهاز"}]} onChange={theme=>change({theme})}/>}
 {group==="اللغة"&&<><p>لغة الواجهة الحالية: {locales.ar.label}</p><p className="arc-muted">English — غير متاحة حتى اكتمال ترجمة الشاشات ودعم الاتجاه.</p><p>المنطقة الزمنية الافتراضية: <bdi>{defaultTimeZone}</bdi></p><p className="arc-muted">التقويم الميلادي والأرقام اللاتينية؛ تغيير التنسيقات الشخصية مؤجل إلى حين وجود شاشات أعمال تستخدمها.</p></>}
 {group==="مساحة العمل"&&<><Choices label="الكثافة" value={p.density} items={[{value:"compact",label:"مضغوطة"},{value:"comfortable",label:"مريحة"}]} onChange={density=>change({density})}/><label className="pref-check"><Checkbox checked={p.sidebarCollapsed} onChange={e=>change({sidebarCollapsed:e.target.checked})}/>طي القائمة على سطح المكتب</label><p className="arc-muted">تفضيلات الجداول والصفحة الافتراضية ستضاف عند ربط السجلات الفعلية.</p></>}
 {group==="الحركة"&&<><Choices label="التأثيرات" value={p.motion} items={[{value:"system",label:"حسب الجهاز"},{value:"reduced",label:"تقليل الحركة"}]} onChange={motion=>change({motion})}/><p className="arc-muted">نحترم تقليل الحركة في نظام التشغيل دائماً.</p></>}
 {group==="البحث"&&<><label className="pref-check"><Checkbox checked={p.searchHistory} onChange={e=>change({searchHistory:e.target.checked})}/>حفظ سجل البحث (تعطيله يمسح السجل)</label><label className="pref-check"><Checkbox checked={p.searchSuggestions} onChange={e=>change({searchSuggestions:e.target.checked})}/>عرض اقتراحات الوصول عند خلو الحقل</label><Button variant="secondary" onClick={clear}>مسح سجل البحث</Button><p className="arc-muted">تُحفظ مسارات الصفحات فقط، دون نصوص البحث أو بيانات العملاء.</p></>}
 {group==="الحساب"&&<ResultNotice tone="info" message="الملف الشخصي والأمان والإشعارات ومزامنة التفضيلات تتطلب المصادقة وخدماتها الفعلية."/>}
 </SurfaceCard></SettingsLayout>
 <ConfirmModal open={reset} title="استعادة التفضيلات الافتراضية" confirmLabel="استعادة" onClose={()=>setReset(false)} onSubmit={e=>{e.preventDefault();const ok=resetPreferences();setReset(false);setNotice({tone:ok?"success":"error",message:ok?"تمت استعادة التفضيلات. سجل البحث مستقل.":"استعيدت مؤقتاً؛ تعذر الحفظ."})}}>ستعاد تفضيلات العرض والبحث إلى القيم الافتراضية، دون تغيير بيانات الشركة.</ConfirmModal>
 </PageLayout>
}
