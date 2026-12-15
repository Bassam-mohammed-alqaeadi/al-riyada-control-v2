"use client"

// One switch for the demo content of the design preview. It fills the catalog, the sales records, the website
// texts and figures, the coverage areas, the extra company fields, the team and the activity log, so the owner can
// see the whole platform as it looks when it holds data. Everything it adds is labelled «تجريبي» and can be removed
// with one action; anything the owner entered himself is never overwritten and never removed by the clear action.
import { useEffect } from "react"
import { CATALOG_KINDS, type PanelSettings } from "@/features/settings/model"
import { getSettings, mutateSettings } from "@/features/settings/store"
import { businessIsEmpty } from "@/features/business/model"
import { businessSnapshot, clearBusinessDemo, loadBusinessDemo } from "@/features/business/preview-store"
import { activitySnapshot, recordActivity, replaceActivity } from "@/features/activity/store"
import { mutateTeam, teamSnapshot } from "@/features/team/store"
import { usePreviewReady } from "@/features/preview/persist"
import { DEMO_PREFIX, applyDemoSettings, demoActivity, demoTeam, isDemoActivity, isDemoMember, settingsArePristine, stripDemoSettings } from "@/features/demo/content"
import { buildDemoState, clearDemoPreview, demoCategories, previewIsEmpty, previewSnapshot, updatePreview, type PreviewState } from "./preview-store"

// Remembers what the owner chose, so the demo is loaded once on a first visit and does not come back after he cleared it.
export const DEMO_STATE_KEY = "riyada-preview-demo-state"

function demoState(): string | null {
  try { return window.localStorage.getItem(DEMO_STATE_KEY) } catch { return null }
}

function setDemoState(value: "loaded" | "cleared") {
  try { window.localStorage.setItem(DEMO_STATE_KEY, value) } catch { /* storage refused: the choice lasts for this tab only */ }
}

/** True when the catalog holds demo items, which is what the demo banner follows. */
export function hasDemoItems(state: PreviewState): boolean {
  return (Object.keys(state) as (keyof PreviewState)[]).some(kind => state[kind].items.some(item => item.id.startsWith(DEMO_PREFIX)))
}

const withDemoCategories = (settings: PanelSettings, categories: ReturnType<typeof demoCategories>): PanelSettings["categories"] =>
  Object.fromEntries(CATALOG_KINDS.map(kind => [kind, [...settings.categories[kind].filter(category => !category.demo), ...categories[kind]]])) as PanelSettings["categories"]

export function loadPreviewDemo() {
  if (process.env.NODE_ENV === "production") return
  if (!previewIsEmpty(previewSnapshot()) || !businessIsEmpty(businessSnapshot())) {
    window.alert("توجد بيانات محلية. احفظ نسخة احتياطية واستخدم مساحة معاينة فارغة لتحميل البيانات التجريبية.")
    return
  }
  const demo = buildDemoState()
  const categories = demoCategories()
  for (const kind of CATALOG_KINDS) updatePreview(kind, () => demo[kind])
  const current = getSettings()
  const filled = applyDemoSettings(current)
  mutateSettings(() => ({ ...filled, categories: withDemoCategories(current, categories) }))
  // The demo pictures of the cases belong to the demo cases; when the owner already has cases of his own they are not added.
  if (!filled.website.cases.some(entry => entry.id.startsWith(DEMO_PREFIX))) {
    updatePreview("service", slice => {
      const media = { ...slice.media }
      for (const key of Object.keys(media)) if (key.startsWith("site-case-demo-")) delete media[key]
      return { ...slice, media }
    })
  }
  loadBusinessDemo()
  mutateTeam(team => ({ ...team, members: [...team.members.filter(member => !isDemoMember(member)), ...demoTeam] }))
  const entries = [...demoActivity(new Date()), ...activitySnapshot().entries.filter(entry => !isDemoActivity(entry))].sort((first, second) => second.at.localeCompare(first.at))
  replaceActivity({ version: 1, entries })
  recordActivity("data", "تحميل بيانات تجريبية", "تم تحميل بيانات المعاينة التجريبية للكتالوج والمبيعات والموقع والفريق والسجل.")
  setDemoState("loaded")
}

export function clearPreviewDemo() {
  if (!window.confirm("سيتم حذف سجلات المعاينة التجريبية فقط، بما في ذلك تعديلاتك عليها. احتفظ بنسخة احتياطية قبل المتابعة. هل تريد المتابعة؟")) return
  clearDemoPreview()
  clearBusinessDemo()
  mutateSettings(settings => ({ ...stripDemoSettings(settings), categories: Object.fromEntries(CATALOG_KINDS.map(kind => [kind, settings.categories[kind].filter(category => !category.demo)])) as PanelSettings["categories"] }))
  mutateTeam(team => ({ ...team, members: team.members.filter(member => !isDemoMember(member)) }))
  replaceActivity({ version: 1, entries: activitySnapshot().entries.filter(entry => !isDemoActivity(entry)) })
  recordActivity("data", "مسح بيانات المعاينة", "تم مسح بيانات المعاينة التجريبية.")
  setDemoState("cleared")
}

/**
 * On a first visit with nothing entered yet, fills the preview with the demo content, so the platform is seen with
 * data in it. It waits until what was stored in this browser has been read, never touches a browser that holds data,
 * and does not run again after the owner cleared the demo.
 */
export function useDemoAutoload() {
  const ready = usePreviewReady()
  useEffect(() => {
    if (!ready) return
    // Production must never show demo content: do not load it, and purge a demo
    // an earlier build auto-loaded into this browser.
    if (process.env.NODE_ENV === "production") {
      // Never delete persisted local records during automatic production startup.
      return
    }
    if (demoState()) return
    if (!previewIsEmpty(previewSnapshot()) || !businessIsEmpty(businessSnapshot())) return
    if (teamSnapshot().members.length > 0 || activitySnapshot().entries.length > 0) return
    if (!settingsArePristine(getSettings())) return
    loadPreviewDemo()
  }, [ready])
}
