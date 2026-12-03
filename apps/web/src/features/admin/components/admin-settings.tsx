"use client"

import Link from "next/link"
import { Building2, History, LockKeyhole, Monitor, Moon, ShieldCheck, Sun, Users } from "lucide-react"
import { PanelBadge, PanelNote } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { updatePreferences, usePreferences } from "@/lib/preferences/store"
import type { Preferences } from "@/lib/preferences/definition"

const identityGroups = [
  { title: "الشركة والفروع", description: "بيانات الشركة ووسائل الاتصال وإدارة الفروع.", icon: Building2 },
  { title: "المستخدمون", description: "الحسابات والتفعيل وإسناد الأدوار.", icon: Users },
  { title: "الأدوار والصلاحيات", description: "تحديد القدرات المسموح بها ومراجعتها.", icon: ShieldCheck },
  { title: "سجل التدقيق", description: "مراجعة العمليات الإدارية المسجلة.", icon: History },
  { title: "أمان الحساب", description: "تغيير كلمة المرور؛ إدارة الأجهزة والاستعادة لم تكتمل بعد.", icon: LockKeyhole },
]

function Choice({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string; icon?: typeof Sun }[]; onChange: (value: string) => void }) {
  return (
    <div className="rp-field">
      <span>{label}</span>
      <div className="rp-seg" role="group" aria-label={label}>
        {options.map(option => {
          const Icon = option.icon
          return <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{Icon && <Icon size={16} />}{option.label}</button>
        })}
      </div>
    </div>
  )
}

export function AdminSettings({ pilot }: { pilot: boolean }) {
  const { dark } = usePanel()
  const preferences = usePreferences()
  const theme = preferences.theme === "system" ? (dark ? "dark" : "light") : preferences.theme
  return (
    <>
      <div className="rp-page-head">
        <div><h1>الإعدادات</h1><p>إعدادات الشركة والمنصة والمستخدمين.</p></div>
        <div className="rp-page-actions"><PanelBadge tone="warn">قيد التطوير</PanelBadge></div>
      </div>
      <div className="rp-soon">
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>الإعدادات الشخصية</h2><p>تفضيلات محلية لهذا المتصفح فقط، ولا تتزامن مع الحساب.</p></div></div>
          <div className="rp-form-stack">
            <Choice
              label="المظهر"
              value={theme}
              onChange={value => updatePreferences({ theme: value as Preferences["theme"] })}
              options={[{ value: "light", label: "فاتح", icon: Sun }, { value: "dark", label: "داكن", icon: Moon }, { value: "system", label: "تلقائي", icon: Monitor }]}
            />
            <Choice
              label="كثافة العرض"
              value={preferences.density}
              onChange={value => updatePreferences({ density: value as Preferences["density"] })}
              options={[{ value: "compact", label: "مضغوطة" }, { value: "comfortable", label: "مريحة" }]}
            />
            <Choice
              label="الحركة"
              value={preferences.motion}
              onChange={value => updatePreferences({ motion: value as Preferences["motion"] })}
              options={[{ value: "system", label: "تلقائية" }, { value: "reduced", label: "مخفضة" }]}
            />
          </div>
          <PanelNote tone="info">إعدادات الحساب والأمان تُدار بعد المصادقة.</PanelNote>
        </section>
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head">
            <div><h2>المؤسسة والهوية</h2><p>الخدمات المتاحة ضمن تجربة الهوية المحلية المعزولة.</p></div>
            <PanelBadge tone={pilot ? "info" : "neutral"}>{pilot ? "تجربة محلية" : "التجربة مغلقة"}</PanelBadge>
          </div>
          <ul className="rp-soon-list">
            {identityGroups.map(({ title, description, icon: Icon }) => <li key={title}><Icon size={18} aria-hidden="true" /><span><b>{title}</b> — {description}</span></li>)}
          </ul>
          {pilot
            ? <Link href="/identity" className="rp-btn rp-btn-soft">فتح إدارة الهوية التجريبية</Link>
            : <PanelNote tone="info">لا يمكن تعديل بيانات المؤسسة من هذه المعاينة. تظل إدارة الهوية مغلقة افتراضياً.</PanelNote>}
        </section>
      </div>
    </>
  )
}
