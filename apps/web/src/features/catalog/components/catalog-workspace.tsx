"use client"

import { useEffect,useRef,useState,type FormEvent } from "react"
import Link from "next/link"
import { Plus, Package, LayoutGrid, List, SlidersHorizontal, Search, ArrowUpLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { SurfaceCard,CardHeader } from "@/components/shared/surface-card"
import { DataTable,TableFooter } from "@/components/shared/data-table"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { ResultNotice } from "@/components/shared/result-notice"
import { formatDate } from "@/lib/format"
import { getIdentity,mutateIdentity,uploadIdentity,deleteIdentity,messageFor,profileIsValid,IdentityError,SESSION_EXPIRED_EVENT,type IdentityProfile } from "@/features/identity/api"
import { MEDIA_PER_ITEM,filterItems,kindLabels,mediaKindFor,mediaLimits,statusLabels,validExternalUrl,validateDraft,validateType,type AttributeValue,type CatalogDraft,type CatalogField,type CatalogFilters,type CatalogItem,type CatalogKind,type CatalogMedia,type CatalogStatus,type CatalogType,type MediaKind } from "../model"
import { MediaManager } from "./media-manager"
import "./catalog-workspace.css"

type Notice={tone:"success"|"error"|"info";message:string}
type Store={types:CatalogType[];items:CatalogItem[]}
type Loaded=Store&{page:number;lastPage:number;total:number;currency:string}
type Remote={key:string;data?:Loaded;error?:string}
type Editor={kind:"type"}|{kind:"item";item?:CatalogItem}|{kind:"details";item:CatalogItem}
type MediaState={itemId:string;token:number;list:CatalogMedia[];error?:string}
type TypeDraft={key:string;name:string;fields:CatalogField[]}
type EditorActions={
 close:()=>void
 saveType:(data:TypeDraft,password:string)=>Promise<void>
 saveItem:(draft:CatalogDraft,password:string,existing?:CatalogItem)=>Promise<void>
 upload:(itemId:string,files:File[],password:string)=>void
 link:(itemId:string,url:string,mediaKind:MediaKind,title:string,password:string)=>void
 move:(itemId:string,index:number,direction:-1|1,password:string)=>void
 remove:(itemId:string,media:CatalogMedia,password:string)=>void
 reloadMedia:()=>void
}
const emptyStore:Store={types:[],items:[]}
const defaultFilters:CatalogFilters={q:"",status:"",sort:"newest"}
const tone=(s:CatalogStatus)=>s==="published"?"blue":s==="ready"?"green":s==="archived"?"neutral":"amber"
const price=(r:CatalogItem)=>r.price_mode==="quote"?"طلب عرض سعر":(r.amount??"—")+" "+r.currency_code
const valueLabel=(value:AttributeValue|undefined,f:CatalogField)=>value==null?"—":typeof value==="boolean"?(value?"نعم":"لا"):f.kind==="select"?f.options?.find(o=>o.value===value)?.label??String(value):String(value)
const failure=(e:unknown)=>e instanceof IdentityError?messageFor(e):e instanceof Error?e.message:messageFor(e)
const publishedLabel=(r:CatalogItem)=>r.status!=="published"?"غير منشور":r.published_at&&!Number.isNaN(Date.parse(r.published_at))?"نُشر في "+formatDate(r.published_at,{dateStyle:"medium"}):"منشور"

export function CatalogWorkspace({initialKind,pilot}:{initialKind:"product"|"service";pilot:boolean}){
 const [kind,setKind]=useState<CatalogKind>(initialKind)
 return <div className="arc-stack catalog-workspace">
  {initialKind==="service"&&<div className="catalog-switch" aria-label="نوع الكتالوج">{(["service","bundle"] as const).map(k=><Button key={k} variant={kind===k?"default":"outline"} aria-pressed={kind===k} onClick={()=>setKind(k)}>{kindLabels[k]}</Button>)}</div>}
  {kind==="bundle"&&<ResultNotice tone="info" message="الباقة هنا سجل عرض مستقل. ربط الخدمات المكوّنة لها وكمياتها سيأتي مع قواعد الباقات؛ لا بيع أو حجز حالياً."/>}
  {pilot?<PilotCatalog key={kind} kind={kind}/>:<PreviewCatalog key={kind} kind={kind}/>}
 </div>
}
function PilotCatalog({kind}:{kind:CatalogKind}){
 const [session,setSession]=useState<{state:"loading"|"guest"|"error"|"ready";profile?:IdentityProfile;message?:string}>({state:"loading"})
 const [attempt,setAttempt]=useState(0)
 useEffect(()=>{
  const c=new AbortController()
  getIdentity<IdentityProfile>("auth/me",undefined,c.signal).then(({data})=>{
   if(c.signal.aborted)return
   if(!profileIsValid(data))throw new IdentityError(502)
   setSession({state:"ready",profile:data})
  }).catch(e=>{if(!c.signal.aborted)setSession({state:e instanceof IdentityError&&e.status===401?"guest":"error",message:messageFor(e)})})
  return()=>c.abort()
 },[attempt])
 useEffect(()=>{
  const expire=()=>setSession({state:"guest"})
  window.addEventListener(SESSION_EXPIRED_EVENT,expire)
  return()=>window.removeEventListener(SESSION_EXPIRED_EVENT,expire)
 },[])
 if(session.state==="loading")return <SurfaceCard className="workspace-panel"><p role="status">جاري التحقق من الجلسة…</p></SurfaceCard>
 if(session.state==="guest")return <EmptyState kind="forbidden" title="سجل الدخول إلى التجربة المحلية" action={<Link className="admin-text-link" href="/identity">تسجيل الدخول <ArrowUpLeft size={16}/></Link>}/>
 if(session.state==="error")return <SurfaceCard className="workspace-panel arc-stack"><ResultNotice tone="error" message={session.message??"تعذر التحقق"}/><Button onClick={()=>{setSession({state:"loading"});setAttempt(a=>a+1)}}>إعادة المحاولة</Button></SurfaceCard>
 const profile=session.profile
 if(!profile||profile.must_change_password||!profile.permissions.includes("catalog.read"))return <EmptyState kind="forbidden" description="يلزم حساب مخول بإدارة الكتالوج. غيّر كلمة المرور المؤقتة أولاً إن وجدت." action={<Link href="/identity" className="admin-text-link">إدارة الحساب</Link>}/>
 return <CatalogPanel key={profile.id+":"+kind} kind={kind} remote canEdit={profile.permissions.includes("catalog.manage")} requiresPassword={profile.is_owner}/>
}
function PreviewCatalog({kind}:{kind:CatalogKind}){
 return <CatalogPanel kind={kind} remote={false} canEdit requiresPassword={false}/>
}

function CatalogPanel({kind,remote,canEdit,requiresPassword}:{kind:CatalogKind;remote:boolean;canEdit:boolean;requiresPassword:boolean}){
 const [local,setLocal]=useState<Store>(emptyStore)
 const [localMedia,setLocalMedia]=useState<Record<string,CatalogMedia[]>>({})
 const [filters,setFilters]=useState<CatalogFilters>(defaultFilters)
 const [search,setSearch]=useState("")
 const [page,setPage]=useState(1)
 const [refresh,setRefresh]=useState(0)
 const [result,setResult]=useState<Remote|null>(null)
 const [view,setView]=useState<"table"|"cards">("table")
 const [editor,setEditor]=useState<Editor|null>(null)
 const [notice,setNotice]=useState<Notice|null>(null)
 const [busy,setBusy]=useState(false)
 const [mediaState,setMediaState]=useState<MediaState|null>(null)
 const [mediaReload,setMediaReload]=useState(0)
 const [mediaReset,setMediaReset]=useState(0)
 const editorRef=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(editor){editorRef.current?.scrollIntoView({block:"start",behavior:"auto"});editorRef.current?.focus({preventScroll:true})}
 },[editor])
 const requestKey=JSON.stringify([kind,page,filters,refresh])
 useEffect(()=>{
  if(!remote)return
  const c=new AbortController()
  Promise.all([getIdentity<CatalogType[]>("catalog/"+kind+"/types",undefined,c.signal),getIdentity<CatalogItem[]>("catalog/"+kind+"/items",page,c.signal,filters)]).then(([types,items])=>{
   if(c.signal.aborted)return
   if(!Array.isArray(types.data)||!Array.isArray(items.data)||!items.meta||typeof items.meta.currency_code!=="string"||! /^[A-Z]{3}$/.test(items.meta.currency_code))throw new IdentityError(502)
   setResult({key:requestKey,data:{types:types.data,items:items.data,page:items.meta.page,lastPage:items.meta.last_page,total:items.meta.total,currency:items.meta.currency_code}})
  }).catch(e=>{if(!c.signal.aborted)setResult({key:requestKey,error:messageFor(e)})})
  return()=>c.abort()
 },[remote,kind,page,filters,requestKey])
 const editingItemId=editor&&"item" in editor?editor.item?.id:undefined
 useEffect(()=>{
  if(!remote||!editingItemId)return
  const c=new AbortController()
  getIdentity<CatalogMedia[]>("catalog/"+kind+"/items/"+editingItemId+"/media",undefined,c.signal).then(({data})=>{
   if(c.signal.aborted)return
   if(!Array.isArray(data))throw new IdentityError(502)
   setMediaState({itemId:editingItemId,token:mediaReload,list:data})
  }).catch(e=>{if(!c.signal.aborted)setMediaState({itemId:editingItemId,token:mediaReload,list:[],error:messageFor(e)})})
  return()=>c.abort()
 },[remote,kind,editingItemId,mediaReload])
 const matched=filterItems(local.items,filters)
 const loaded:Loaded|undefined=remote?(result?.key===requestKey?result.data:undefined):{types:local.types,items:matched.slice((page-1)*20,page*20),page,lastPage:Math.max(1,Math.ceil(matched.length/20)),total:matched.length,currency:"YER"}
 const error=remote&&result?.key===requestKey?result.error:undefined
 // Loading is derived from the last resolved response, so no state is set synchronously inside the effect.
 const loadedMedia=mediaState&&mediaState.itemId===editingItemId&&mediaState.token===mediaReload?mediaState:null
 const media:CatalogMedia[]=!editingItemId?[]:remote?(loadedMedia?loadedMedia.list:[]):(localMedia[editingItemId]??[])
 const mediaLoading=remote&&!!editingItemId&&!loadedMedia
 const mediaError=loadedMedia?.error
 const mediaCount=(r:CatalogItem)=>remote?r.media_count:(localMedia[r.id]?.length??0)
 const confirm=(password:string)=>requiresPassword?{current_password:password}:{}
 function close(){setEditor(null)}
 function update(){setRefresh(n=>n+1)}
 function success(message:string){setNotice({tone:"success",message});close();update()}
 function currentMedia(itemId:string){return remote?(mediaState&&mediaState.itemId===itemId?mediaState.list:[]):(localMedia[itemId]??[])}
 function commitMedia(itemId:string,next:CatalogMedia[]){
  if(remote)setMediaState(old=>old&&old.itemId===itemId?{...old,list:next,error:undefined}:old)
  else setLocalMedia(old=>({...old,[itemId]:next}))
 }
 function requirePassword(password:string){
  if(requiresPassword&&!password){setNotice({tone:"error",message:"أدخل كلمة مرور المالك لتأكيد العملية."});return false}
  return true
 }
 async function saveType(data:TypeDraft,password:string){
  if(busy||!loaded)return
  setBusy(true);setNotice(null)
  try{
   const issue=validateType(data.key,data.name,data.fields);if(issue)throw new Error(issue)
   if(loaded.types.length>=100)throw new Error("تم بلوغ الحد الحالي للأنواع.")
   if(loaded.types.some(t=>t.key===data.key))throw new Error("مفتاح النوع مستخدم مسبقاً.")
   if(remote)await mutateIdentity("catalog/"+kind+"/types","POST",{...data,...confirm(password)})
   else setLocal(old=>({...old,types:[...old.types,{...data,id:crypto.randomUUID(),version:1}]}))
   success(remote?"تم حفظ النوع في قاعدة التجربة.":"تم إنشاء النوع داخل المعاينة المؤقتة.")
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 async function saveItem(draft:CatalogDraft,password:string,existing?:CatalogItem){
  if(busy||!loaded)return
  setBusy(true);setNotice(null)
  try{
   const t=loaded.types.find(t=>t.id===draft.type_id);if(!t)throw new Error("اختر نوعاً صالحاً.")
   const issue=validateDraft(draft,t);if(issue)throw new Error(issue)
   if(remote)await mutateIdentity("catalog/"+kind+"/items"+(existing?"/"+existing.id:""),existing?"PATCH":"POST",{...draft,...(existing?{revision:existing.revision}:{}),...confirm(password)})
   else{
    if(local.items.some(r=>r.code.toUpperCase()===draft.code.toUpperCase()&&r.id!==existing?.id))throw new Error("الرمز مستخدم مسبقاً.")
    const item:CatalogItem={...draft,code:draft.code.toUpperCase(),id:existing?.id??crypto.randomUUID(),revision:(existing?.revision??0)+1,currency_code:existing?.currency_code??loaded.currency,published_at:draft.status==="published"?new Date().toISOString():null,published_by:null,media_count:existing?.media_count??0}
    setLocal(old=>({...old,items:[item,...old.items.filter(r=>r.id!==item.id)]}))
   }
   success(remote?"تم حفظ السجل في قاعدة التجربة.":"تم حفظ السجل داخل المعاينة المؤقتة.")
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 async function uploadMedia(itemId:string,files:File[],password:string){
  if(busy||!requirePassword(password))return
  setBusy(true);setNotice(null)
  try{
   let next=currentMedia(itemId)
   if(next.length+files.length>MEDIA_PER_ITEM)throw new Error("الحد الأقصى "+MEDIA_PER_ITEM+" وسائط لكل سجل.")
   for(const file of files){
    const mediaKind=mediaKindFor(file.type)
    if(!mediaKind)throw new Error("نوع الملف غير مدعوم: "+file.name)
    if(file.size>mediaLimits[mediaKind].megabytes*1024*1024)throw new Error("حجم "+file.name+" يتجاوز "+mediaLimits[mediaKind].megabytes+" م.ب.")
    if(remote){
     const form=new FormData()
     form.set("media_kind",mediaKind)
     form.set("file",file)
     if(requiresPassword)form.set("current_password",password)
     const {data}=await uploadIdentity<CatalogMedia>("catalog/"+kind+"/items/"+itemId+"/media",form)
     if(!data||typeof data.id!=="string"||typeof data.url!=="string")throw new IdentityError(502)
     next=[...next,data]
    }else{
     next=[...next,{id:crypto.randomUUID(),item_id:itemId,media_kind:mediaKind,source:"upload",url:URL.createObjectURL(file),mime_type:file.type,size_bytes:file.size,title:null,title_en:null,sort_order:next.length+1}]
    }
    commitMedia(itemId,next)
   }
   setNotice({tone:"success",message:remote?"تم رفع الوسائط وحفظها.":"أضيفت الوسائط إلى المعاينة المؤقتة."})
   update()
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 async function linkMedia(itemId:string,url:string,mediaKind:MediaKind,title:string,password:string){
  if(busy||!requirePassword(password))return
  setBusy(true);setNotice(null)
  try{
   if(!validExternalUrl(url))throw new Error("أدخل رابطاً خارجياً صحيحاً يبدأ بـ https:// دون اسم مستخدم أو كلمة مرور.")
   const next=currentMedia(itemId)
   if(next.length>=MEDIA_PER_ITEM)throw new Error("الحد الأقصى "+MEDIA_PER_ITEM+" وسائط لكل سجل.")
   let added:CatalogMedia
   if(remote){
    const {data}=await mutateIdentity<CatalogMedia>("catalog/"+kind+"/items/"+itemId+"/media/links","POST",{media_kind:mediaKind,url,title:title||null,...confirm(password)})
    if(!data||typeof data.id!=="string"||typeof data.url!=="string")throw new IdentityError(502)
    added=data
   }else{
    added={id:crypto.randomUUID(),item_id:itemId,media_kind:mediaKind,source:"external",url,mime_type:null,size_bytes:null,title:title||null,title_en:null,sort_order:next.length+1}
   }
   commitMedia(itemId,[...next,added])
   setMediaReset(n=>n+1)
   setNotice({tone:"success",message:remote?"تم حفظ الرابط الخارجي.":"أضيف الرابط إلى المعاينة المؤقتة."})
   update()
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 async function moveMedia(itemId:string,index:number,direction:-1|1,password:string){
  if(busy||!requirePassword(password))return
  const list=currentMedia(itemId)
  const target=index+direction
  if(target<0||target>=list.length)return
  setBusy(true);setNotice(null)
  try{
   const moved=list[index],displaced=list[target]
   const next=list.map(entry=>entry.id===moved.id?{...moved,sort_order:displaced.sort_order}:entry.id===displaced.id?{...displaced,sort_order:moved.sort_order}:entry)
   if(remote){
    for(const entry of [moved,displaced])await mutateIdentity("catalog/"+kind+"/items/"+itemId+"/media/"+entry.id,"PATCH",{title:entry.title,title_en:entry.title_en,sort_order:entry.id===moved.id?displaced.sort_order:moved.sort_order,...confirm(password)})
   }
   commitMedia(itemId,next)
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 async function removeMedia(itemId:string,entry:CatalogMedia,password:string){
  if(busy||!requirePassword(password))return
  setBusy(true);setNotice(null)
  try{
   if(remote)await deleteIdentity("catalog/"+kind+"/items/"+itemId+"/media/"+entry.id,requiresPassword?{current_password:password}:undefined)
   else if(entry.source==="upload")URL.revokeObjectURL(entry.url)
   commitMedia(itemId,currentMedia(itemId).filter(m=>m.id!==entry.id))
   setNotice({tone:"success",message:remote?"تم حذف الوسيط.":"حُذف الوسيط من المعاينة المؤقتة."})
   update()
  }catch(e){setNotice({tone:"error",message:failure(e)})}
  finally{setBusy(false)}
 }
 function filter(next:CatalogFilters){setFilters(next);setPage(1);close()}
 function start(){setEditor(loaded?.types.length?{kind:"item"}:{kind:"type"})}
 const actions:EditorActions={close,saveType,saveItem,upload:uploadMedia,link:linkMedia,move:moveMedia,remove:removeMedia,reloadMedia:()=>setMediaReload(n=>n+1)}
 return <div className="arc-stack">
  <ResultNotice tone="info" message={remote?"بيانات قاعدة التجربة المعزولة. الحالة «منشور» تسجل اعتماد النشر، ويظهر السجل للزوار عند إطلاق الموقع العام.":"معاينة تفاعلية مؤقتة تبدأ دون سجلات. يمكنك إنشاء أنواع وسجلات وتجربة النماذج والوسائط؛ تزول عند مغادرة القسم أو تبديل نوع الكتالوج ولا ترسل إلى الخادم."}/>
  {notice&&<ResultNotice {...notice} onDismiss={()=>setNotice(null)}/>}
  <div className="catalog-summary">
   <SurfaceCard className="workspace-panel"><small>السجلات المطابقة</small><strong>{loaded?.total??"—"}</strong></SurfaceCard>
   <SurfaceCard className="workspace-panel"><small>الأنواع المعرفة</small><strong>{loaded?.types.length??"—"}</strong></SurfaceCard>
   <SurfaceCard className="workspace-panel"><small>عملة السجلات الجديدة</small><strong>{loaded?.currency??"—"}</strong></SurfaceCard>
  </div>
  <SurfaceCard className="workspace-panel arc-stack">
   <CardHeader title={"كتالوج "+kindLabels[kind]} description="إدارة السجلات والأنواع والخصائص والتسعير والوسائط والنشر." actions={canEdit&&loaded?<div className="catalog-actions"><Button disabled={busy} onClick={()=>setEditor({kind:"type"})} variant="outline"><SlidersHorizontal size={16}/>نوع جديد</Button><Button disabled={busy} onClick={start}><Plus size={16}/>إضافة سجل</Button></div>:undefined}/>
   <form className="catalog-toolbar" onSubmit={e=>{e.preventDefault();filter({...filters,q:search})}}>
    <Field label="البحث" value={search} maxLength={100} onChange={e=>setSearch(e.target.value)} placeholder="الاسم، الرمز، التصنيف"/>
    <label className="ui-field">الحالة<select value={filters.status} disabled={busy} onChange={e=>filter({...filters,status:e.target.value as CatalogFilters["status"]})}><option value="">كل الحالات</option>{Object.entries(statusLabels).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label>
    <label className="ui-field">الترتيب<select value={filters.sort} disabled={busy} onChange={e=>filter({...filters,sort:e.target.value as CatalogFilters["sort"]})}><option value="newest">الأحدث</option><option value="name">الاسم</option><option value="code">الرمز</option></select></label>
    <div className="catalog-actions"><Button type="submit" disabled={busy}><Search size={16}/>بحث</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>{setSearch("");filter(defaultFilters)}}>مسح</Button><Button type="button" size="icon" variant={view==="table"?"default":"outline"} aria-label="عرض جدول" aria-pressed={view==="table"} onClick={()=>setView("table")}><List size={16}/></Button><Button type="button" size="icon" variant={view==="cards"?"default":"outline"} aria-label="عرض بطاقات" aria-pressed={view==="cards"} onClick={()=>setView("cards")}><LayoutGrid size={16}/></Button>{remote&&<Button type="button" variant="ghost" disabled={busy} onClick={()=>{close();update()}}>تحديث</Button>}</div>
   </form>
   {error?<div className="arc-stack"><ResultNotice tone="error" message={error}/><Button onClick={update}>إعادة المحاولة</Button></div>:!loaded?<p role="status">جاري تحميل الكتالوج…</p>:loaded.items.length===0?<EmptyState kind={filters.q||filters.status?"search":"empty"} title={filters.q||filters.status?undefined:"لا توجد سجلات بعد"} description={filters.q||filters.status?undefined:"ابدأ بتعريف نوع وخصائصه، ثم أضف أول سجل."} action={canEdit&&!filters.q&&!filters.status?<Button onClick={start} disabled={busy}><Plus size={16}/>البدء</Button>:undefined}/>:view==="table"?<DataTable label={kindLabels[kind]}><thead><tr><th>الاسم والرمز</th><th>النوع</th><th>التصنيف</th><th>السعر</th><th>الوسائط</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{loaded.items.map(r=><tr key={r.id}><td><strong>{r.name}</strong><small className="block" dir="ltr">{r.code}</small></td><td>{loaded.types.find(t=>t.id===r.type_id)?.name??"—"}</td><td>{r.category??"—"}</td><td>{price(r)}</td><td>{mediaCount(r)}</td><td><StatusBadge label={statusLabels[r.status]} tone={tone(r.status)}/></td><td><div className="catalog-actions"><Button size="sm" variant="outline" disabled={busy} onClick={()=>setEditor({kind:"details",item:r})}>عرض</Button>{canEdit&&<Button size="sm" variant="ghost" disabled={busy} onClick={()=>setEditor({kind:"item",item:r})}>تعديل</Button>}</div></td></tr>)}</tbody></DataTable>:<div className="catalog-cards">{loaded.items.map(r=><SurfaceCard key={r.id} className="catalog-record arc-stack"><div className="catalog-record-icon"><Package size={24}/><StatusBadge label={statusLabels[r.status]} tone={tone(r.status)}/></div><h3>{r.name}</h3><small dir="ltr">{r.code}</small><p>{r.category??"بدون تصنيف"}</p><strong>{price(r)}</strong><small>عدد الوسائط: {mediaCount(r)}</small><div className="catalog-actions"><Button variant="outline" disabled={busy} onClick={()=>setEditor({kind:"details",item:r})}>التفاصيل</Button>{canEdit&&<Button variant="ghost" disabled={busy} onClick={()=>setEditor({kind:"item",item:r})}>تعديل</Button>}</div></SurfaceCard>)}</div>}
   {loaded&&<TableFooter summary={"الصفحة "+loaded.page+" من "+loaded.lastPage+" · "+loaded.total+" سجل"} pagination={<><Button size="sm" variant="outline" disabled={page<=1||busy} onClick={()=>{close();setPage(p=>p-1)}}>السابق</Button><Button size="sm" variant="outline" disabled={page>=loaded.lastPage||page>=10000||busy} onClick={()=>{close();setPage(p=>p+1)}}>التالي</Button></>}/>}
  </SurfaceCard>
  {loaded&&<SurfaceCard className="workspace-panel arc-stack"><CardHeader title="أنواع السجلات" description="كل سجل مرتبط بتعريف ثابت الإصدار، ولا تتغير خصائصه بصمت."/><div className="catalog-types">{loaded.types.map(t=><div key={t.id}><strong>{t.name}</strong><small dir="ltr">{t.key} · v{t.version}</small><details><summary>{t.fields.length} حقل مخصص</summary>{t.fields.map(f=><p key={f.key} className="catalog-muted">{f.label} · {({text:"نص",integer:"عدد صحيح",boolean:"نعم / لا",select:"اختيار"})[f.kind]}{f.required?" · مطلوب":""}</p>)}</details></div>)}</div>{!loaded.types.length&&<p className="catalog-muted">لم يتم إنشاء أي نوع.</p>}</SurfaceCard>}
  {editor&&loaded&&<div ref={editorRef} tabIndex={-1} className="catalog-editor" key={editor.kind+("item" in editor?(editor.item?.id??"new"):"new")}>
   <CatalogEditor editor={editor} types={loaded.types} currency={loaded.currency} busy={busy} remote={remote} canEdit={canEdit} requiresPassword={requiresPassword} media={media} mediaLoading={mediaLoading} mediaError={mediaError} mediaReset={mediaReset} actions={actions}/>
  </div>}
 </div>
}

function CatalogEditor({editor,types,currency,busy,remote,canEdit,requiresPassword,media,mediaLoading,mediaError,mediaReset,actions}:{editor:Editor;types:CatalogType[];currency:string;busy:boolean;remote:boolean;canEdit:boolean;requiresPassword:boolean;media:CatalogMedia[];mediaLoading:boolean;mediaError?:string;mediaReset:number;actions:EditorActions}){
 // One owner confirmation per open editor; it is discarded when the editor closes.
 const [password,setPassword]=useState("")
 const item=editor.kind==="type"?undefined:editor.item
 const manager=(<MediaManager media={media} loading={mediaLoading} error={mediaError} canEdit={canEdit&&editor.kind==="item"} busy={busy} resetToken={mediaReset} onUpload={files=>{if(item)actions.upload(item.id,files,password)}} onLink={(url,mediaKind,title)=>{if(item)actions.link(item.id,url,mediaKind,title,password)}} onMove={(index,direction)=>{if(item)actions.move(item.id,index,direction,password)}} onRemove={entry=>{if(item)actions.remove(item.id,entry,password)}} onReload={actions.reloadMedia}/>)
 return <SurfaceCard className="workspace-panel arc-stack">
  <CardHeader title={editor.kind==="type"?"تعريف نوع جديد":editor.kind==="details"?"تفاصيل السجل":editor.item?"تعديل السجل":"إضافة سجل"} actions={<Button variant="outline" disabled={busy} onClick={actions.close}>إغلاق</Button>}/>
  {remote&&requiresPassword&&<Field label="كلمة مرور المالك الحالية" description="تؤكد بها كل حفظ أو تعديل وسائط في هذا النموذج." type="password" value={password} maxLength={72} autoComplete="current-password" onChange={e=>setPassword(e.target.value)}/>}
  {remote&&!requiresPassword&&canEdit&&<p className="catalog-muted">تدير الكتالوج بصلاحية مفوضة؛ لا يلزم تأكيد كلمة المرور.</p>}
  {editor.kind==="type"?<TypeEditor busy={busy} onSave={data=>actions.saveType(data,password)}/>
   :editor.kind==="details"?<><ItemDetails item={editor.item} type={types.find(t=>t.id===editor.item.type_id)}/>{manager}</>
   :<><ItemEditor item={editor.item} types={types} busy={busy} currency={currency} onSave={draft=>actions.saveItem(draft,password,editor.item)}/>{editor.item?manager:<p className="catalog-muted">احفظ السجل أولاً، ثم أضف الصور والفيديو والملفات.</p>}</>}
 </SurfaceCard>
}

function TypeEditor({busy,onSave}:{busy:boolean;onSave:(data:TypeDraft)=>Promise<void>}){
 const [fields,setFields]=useState<(CatalogField&{rowId:string;optionText:string})[]>([])
 function edit(id:string,patch:Partial<CatalogField&{optionText:string}>){setFields(old=>old.map(f=>f.rowId===id?{...f,...patch}:f))}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,d=new FormData(form)
  await onSave({name:String(d.get("name")??""),key:String(d.get("key")??""),fields:fields.map(f=>({key:f.key,label:f.label,kind:f.kind,required:f.required,...(f.kind==="select"?{options:f.optionText.split("\n").map(s=>s.trim()).filter(Boolean).map((label,i)=>({value:"option_"+(i+1),label}))}:{})}))})
 }
 return <form className="catalog-form" onSubmit={submit}><fieldset disabled={busy} className="arc-stack"><div className="catalog-form-grid"><Field name="name" label="اسم النوع" required maxLength={160}/><Field name="key" label="المفتاح الثابت" required pattern="[a-z][a-z0-9_]{0,63}" maxLength={64} dir="ltr"/></div><div className="catalog-actions"><strong>الخصائص المخصصة</strong><Button type="button" variant="outline" disabled={fields.length>=20} onClick={()=>setFields(old=>[...old,{rowId:crypto.randomUUID(),key:"",label:"",kind:"text",required:false,optionText:""}])}><Plus size={16}/>إضافة حقل</Button></div>{fields.map((f,i)=><div key={f.rowId} className="catalog-field-row arc-stack"><div className="catalog-actions"><strong>الحقل {i+1}</strong><Button type="button" variant="destructive" onClick={()=>setFields(old=>old.filter(x=>x.rowId!==f.rowId))}>إزالة</Button></div><div className="catalog-form-grid"><Field label="الاسم" value={f.label} required maxLength={160} onChange={e=>edit(f.rowId,{label:e.target.value})}/><Field label="المفتاح" value={f.key} required pattern="[a-z][a-z0-9_]{0,63}" maxLength={64} dir="ltr" onChange={e=>edit(f.rowId,{key:e.target.value})}/><label className="ui-field">نوع القيمة<select value={f.kind} onChange={e=>edit(f.rowId,{kind:e.target.value as CatalogField["kind"]})}><option value="text">نص</option><option value="integer">عدد صحيح</option><option value="boolean">نعم / لا</option><option value="select">اختيار</option></select></label><label className="catalog-check"><input type="checkbox" checked={f.required} onChange={e=>edit(f.rowId,{required:e.target.checked})}/>حقل مطلوب</label></div>{f.kind==="select"&&<label className="ui-field">الخيارات (خيار في كل سطر)<textarea value={f.optionText} required maxLength={4800} onChange={e=>edit(f.rowId,{optionText:e.target.value})}/></label>}</div>)}<p className="catalog-muted">التعريف يصبح ثابتاً بعد الحفظ. لا يوجد تعديل أو حذف للنوع في هذه الشريحة؛ التغيير المستقبلي يحتاج إصداراً جديداً.</p><Button type="submit" disabled={busy}>{busy?"جاري الحفظ…":"حفظ النوع"}</Button></fieldset></form>
}
function ItemEditor({item,types,busy,currency,onSave}:{item?:CatalogItem;types:CatalogType[];busy:boolean;currency:string;onSave:(d:CatalogDraft)=>Promise<void>}){
 const [typeId,setTypeId]=useState(item?.type_id??types[0]?.id??"")
 const [mode,setMode]=useState<"fixed"|"quote">(item?.price_mode??"quote")
 const [status,setStatus]=useState<CatalogStatus>(item?.status??"draft")
 const [attrs,setAttrs]=useState<Record<string,AttributeValue>>(item?.attributes??{})
 const type=types.find(t=>t.id===typeId)
 function change(key:string,value:AttributeValue){setAttrs(a=>({...a,[key]:value}))}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,d=new FormData(form),text=(k:string)=>String(d.get(k)??"").trim()
  await onSave({type_id:typeId,code:text("code"),name:text("name"),name_en:text("name_en")||null,category:text("category")||null,description:text("description")||null,description_en:text("description_en")||null,price_mode:mode,amount:mode==="fixed"?text("amount"):null,status,attributes:attrs})
 }
 return <form className="catalog-form" onSubmit={submit}><fieldset disabled={busy} className="arc-stack"><div className="catalog-form-grid"><label className="ui-field">النوع<select value={typeId} disabled={!!item} required onChange={e=>{setTypeId(e.target.value);setAttrs({})}}>{types.map(t=><option key={t.id} value={t.id}>{t.name} · v{t.version}</option>)}</select></label><Field label="الرمز" name="code" defaultValue={item?.code??""} required maxLength={64} pattern="[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}" dir="ltr"/><Field label="الاسم العربي" name="name" defaultValue={item?.name??""} required maxLength={160}/><Field label="الاسم الإنجليزي" name="name_en" defaultValue={item?.name_en??""} maxLength={160} dir="ltr"/><Field label="التصنيف (نصي حالياً)" name="category" defaultValue={item?.category??""} maxLength={120}/><label className="ui-field">الحالة<select name="status" value={status} onChange={e=>setStatus(e.target.value as CatalogStatus)}><option value="draft">مسودة</option><option value="ready">جاهز للمراجعة</option><option value="published">منشور</option>{item&&<option value="archived">مؤرشف</option>}</select></label></div><label className="ui-field">الوصف<textarea name="description" defaultValue={item?.description??""} maxLength={5000}/></label><label className="ui-field">الوصف الإنجليزي<textarea name="description_en" dir="ltr" defaultValue={item?.description_en??""} maxLength={5000}/></label><div className="catalog-form-grid"><label className="ui-field">طريقة التسعير<select value={mode} onChange={e=>setMode(e.target.value as "fixed"|"quote")}><option value="quote">طلب عرض سعر</option><option value="fixed">سعر ثابت</option></select></label>{mode==="fixed"&&<Field label={"المبلغ ("+(item?.currency_code??currency)+")"} name="amount" defaultValue={item?.amount??""} required inputMode="decimal" pattern="(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?" dir="ltr"/>}</div>{status==="published"&&<p className="catalog-muted">النشر يسجل السجل كمنشور باسمك وتاريخه، ويظهر للزوار عند إطلاق الموقع العام. لتعديله لاحقاً أعده إلى مسودة أو جاهز للمراجعة.</p>}<h3>خصائص النوع</h3><div className="catalog-form-grid">{type?.fields.map(f=>{
 const v=attrs[f.key]
 if(f.kind==="boolean")return <label key={f.key} className="ui-field">{f.label}{f.required?" *":""}<select required={f.required} value={v==null?"":String(v)} onChange={e=>change(f.key,e.target.value===""?null:e.target.value==="true")}><option value="">غير محدد</option><option value="true">نعم</option><option value="false">لا</option></select></label>
 if(f.kind==="select")return <label key={f.key} className="ui-field">{f.label}{f.required?" *":""}<select required={f.required} value={typeof v==="string"?v:""} onChange={e=>change(f.key,e.target.value||null)}><option value="">اختر</option>{f.options?.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
 return <Field key={f.key} label={f.label} required={f.required} type={f.kind==="integer"?"number":"text"} min={f.kind==="integer"?-2147483648:undefined} max={f.kind==="integer"?2147483647:undefined} step={f.kind==="integer"?1:undefined} maxLength={f.kind==="text"?1000:undefined} value={v==null?"":String(v)} onChange={e=>change(f.key,f.kind==="integer"?(e.target.value===""?null:e.target.valueAsNumber):e.target.value)}/>
 })}</div><Button type="submit" disabled={busy||!type}>{busy?"جاري الحفظ…":"حفظ السجل"}</Button></fieldset></form>
}
function ItemDetails({item,type}:{item:CatalogItem;type?:CatalogType}){
 return <div className="arc-stack"><div className="catalog-actions"><strong>{item.name}</strong><StatusBadge label={statusLabels[item.status]} tone={tone(item.status)}/></div><p>{item.description??"لا يوجد وصف"}</p>{item.description_en&&<p dir="ltr">{item.description_en}</p>}<dl className="catalog-form-grid">{[["الرمز",item.code],["الاسم الإنجليزي",item.name_en??"—"],["التصنيف",item.category??"—"],["السعر",price(item)],["النوع",type?.name??"—"],["النشر",publishedLabel(item)],["مراجعة السجل",String(item.revision)],...(type?.fields.map(f=>[f.label,valueLabel(item.attributes[f.key],f)])??[])].map(([k,v],i)=><div key={i}><dt className="catalog-muted">{k}</dt><dd>{v}</dd></div>)}</dl></div>
}
