"use client"

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { SurfaceCard } from "@/components/shared/surface-card"
import { ResultNotice } from "@/components/shared/result-notice"
import { PageHeading } from "@/components/shared/page-heading"
import { normalizePreferences, type Preferences } from "@/lib/preferences/definition"
import { getIdentity, mutateIdentity, messageFor, IdentityError, profileIsValid, SESSION_EXPIRED_EVENT, type IdentityProfile } from "../api"
import { CompanyPanel, BranchPanel, StaffPanel, RolesPanel, AuditPanel } from "./identity-admin-panels"

type Session = { kind: "loading" | "guest" | "unavailable"; message?: string } | { kind: "ready"; profile: IdentityProfile }
type Tab = "company" | "branches" | "staff" | "roles" | "audit" | "account"
const tabs: { id: Tab; label: string; permission?: string }[] = [
 {id:"company",label:"الشركة",permission:"organization.profile.read"},
 {id:"branches",label:"الفروع",permission:"organization.profile.read"},
 {id:"staff",label:"المستخدمون",permission:"identity.user.read"},
 {id:"roles",label:"الأدوار والصلاحيات",permission:"identity.role.read"},
 {id:"audit",label:"سجل التدقيق",permission:"identity.audit.read"},
 {id:"account",label:"حسابي"}
]
export function IdentityWorkspace() {
  const [session,setSession] = useState<Session>({kind:"loading"})
  const [attempt,setAttempt] = useState(0)
  const [tab,setTab] = useState<Tab>("account")
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  useEffect(() => {
    const controller = new AbortController()
    getIdentity<IdentityProfile>("auth/me", undefined, controller.signal).then(({data}) => {
      if (controller.signal.aborted) return
      if (!profileIsValid(data)) throw new IdentityError(502)
      setSession({kind:"ready",profile:data})
      setTab(data.must_change_password ? "account" : tabs.find(t => t.permission && data.permissions.includes(t.permission))?.id ?? "account")
    }).catch(e => {
      if (controller.signal.aborted) return
      setSession(e instanceof IdentityError && e.status === 401 ? {kind:"guest"} : {kind:"unavailable",message:messageFor(e)})
    })
    return () => controller.abort()
  },[attempt])
  function refresh() { setError("");setSession({kind:"loading"});setAttempt(n=>n+1) }
  const expireSession=useCallback(()=>{setSession({kind:"guest",message:"انتهت الجلسة. سجل الدخول مجدداً."});setError("");setTab("account")},[])
  const expired=useCallback((e:unknown)=>{if(e instanceof IdentityError&&e.status===401)expireSession()},[expireSession])
  useEffect(()=>{
    window.addEventListener(SESSION_EXPIRED_EVENT,expireSession)
    return()=>window.removeEventListener(SESSION_EXPIRED_EVENT,expireSession)
  },[expireSession])
  async function login(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(busy)return
    const form=event.currentTarget, data=new FormData(form)
    setBusy(true);setError("")
    try { await mutateIdentity("auth/login","POST",{email:String(data.get("email")??""),password:String(data.get("password")??"")});form.reset();refresh() }
    catch(e){setError(messageFor(e));form.reset()}
    finally{setBusy(false)}
  }
  async function logout() {
    if(busy)return;setBusy(true);setError("")
    try{await mutateIdentity("auth/logout","POST",{});setSession({kind:"guest"});setTab("account")}
    catch(e){expired(e);setError(messageFor(e))}
    finally{setBusy(false)}
  }
  const profile=session.kind==="ready"?session.profile:null
  const available=profile?tabs.filter(t=>t.id==="account"||!profile.must_change_password&&t.permission&&profile.permissions.includes(t.permission)):[]
  const selected=available.some(t=>t.id===tab)?tab:"account"
  return <main className="identity-shell" dir="rtl">
    <header className="identity-banner"><div className="identity-brand"><Image src="/brand/company-logo.webp" width={52} height={52} alt="" loading="eager" unoptimized/><div><strong>الريادة كنترول</strong><small>إدارة الهوية</small></div></div><div className="identity-actions">{profile&&<><span>{profile.name}</span>{!profile.must_change_password&&<Link href="/admin">لوحة التحكم</Link>}<Button variant="ghost" disabled={busy} onClick={refresh}>تحديث الجلسة</Button><Button variant="outline" disabled={busy} onClick={logout}>تسجيل الخروج</Button></>}<Link href="/">العودة إلى الموقع</Link></div></header>
    {error&&<ResultNotice tone="error" message={error} onDismiss={()=>setError("")}/>}
    {session.kind==="loading"&&<SurfaceCard className="identity-login"><p role="status">جاري التحقق من الجلسة…</p></SurfaceCard>}
    {session.kind==="unavailable"&&<SurfaceCard className="identity-login identity-form"><ResultNotice tone="error" message={session.message??"الخدمة غير متاحة"}/><Button onClick={refresh}>إعادة التحقق</Button><p className="identity-note">تحقق من تشغيل Laravel وتمكين التجربة المحلية في الطرفين.</p></SurfaceCard>}
    {session.kind==="guest"&&<SurfaceCard className="identity-login"><h1 className="text-xl font-bold mb-4">تسجيل الدخول</h1>{session.message&&<ResultNotice tone="info" message={session.message}/>}<form className="identity-form" onSubmit={login}><fieldset disabled={busy}><Field label="البريد الإلكتروني" name="email" type="email" autoComplete="username" required maxLength={254} dir="ltr"/><Field label="كلمة المرور" name="password" type="password" autoComplete="current-password" required maxLength={72} dir="ltr"/><Button type="submit" disabled={busy}>{busy?"جاري التحقق…":"دخول"}</Button></fieldset></form><p className="identity-note mt-4">استعادة كلمة المرور عبر البريد غير مفعلة بعد.</p></SurfaceCard>}
    {profile&&<><PageHeading title="إدارة الشركة والهوية" description="البيانات الفعلية من خادم Laravel. الصلاحيات والتحقق من العمليات في الخادم."/>
      {profile.must_change_password&&<ResultNotice tone="info" message="يجب تغيير كلمة المرور المؤقتة قبل متابعة العمل."/>}
      <nav className="identity-nav" aria-label="أقسام إدارة الهوية">{available.map(t=><Button key={t.id} variant={selected===t.id?"default":"outline"} aria-current={selected===t.id?"page":undefined} onClick={()=>setTab(t.id)}>{t.label}</Button>)}</nav>
      <section key={profile.id+":"+selected}>
      {selected==="company"&&<CompanyPanel profile={profile} onExpired={expired}/>}
      {selected==="branches"&&<BranchPanel profile={profile} onExpired={expired}/>}
      {selected==="staff"&&<StaffPanel profile={profile} onExpired={expired}/>}
      {selected==="roles"&&<RolesPanel profile={profile} onExpired={expired}/>}
      {selected==="audit"&&<AuditPanel onExpired={expired}/>}
      {selected==="account"&&<AccountPanel profile={profile} onExpired={expired} onRefresh={refresh}/>}
      </section></>}
  </main>
}

function AccountPanel({profile,onExpired,onRefresh}:{profile:IdentityProfile;onExpired:(e:unknown)=>void;onRefresh:()=>void}) {
  const [prefs,setPrefs]=useState<Preferences>(()=>normalizePreferences(profile.preferences))
  const [pending,setPending]=useState(false)
  const [notice,setNotice]=useState<{tone:"success"|"error";message:string}|null>(null)
  async function submit(event:FormEvent<HTMLFormElement>, action:"password"|"preferences") {
    event.preventDefault();if(pending)return
    const form=event.currentTarget,data=new FormData(form)
    setPending(true);setNotice(null)
    try {
      if(action==="password"){
        await mutateIdentity("profile/password","POST",{current_password:String(data.get("current_password")??""),password:String(data.get("password")??""),password_confirmation:String(data.get("password_confirmation")??"")})
        form.reset();onRefresh()
      }else{
        await mutateIdentity("profile/preferences","PATCH",{preferences:prefs})
        setNotice({tone:"success",message:"تم حفظ تفضيلات الحساب في الخادم."})
      }
    }catch(e){onExpired(e);setNotice({tone:"error",message:messageFor(e)});if(action==="password")form.reset()}
    finally{setPending(false)}
  }
  function select<K extends keyof Preferences>(key:K,value:Preferences[K]) {setPrefs(p=>({...p,[key]:value}))}
  const options=(label:string,value:string,values:readonly [string,string][],change:(v:string)=>void):ReactNode=><label className="ui-field">{label}<select value={value} onChange={e=>change(e.target.value)}>{values.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  return <div className="identity-form">{notice&&<ResultNotice {...notice}/>}<div className="identity-grid">
    <SurfaceCard className="identity-card"><h2>بيانات الحساب والأمان</h2><p>{profile.name}</p><p dir="ltr" className="identity-cell">{profile.email}</p><form className="identity-form mt-4" onSubmit={e=>submit(e,"password")}><fieldset disabled={pending}><Field label="كلمة المرور الحالية" name="current_password" type="password" autoComplete="current-password" required maxLength={72}/><Field label="كلمة المرور الجديدة" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/><Field label="تأكيد كلمة المرور الجديدة" name="password_confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/><Button type="submit" disabled={pending}>{pending?"جاري الحفظ…":"تغيير كلمة المرور"}</Button></fieldset></form><p className="identity-note mt-3">تغيير كلمة المرور يبطل الجلسات السابقة. قائمة الأجهزة واستعادة كلمة المرور غير متاحتين بعد.</p></SurfaceCard>
    {!profile.must_change_password&&<SurfaceCard className="identity-card"><h2>تفضيلات الحساب</h2><form className="identity-form" onSubmit={e=>submit(e,"preferences")}><fieldset disabled={pending}>
      {options("المظهر",prefs.theme,[["light","فاتح"],["dark","داكن"],["system","النظام"]],v=>select("theme",v as Preferences["theme"]))}
      {options("كثافة العرض",prefs.density,[["compact","مضغوط"],["comfortable","مريح"]],v=>select("density",v as Preferences["density"]))}
      {options("الحركة",prefs.motion,[["system","النظام"],["reduced","مخففة"]],v=>select("motion",v as Preferences["motion"]))}
      {([["sidebarCollapsed","طي القائمة"],["searchHistory","سجل البحث"],["searchSuggestions","اقتراحات البحث"]] as const).map(([key,label])=><label className="identity-check" key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>select(key,e.target.checked)}/>{label}</label>)}
      <Button type="submit" disabled={pending}>حفظ التفضيلات</Button>
    </fieldset></form><p className="identity-note mt-3">الحفظ على الحساب فعلي. لم تتم مزامنة تفضيلات مساحة المعاينة أو تطبيقها عليها بعد.</p></SurfaceCard>}
  </div></div>
}
