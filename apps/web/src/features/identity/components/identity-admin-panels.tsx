"use client"

import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { DataTable } from "@/components/shared/data-table"
import { SurfaceCard } from "@/components/shared/surface-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ResultNotice } from "@/components/shared/result-notice"
import { getIdentity, mutateIdentity, messageFor, IdentityError, permissionLabels, type IdentityProfile, type Company, type Branch, type Staff, type Role, type AuditEvent, type PageMeta } from "../api"

type Expired = (error: unknown) => void
type Props = {profile: IdentityProfile; onExpired: Expired}
type State<T> = {kind:"loading"} | {kind:"error";error:unknown} | {kind:"ready";data:T;meta?:PageMeta}
type Notice = {tone:"success"|"error";message:string}
const text=(data:FormData,key:string)=>String(data.get(key)??"")
const optional=(data:FormData,key:string)=>text(data,key).trim()||null
const active=(v:boolean)=><StatusBadge tone={v?"green":"neutral"} label={v?"نشط":"معطل"}/>
const labelPermission=(key:string)=>permissionLabels[key]??key

function useResource<T>(path:string, page?:number) {
  const [generation,setGeneration]=useState(0)
  const requestKey=path+":"+String(page??"")+":"+generation
  const [result,setResult]=useState<{key:string;state:State<T>}|null>(null)
  const state:State<T>=result?.key===requestKey?result.state:{kind:"loading"}
  useEffect(()=>{
    const controller=new AbortController()
    getIdentity<T>(path,page,controller.signal).then(({data,meta})=>{if(!controller.signal.aborted)setResult({key:requestKey,state:{kind:"ready",data,meta}})}).catch(error=>{if(!controller.signal.aborted)setResult({key:requestKey,state:{kind:"error",error}})})
    return ()=>controller.abort()
  },[path,page,requestKey])
  return {state,reload:()=>setGeneration(v=>v+1)}
}
function LoadState<T>({state,reload,children,onExpired}:{state:State<T>;reload:()=>void;children:(data:T,meta?:PageMeta)=>ReactNode;onExpired:Expired}) {
  if(state.kind==="loading")return <SurfaceCard className="identity-card"><p role="status">جاري تحميل البيانات…</p></SurfaceCard>
  if(state.kind==="error")return <SurfaceCard className="identity-card identity-form"><ResultNotice tone="error" message={messageFor(state.error)}/><Button onClick={()=>{onExpired(state.error);reload()}}>إعادة المحاولة</Button></SurfaceCard>
  return <>{children(state.data,state.meta)}</>
}
function PasswordField(){return <Field label="كلمة مرور المدير الحالية" name="current_password" type="password" required maxLength={72} autoComplete="current-password" description="تأكيد مطلوب لحفظ التغيير."/>}
function SaveForm({title,onExpired,action,onSaved,children}:{title:string;onExpired:Expired;action:(data:FormData)=>Promise<unknown>;onSaved:()=>void;children:ReactNode}){
  const [pending,setPending]=useState(false)
  const [notice,setNotice]=useState<Notice|null>(null)
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(pending)return
    const form=e.currentTarget,data=new FormData(form)
    setPending(true);setNotice(null)
    try{await action(data);form.reset();setNotice({tone:"success",message:"تم حفظ العملية بنجاح."});onSaved()}
    catch(error){onExpired(error);setNotice({tone:"error",message:messageFor(error)})}
    finally{
      for(const input of form.querySelectorAll<HTMLInputElement>('input[type="password"]'))input.value=""
      setPending(false)
    }
  }
  return <SurfaceCard className="identity-card"><h2>{title}</h2>{notice&&<ResultNotice {...notice}/>}<form className="identity-form" onSubmit={submit}><fieldset disabled={pending}>{children}<PasswordField/><Button type="submit" disabled={pending}>{pending?"جاري الحفظ…":"حفظ التغييرات"}</Button></fieldset></form></SurfaceCard>
}
function CompanyForm({company,onExpired,onSaved}:{company:Company;onExpired:Expired;onSaved:()=>void}){
  return <SaveForm title="تعديل بيانات الشركة" onExpired={onExpired} onSaved={onSaved} action={d=>mutateIdentity("organization","PATCH",{name:text(d,"name"),name_en:optional(d,"name_en"),email:optional(d,"email"),phone:optional(d,"phone"),address:optional(d,"address"),currency_code:text(d,"currency_code").toUpperCase(),timezone:text(d,"timezone"),current_password:text(d,"current_password")})}>
    <Field label="الاسم العربي" name="name" defaultValue={company.name} required maxLength={160}/>
    <Field label="الاسم الإنجليزي" name="name_en" defaultValue={company.name_en??""} maxLength={160} dir="ltr"/>
    <Field label="البريد الإلكتروني" name="email" type="email" defaultValue={company.email??""} maxLength={254} dir="ltr"/>
    <Field label="الهاتف" name="phone" type="tel" defaultValue={company.phone??""} maxLength={40} dir="ltr"/>
    <Field label="العنوان" name="address" defaultValue={company.address??""} maxLength={500}/>
    <Field label="العملة" name="currency_code" defaultValue={company.currency_code} required pattern="[A-Za-z]{3}" maxLength={3} dir="ltr"/>
    <Field label="المنطقة الزمنية" name="timezone" defaultValue={company.timezone} required maxLength={64} dir="ltr"/>
  </SaveForm>
}
export function CompanyPanel({profile,onExpired}:Props){
  const {state,reload}=useResource<{organization:Company;branches:Branch[]}>("organization")
  const [saved,setSaved]=useState(false)
  return <div className="identity-form">{saved&&<ResultNotice tone="success" message="تم تحديث بيانات الشركة." onDismiss={()=>setSaved(false)}/>}<LoadState state={state} reload={reload} onExpired={onExpired}>{({organization:c,branches})=><div className="identity-grid"><SurfaceCard className="identity-card"><h2>{c.name}</h2><dl className="identity-form">{[["الاسم الإنجليزي",c.name_en],["الرمز",c.code],["البريد",c.email],["الهاتف",c.phone],["العنوان",c.address],["العملة",c.currency_code],["المنطقة الزمنية",c.timezone]].map(([key,value])=><div key={key}><dt className="identity-note">{key}</dt><dd className="identity-cell">{value||"غير محدد"}</dd></div>)}</dl><p className="identity-note mt-3">الفروع النشطة المعروضة: {branches.length} (حتى 100)</p></SurfaceCard>{profile.permissions.includes("organization.profile.update")&&<CompanyForm key={JSON.stringify(c)} company={c} onExpired={onExpired} onSaved={()=>{setSaved(true);reload()}}/>}</div>}</LoadState></div>
}

function Pager({meta,onPage}:{meta?:PageMeta;onPage:(p:number)=>void}){
  if(!meta)return null
  return <div className="identity-toolbar"><Button variant="outline" disabled={meta.page<=1} onClick={()=>onPage(meta.page-1)}>السابق</Button><span>صفحة {meta.page} من {meta.last_page} · {meta.total} سجل</span><Button variant="outline" disabled={meta.page>=meta.last_page||meta.page>=10000} onClick={()=>onPage(meta.page+1)}>التالي</Button></div>
}
function ListPanel<T>({path,title,onExpired,columns,renderRow,filter,editor,canEdit}:{path:string;title:string;onExpired:Expired;columns:string[];renderRow:(row:T,edit:()=>void)=>ReactNode;filter:(row:T,query:string)=>boolean;editor?:(row:T|null,done:()=>void)=>ReactNode;canEdit:boolean}){
  const [page,setPage]=useState(1)
  const [query,setQuery]=useState("")
  const [editing,setEditing]=useState<T|null|undefined>(undefined)
  const [saved,setSaved]=useState(false)
  const {state,reload}=useResource<T[]>(path,page)
  function changePage(next:number){setEditing(undefined);setQuery("");setPage(next)}
  function done(){setEditing(undefined);setSaved(true);reload()}
  return <div className={editing!==undefined?"identity-grid":"identity-form"}>
    <SurfaceCard className="identity-card">{saved&&<ResultNotice tone="success" message="تم حفظ العملية." onDismiss={()=>setSaved(false)}/>}<div className="identity-toolbar"><h2>{title}</h2>{canEdit&&<Button onClick={()=>setEditing(null)}>إضافة جديد</Button>}<Button variant="outline" onClick={reload}>تحديث</Button></div>
    <Input aria-label="بحث في الصفحة الحالية" value={query} onChange={e=>setQuery(e.target.value)} placeholder="بحث في الصفحة الحالية…"/>
    <LoadState state={state} reload={reload} onExpired={onExpired}>{(rows,meta)=><><DataTable label={title}><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{rows.filter(row=>filter(row,query.trim().toLowerCase())).map(row=>renderRow(row,()=>{if(canEdit)setEditing(row)}))}{!rows.some(row=>filter(row,query.trim().toLowerCase()))&&<tr><td colSpan={columns.length}>لا توجد نتائج في هذه الصفحة.</td></tr>}</tbody></DataTable><Pager meta={meta} onPage={changePage}/></>}</LoadState>
    </SurfaceCard>{editing!==undefined&&canEdit&&editor&&<div className="identity-form"><Button variant="outline" onClick={()=>setEditing(undefined)}>إغلاق النموذج</Button>{editor(editing,done)}</div>}
  </div>
}
const contains=(value:string,q:string)=>value.toLowerCase().includes(q)

export function BranchPanel({profile,onExpired}:Props){
  const canEdit=profile.permissions.includes("organization.branch.manage")
  return <ListPanel<Branch> path="organization/branches" title="الفروع" onExpired={onExpired} canEdit={canEdit} columns={["الاسم","الرمز","الحالة","العملية"]} filter={(r,q)=>contains(r.name+" "+r.code,q)} renderRow={(r,edit)=><tr key={r.id}><td>{r.name}</td><td dir="ltr">{r.code}</td><td>{active(r.active)}</td><td>{canEdit&&<Button variant="outline" size="sm" onClick={edit}>تعديل</Button>}</td></tr>} editor={(r,done)=><SaveForm key={r?.id??"new"} title={r?"تعديل الفرع":"إضافة فرع"} onExpired={onExpired} onSaved={done} action={d=>mutateIdentity(r?"organization/branches/"+r.id:"organization/branches",r?"PATCH":"POST",{name:text(d,"name"),...(r?{active:d.has("active")}:{code:text(d,"code")}),current_password:text(d,"current_password")})}>
    {!r&&<Field label="رمز الفرع" name="code" required pattern="[a-z][a-z0-9_\-]{0,63}" maxLength={64} dir="ltr"/>}<Field label="اسم الفرع" name="name" defaultValue={r?.name??""} required maxLength={160}/>{r&&<label className="identity-check"><input name="active" type="checkbox" defaultChecked={r.active}/>فرع نشط</label>}
  </SaveForm>}/>
}

function RoleForm({role,onExpired,onSaved}:{role:Role|null;onExpired:Expired;onSaved:()=>void}){
  const {state,reload}=useResource<{delegable:string[];protected:string[]}>("identity/permissions")
  return <LoadState state={state} reload={reload} onExpired={onExpired}>{registry=><SaveForm title={role?"تعديل الدور":"إنشاء دور"} onExpired={onExpired} onSaved={onSaved} action={d=>mutateIdentity(role?"identity/roles/"+role.id:"identity/roles",role?"PATCH":"POST",{name:text(d,"name"),...(!role?{key:text(d,"key")} : {}),permissions:d.getAll("permissions").map(String),current_password:text(d,"current_password")})}>
    {!role&&<Field label="مفتاح الدور" name="key" required maxLength={64} pattern="[a-z][a-z0-9_]{0,63}" dir="ltr"/>}<Field label="اسم الدور" name="name" defaultValue={role?.name??""} required maxLength={160}/>
    <div className="identity-permission-set" role="group" aria-label="الصلاحيات المتاحة">{registry.delegable.map(key=><label key={key} className="identity-check"><input type="checkbox" name="permissions" value={key} defaultChecked={role?.permissions.includes(key)??false}/>{labelPermission(key)}</label>)}</div><p className="identity-note">صلاحيات الإدارة المحمية لا يمكن تفويضها من هذه الواجهة.</p>
  </SaveForm>}</LoadState>
}
export function RolesPanel({profile,onExpired}:Props){
  const canEdit=profile.permissions.includes("identity.role.manage")
  return <ListPanel<Role> path="identity/roles" title="الأدوار والصلاحيات" onExpired={onExpired} canEdit={canEdit} columns={["الدور","القدرات","العملية"]} filter={(r,q)=>contains(r.name+" "+r.key,q)} renderRow={(r,edit)=><tr key={r.id}><td>{r.name}<small className="block identity-note" dir="ltr">{r.key}</small></td><td>{r.permissions.map(key=><div key={key}>{labelPermission(key)}</div>)}</td><td>{r.key==="owner"?<StatusBadge tone="amber" label="محمي"/>:canEdit&&<Button variant="outline" size="sm" onClick={edit}>تعديل</Button>}</td></tr>} editor={(r,done)=><RoleForm key={r?.id??"new"} role={r} onExpired={onExpired} onSaved={done}/>}/>
}

function StaffForm({staff,onExpired,onSaved}:{staff:Staff|null;onExpired:Expired;onSaved:()=>void}){
  const [roles,setRoles]=useState<State<Role[]>>({kind:"loading"})
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    async function all(){
      const result:Role[]=[]
      for(let page=1;page<=40;page++){
        const response=await getIdentity<Role[]>("identity/roles",page,controller.signal)
        result.push(...response.data)
        if(!response.meta||page>=response.meta.last_page){if(!controller.signal.aborted)setRoles({kind:"ready",data:result});return}
      }
      throw new IdentityError(422)
    }
    all().catch(error=>{if(!controller.signal.aborted)setRoles({kind:"error",error})})
    return ()=>controller.abort()
  },[attempt])
  return <LoadState state={roles} onExpired={onExpired} reload={()=>{setRoles({kind:"loading"});setAttempt(n=>n+1)}}>{all=><SaveForm title={staff?"تعديل الموظف":"إنشاء حساب موظف"} onExpired={onExpired} onSaved={onSaved} action={d=>mutateIdentity(staff?"identity/users/"+staff.id:"identity/users",staff?"PATCH":"POST",{name:text(d,"name"),email:text(d,"email"),role_ids:d.getAll("role_ids").map(String),...(staff?{active:d.has("active")}:{password:text(d,"password"),password_confirmation:text(d,"password_confirmation")}),current_password:text(d,"current_password")})}>
    <Field label="الاسم" name="name" required maxLength={160} defaultValue={staff?.name??""}/><Field label="البريد الإلكتروني" name="email" type="email" required maxLength={254} defaultValue={staff?.email??""} dir="ltr"/>
    {!staff&&<><Field label="كلمة المرور المؤقتة" name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/><Field label="تأكيد كلمة المرور المؤقتة" name="password_confirmation" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/><p className="identity-note">يجب تسليمها بطريقة آمنة للموظف؛ يلزمه تغييرها عند الدخول. لا يوجد إرسال بالبريد بعد.</p></>}
    <div className="identity-permission-set" role="group" aria-label="أدوار الموظف">{all.filter(r=>r.key!=="owner").map(r=><label key={r.id} className="identity-check"><input name="role_ids" type="checkbox" value={String(r.id)} defaultChecked={staff?.role_ids.includes(String(r.id))??false}/>{r.name}</label>)}</div>
    {staff&&<><label className="identity-check"><input type="checkbox" name="active" defaultChecked={staff.active}/>حساب نشط</label><p className="identity-note">حفظ تعديل الموظف يبطل جلساته السابقة.</p></>}
  </SaveForm>}</LoadState>
}
export function StaffPanel({profile,onExpired}:Props){
  const canEdit=profile.permissions.includes("identity.user.manage")
  return <ListPanel<Staff> path="identity/users" title="المستخدمون" onExpired={onExpired} canEdit={canEdit} columns={["الاسم","البريد","الحالة","كلمة المرور","العملية"]} filter={(r,q)=>contains(r.name+" "+r.email,q)} renderRow={(r,edit)=><tr key={r.id}><td>{r.name}</td><td className="identity-cell" dir="ltr">{r.email}</td><td>{active(r.active)}</td><td>{r.must_change_password?"يلزم التغيير":"—"}</td><td>{String(r.id)===profile.id?<StatusBadge tone="amber" label="حسابك"/>:canEdit&&<Button variant="outline" size="sm" onClick={edit}>تعديل</Button>}</td></tr>} editor={(r,done)=><StaffForm key={r?.id??"new"} staff={r} onExpired={onExpired} onSaved={done}/>}/>
}

export function AuditPanel({onExpired}:{onExpired:Expired}){
  return <ListPanel<AuditEvent> path="identity/audit" title="سجل التدقيق" onExpired={onExpired} canEdit={false} columns={["العملية","المنفذ","السجل","التاريخ","المرجع"]} filter={(r,q)=>contains(r.action+" "+r.correlation_id+" "+r.actor_id,q)} renderRow={r=><tr key={r.id}><td className="identity-cell">{r.action}</td><td>{r.actor_id}</td><td>{r.resource_type??"—"} {r.resource_id??""}</td><td>{r.occurred_at}</td><td className="identity-cell" dir="ltr">{r.correlation_id}</td></tr>}/>
}
