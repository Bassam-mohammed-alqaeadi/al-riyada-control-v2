"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, ChevronDown, Menu, Moon, Plus, Search, Sun, UserRound, Settings, LogOut, RefreshCw, SlidersHorizontal } from "lucide-react"
import { workspaceHome, workspaceNavigation, workspaceGroups } from "./workspace-navigation"
import { usePreferences, updatePreferences } from "@/lib/preferences/store"
import { WorkspaceSearch } from "./workspace-search"
type Props = {
  onRefresh: () => void; refreshAvailable: boolean; refreshing: boolean;
  onMenu: () => void; menuOpen: boolean; collapsed: boolean; dark: boolean; compact: boolean; onDensity: () => void;
}
const additions=[["طلب جديد","/admin/requests"],["منتج جديد","/admin/products"],["خدمة جديدة","/admin/services"],["عميل جديد","/admin/customers"],["عرض سعر","/admin/sales"]] as const
export function WorkspaceHeader({ onRefresh, refreshAvailable, refreshing, onMenu, menuOpen, collapsed, dark, compact, onDensity }: Props) {
  const pathname=usePathname()
  const personal = usePreferences()
  const [mobileSearch,setMobileSearch]=useState(false)
  const [isMobile,setIsMobile]=useState(false)
  const [panel,setPanel]=useState<"quick"|"notifications"|"profile"|null>(null)
  const [preferences,setPreferences]=useState(false)
  const headerRef=useRef<HTMLElement>(null)
  const actionsRef=useRef<HTMLDivElement>(null)
  const triggerRef=useRef<HTMLButtonElement|null>(null)
  const active=workspaceNavigation.find(item=>item.href===pathname)
  const group=workspaceGroups.find(item=>item.id===active?.group)
  const current=active?.label??"مساحة العمل"
  const openSearch=useCallback(()=>{setPanel(null);setMobileSearch(true)},[])
  const closeSearch=useCallback(()=>setMobileSearch(false),[])
  useEffect(()=>{
    const mq=window.matchMedia("(max-width: 700px)")
    const resize=()=>{setIsMobile(mq.matches);if(!mq.matches)setMobileSearch(false)}
    resize();mq.addEventListener("change",resize);return()=>mq.removeEventListener("change",resize)
  },[])
  useEffect(()=>{
    const outside=(e:PointerEvent)=>{if(!headerRef.current?.contains(e.target as Node))closeSearch();if(!actionsRef.current?.contains(e.target as Node))setPanel(null)}
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"&&panel){setPanel(null);triggerRef.current?.focus()}}
    document.addEventListener("pointerdown",outside);window.addEventListener("keydown",escape)
    return()=>{document.removeEventListener("pointerdown",outside);window.removeEventListener("keydown",escape)}
  },[closeSearch,panel])
  function toggle(next:NonNullable<typeof panel>,button:HTMLButtonElement){triggerRef.current=button;setMobileSearch(false);setPreferences(false);setPanel(old=>old===next?null:next)}
  return <header ref={headerRef} className={`riyada-topbar arc-commercial-header arc-reference-header ${mobileSearch?"riyada-topbar-search-open":""}`}>
    <div className="riyada-topbar-start">
      <button type="button" className="riyada-header-icon riyada-header-menu" onClick={onMenu} aria-controls="workspace-navigation" aria-expanded={isMobile?menuOpen:!collapsed} aria-label={isMobile?"فتح أو إغلاق القائمة":collapsed?"توسيع القائمة":"طي القائمة"}><Menu size={19}/></button>
      <Link href={workspaceHome} className="riyada-mobile-brand" aria-label="الريادة كنترول"><Image src="/brand/company-logo.webp" width={36} height={36} alt="" loading="eager" unoptimized/></Link>
      <div className="arc-header-context"><small>{group?.label?"الرئيسية / "+group.label:"مساحة العمل"}</small><strong>{current}</strong></div>
      <button type="button" className="riyada-header-icon riyada-mobile-search" onClick={openSearch} aria-label="فتح البحث"><Search size={18}/></button>
    </div>
    <div className="arc-header-search"><WorkspaceSearch mobileOpen={mobileSearch} onMobileOpen={openSearch} onMobileClose={closeSearch}/></div>
    <div ref={actionsRef} className="riyada-topbar-end arc-header-actions">
      {process.env.NODE_ENV==="development"&&<div className="riyada-header-anchor">
        <button type="button" className="arc-quick-trigger" aria-expanded={panel==="quick"} aria-controls={panel==="quick"?"arc-quick":undefined} aria-label="إضافة سريعة" onClick={e=>toggle("quick",e.currentTarget)}><Plus size={18}/><span>إضافة سريعة</span><ChevronDown size={13}/></button>
        {panel==="quick"&&<div id="arc-quick" className="riyada-header-pop arc-header-panel arc-motion-pop"><strong>إنشاء جديد</strong><p className="arc-pop-note">الإضافة الفعلية غير متاحة حتى ربط وحدات الأعمال.</p>{additions.map(([label,href])=><Link key={href} href={href} onClick={()=>setPanel(null)}><Plus size={16}/><span>{label}</span><small>معاينة القسم</small></Link>)}</div>}
      </div>}
      <div className="riyada-header-anchor">
        <button type="button" className="riyada-header-icon" aria-label="الإشعارات" aria-expanded={panel==="notifications"} aria-controls={panel==="notifications"?"arc-notifications":undefined} onClick={e=>toggle("notifications",e.currentTarget)}><Bell size={19}/></button>
        {panel==="notifications"&&<div id="arc-notifications" className="riyada-header-pop arc-header-panel arc-motion-pop"><strong>الإشعارات</strong><p className="arc-pop-note">لم يتم ربط خدمة الإشعارات بعد.</p></div>}
      </div>
      <span className="arc-profile-divider" aria-hidden="true"/>
      <div className="riyada-header-anchor">
        <button type="button" className="arc-profile-trigger" aria-label="حساب المستخدم" aria-expanded={panel==="profile"} aria-controls={panel==="profile"?"arc-profile":undefined} onClick={e=>toggle("profile",e.currentTarget)}><span className="arc-avatar"><UserRound size={21}/></span><ChevronDown className="arc-profile-chevron" size={14}/></button>
        {panel==="profile"&&<div id="arc-profile" className="riyada-header-pop arc-profile-card arc-motion-pop">
          <div className="arc-profile-identity"><span className="arc-avatar"><UserRound size={26}/></span><div><strong>حساب المستخدم</strong><small>الريادة كنترول · معاينة</small></div></div>
          <div className="arc-profile-setting"><span>المظهر</span><div className="arc-segment" data-alt={dark}><i aria-hidden="true"/><button type="button" aria-pressed={!dark} onClick={()=>updatePreferences({theme:"light"})}><Sun size={16}/>فاتح</button><button type="button" aria-pressed={dark} onClick={()=>updatePreferences({theme:"dark"})}><Moon size={16}/>داكن</button></div></div>
          {personal.theme==="system"&&<small className="arc-pop-note">المظهر يتبع الجهاز</small>}
          <div className="arc-profile-setting"><span>اللغة</span><div className="arc-segment"><i aria-hidden="true"/><button type="button" aria-pressed="true">العربية</button><button type="button" disabled title="الترجمة الكاملة في الحزمة التالية">EN</button></div><small className="arc-pop-note">الإنجليزية قيد التأسيس</small></div>
          <button className="arc-profile-row" type="button" aria-expanded={preferences} onClick={()=>setPreferences(v=>!v)}><Settings size={19}/>الإعدادات الشخصية<ChevronDown size={14}/></button>
          {preferences&&<div className="arc-personal-settings"><button type="button" onClick={onDensity}><SlidersHorizontal size={16}/>{compact?"كثافة مريحة":"كثافة مضغوطة"}</button><button type="button" disabled={!refreshAvailable||refreshing} onClick={onRefresh}><RefreshCw size={16}/>تحديث الصفحة</button>{process.env.NODE_ENV==="development"&&<Link href="/preferences" className="arc-profile-row" onClick={()=>setPanel(null)}><Settings size={16}/>جميع التفضيلات الشخصية</Link>}<p className="arc-pop-note">إعدادات الحساب والأمان بعد المصادقة.</p></div>}
          <button type="button" className="arc-profile-row arc-signout" disabled title="لا توجد جلسة مصادقة بعد"><LogOut size={19}/>تسجيل الخروج</button>
        </div>}
      </div>
    </div>
  </header>
}
