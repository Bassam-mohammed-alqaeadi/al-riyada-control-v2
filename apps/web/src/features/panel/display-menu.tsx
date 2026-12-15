"use client"

// Display preferences one click away from every screen: the theme, how dense the rows are, and how much the panel
// moves. The same choices are in «الإعدادات ← العرض».
import { Monitor, Moon, SlidersHorizontal, Sun } from "lucide-react"
import { PanelMenu } from "./menu"
import { useIndicator } from "./use-indicator"
import { updatePreferences, usePreferences } from "@/lib/preferences/store"
import type { Preferences } from "@/lib/preferences/definition"

function Choices({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string; icon?: typeof Sun }[]; onChange: (value: string) => void }) {
  const marker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', value)
  return (
    <div className="rp-menu-choice">
      <span>{label}</span>
      <div ref={marker} className="rp-seg rp-seg-sm" role="group" aria-label={label}>
        {options.map(option => {
          const Icon = option.icon
          return <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{Icon && <Icon size={14} aria-hidden="true" />}{option.label}</button>
        })}
      </div>
    </div>
  )
}

export function PanelDisplayMenu() {
  const preferences = usePreferences()
  return (
    <PanelMenu
      label="تفضيلات العرض"
      menuClassName="rp-menu-wide"
      trigger={<button type="button" className="rp-icon-btn" aria-label="تفضيلات العرض"><SlidersHorizontal size={18} /></button>}
    >
      <div className="rp-menu-label">تفضيلات العرض</div>
      <Choices label="المظهر" value={preferences.theme} onChange={value => updatePreferences({ theme: value as Preferences["theme"] })} options={[{ value: "light", label: "فاتح", icon: Sun }, { value: "dark", label: "داكن", icon: Moon }, { value: "system", label: "تلقائي", icon: Monitor }]} />
      <Choices label="كثافة العرض" value={preferences.density} onChange={value => updatePreferences({ density: value as Preferences["density"] })} options={[{ value: "compact", label: "مضغوطة" }, { value: "comfortable", label: "مريحة" }]} />
      <Choices label="الحركة" value={preferences.motion} onChange={value => updatePreferences({ motion: value as Preferences["motion"] })} options={[{ value: "system", label: "تلقائية" }, { value: "reduced", label: "مخفضة" }]} />
    </PanelMenu>
  )
}
