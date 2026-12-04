"use client"

// One switch for the demo content of the design preview: catalog items, demo categories and demo sales records.
import { CATALOG_KINDS, type PanelSettings } from "@/features/settings/model"
import { mutateSettings } from "@/features/settings/store"
import { clearBusiness, loadBusinessDemo } from "@/features/business/preview-store"
import { recordActivity } from "@/features/activity/store"
import { buildDemoState, clearPreview, demoCategories, updatePreview } from "./preview-store"

export function loadPreviewDemo() {
  const demo = buildDemoState()
  const categories = demoCategories()
  for (const kind of CATALOG_KINDS) updatePreview(kind, () => demo[kind])
  mutateSettings(settings => ({
    ...settings,
    categories: Object.fromEntries(CATALOG_KINDS.map(kind => [kind, [...settings.categories[kind].filter(category => !category.demo), ...categories[kind]]])) as PanelSettings["categories"],
  }))
  loadBusinessDemo()
  recordActivity("data", "تحميل بيانات تجريبية", "تم تحميل بيانات المعاينة التجريبية للكتالوج والمبيعات.")
}

export function clearPreviewDemo() {
  clearPreview()
  clearBusiness()
  mutateSettings(settings => ({
    ...settings,
      categories: Object.fromEntries(CATALOG_KINDS.map(kind => [kind, settings.categories[kind].filter(category => !category.demo)])) as PanelSettings["categories"],
  }))
  recordActivity("data", "مسح بيانات المعاينة", "تم مسح بيانات المعاينة التجريبية.")
}
