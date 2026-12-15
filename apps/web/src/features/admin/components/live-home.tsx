"use client"

import Link from "next/link"
import { ClipboardList, Package, ShieldCheck } from "lucide-react"
import { useIdentitySession } from "@/features/identity/use-session"
import { liveAdminAccess } from "../live-access"

export function LiveHome() {
  const session = useIdentitySession(true)
  if (session.state !== "ready" || !session.profile) {
    return <section className="rp-card rp-card-pad" role="status">{session.message || "جارٍ تحميل حسابك…"}</section>
  }
  const profile = session.profile
  return <>
    <div className="rp-page-head"><div><h1>مرحباً، {profile.name}</h1><p>إدارة الكتالوج والطلبات الواردة، وفق صلاحيات حسابك.</p></div></div>
    {liveAdminAccess(profile, "sales") && <section className="rp-card rp-card-pad rp-section">
      <div className="rp-card-head"><div><h2><ClipboardList size={20} aria-hidden="true" /> الطلبات الواردة</h2><p>الطلبات المرسلة من الموقع ومتابعة حالتها على الخادم.</p></div><Link className="rp-btn rp-btn-primary" href="/admin/sales">فتح الطلبات</Link></div>
    </section>}
    {liveAdminAccess(profile, "catalog") && <section className="rp-card rp-card-pad rp-section">
      <div className="rp-card-head"><div><h2><Package size={20} aria-hidden="true" /> الكتالوج</h2><p>المنتجات والخدمات والباقات المسجلة على الخادم.</p></div><Link className="rp-btn rp-btn-primary" href="/admin/catalog">فتح الكتالوج</Link></div>
    </section>}
    <section className="rp-card rp-card-pad rp-section">
      <div className="rp-card-head"><div><h2><ShieldCheck size={20} aria-hidden="true" /> الحساب وإدارة الهوية</h2><p>بيانات الشركة والفريق والصلاحيات المتاحة لحسابك.</p></div><Link className="rp-btn rp-btn-soft" href="/identity">إدارة الحساب</Link></div>
    </section>
  </>
}
