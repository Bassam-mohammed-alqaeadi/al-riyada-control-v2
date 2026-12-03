// In-memory catalog used only while the backend pilot is off. It never leaves the browser tab and is never sent to the server.
// This module has no runtime imports so it can be loaded by the Node test suite.
import type { CatalogItem, CatalogMedia, CatalogStatus, CatalogType } from "./model"

export type PreviewKind = "product" | "service" | "bundle"
export type PreviewSlice = { types: CatalogType[]; items: CatalogItem[]; media: Record<string, CatalogMedia[]> }
export type PreviewState = Record<PreviewKind, PreviewSlice>

const emptySlice = (): PreviewSlice => ({ types: [], items: [], media: {} })
const EMPTY: PreviewState = Object.freeze({ product: emptySlice(), service: emptySlice(), bundle: emptySlice() }) as PreviewState
let state: PreviewState = EMPTY
const listeners = new Set<() => void>()

function emit() { for (const listener of listeners) listener() }

export function subscribePreview(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function previewSnapshot(): PreviewState { return state }
export function previewServerSnapshot(): PreviewState { return EMPTY }
export function updatePreview(kind: PreviewKind, update: (slice: PreviewSlice) => PreviewSlice) {
  state = { ...state, [kind]: update(state[kind]) }
  emit()
}
export function clearPreview() { state = EMPTY; emit() }
export function previewIsEmpty(value: PreviewState = state) {
  return (Object.keys(value) as PreviewKind[]).every(kind => value[kind].types.length === 0 && value[kind].items.length === 0)
}

function cover(from: string, to: string, shape: "circles" | "bars" | "ring") {
  const marks = shape === "circles"
    ? "<circle cx='470' cy='120' r='150' fill='#fff' fill-opacity='.14'/><circle cx='170' cy='330' r='110' fill='#fff' fill-opacity='.1'/>"
    : shape === "bars"
      ? "<rect x='90' y='210' width='60' height='120' rx='14' fill='#fff' fill-opacity='.2'/><rect x='180' y='150' width='60' height='180' rx='14' fill='#fff' fill-opacity='.26'/><rect x='270' y='90' width='60' height='240' rx='14' fill='#fff' fill-opacity='.32'/><rect x='360' y='170' width='60' height='160' rx='14' fill='#fff' fill-opacity='.2'/>"
      : "<circle cx='320' cy='200' r='120' fill='none' stroke='#fff' stroke-opacity='.28' stroke-width='34'/><circle cx='320' cy='200' r='46' fill='#fff' fill-opacity='.2'/>"
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs><rect width='640' height='400' fill='url(#g)'/>${marks}</svg>`
  return "data:image/svg+xml," + encodeURIComponent(svg)
}

type DemoSeed = {
  kind: PreviewKind
  type: CatalogType
  rows: { code: string; name: string; name_en: string; category: string; status: CatalogStatus; price_mode: "fixed" | "quote"; amount: string | null; attributes: CatalogItem["attributes"]; published_at: string | null; covers: string[] }[]
}

const seeds: DemoSeed[] = [
  {
    kind: "product",
    type: { id: "demo-product-type", key: "demo_product", name: "نوع منتج تجريبي", version: 1, fields: [
      { key: "pack_size", label: "حجم العبوة", kind: "text", required: false },
      { key: "warranty_months", label: "أشهر الضمان", kind: "integer", required: false },
    ] },
    rows: [
      { code: "DEMO-P-001", name: "منتج تجريبي 01", name_en: "Demo product 01", category: "تصنيف تجريبي أ", status: "published", price_mode: "fixed", amount: "12500.00", attributes: { pack_size: "عبوة 1 لتر", warranty_months: 12 }, published_at: "2026-12-01T09:00:00.000Z", covers: [cover("#141848", "#ee952b", "circles"), cover("#1d6f5f", "#0f1136", "bars")] },
      { code: "DEMO-P-002", name: "منتج تجريبي 02", name_en: "Demo product 02", category: "تصنيف تجريبي ب", status: "ready", price_mode: "quote", amount: null, attributes: { pack_size: "عبوة 5 كجم", warranty_months: null }, published_at: null, covers: [cover("#2b6cb0", "#0f1136", "ring")] },
      { code: "DEMO-P-003", name: "منتج تجريبي 03", name_en: "Demo product 03", category: "تصنيف تجريبي أ", status: "draft", price_mode: "fixed", amount: "3200.50", attributes: { pack_size: null, warranty_months: 6 }, published_at: null, covers: [] },
      { code: "DEMO-P-004", name: "منتج تجريبي 04", name_en: "Demo product 04", category: "تصنيف تجريبي ج", status: "published", price_mode: "fixed", amount: "7800.00", attributes: { pack_size: "عبوة 500 مل", warranty_months: null }, published_at: "2026-12-02T13:30:00.000Z", covers: [cover("#7155a5", "#0f1136", "bars")] },
    ],
  },
  {
    kind: "service",
    type: { id: "demo-service-type", key: "demo_service", name: "نوع خدمة تجريبي", version: 1, fields: [
      { key: "on_site", label: "تقديم في الموقع", kind: "boolean", required: false },
      { key: "duration_days", label: "مدة التنفيذ (أيام)", kind: "integer", required: false },
    ] },
    rows: [
      { code: "DEMO-S-001", name: "خدمة تجريبية 01", name_en: "Demo service 01", category: "تصنيف تجريبي أ", status: "published", price_mode: "quote", amount: null, attributes: { on_site: true, duration_days: 3 }, published_at: "2026-12-01T10:15:00.000Z", covers: [cover("#0f1136", "#2b6cb0", "ring")] },
      { code: "DEMO-S-002", name: "خدمة تجريبية 02", name_en: "Demo service 02", category: "تصنيف تجريبي ب", status: "ready", price_mode: "fixed", amount: "45000.00", attributes: { on_site: false, duration_days: 7 }, published_at: null, covers: [cover("#ee952b", "#0f1136", "circles"), cover("#1d6f5f", "#141848", "bars")] },
      { code: "DEMO-S-003", name: "خدمة تجريبية 03", name_en: "Demo service 03", category: "تصنيف تجريبي أ", status: "draft", price_mode: "quote", amount: null, attributes: { on_site: true, duration_days: null }, published_at: null, covers: [] },
    ],
  },
  {
    kind: "bundle",
    type: { id: "demo-bundle-type", key: "demo_bundle", name: "نوع باقة تجريبي", version: 1, fields: [
      { key: "sessions", label: "عدد الزيارات", kind: "integer", required: false },
    ] },
    rows: [
      { code: "DEMO-B-001", name: "باقة تجريبية 01", name_en: "Demo bundle 01", category: "تصنيف تجريبي أ", status: "draft", price_mode: "fixed", amount: "90000.00", attributes: { sessions: 4 }, published_at: null, covers: [cover("#141848", "#7155a5", "circles")] },
    ],
  },
]

// Every demo row is labelled as demo content; the owner replaces it with real products and services.
export function buildDemoState(): PreviewState {
  const next: PreviewState = { product: emptySlice(), service: emptySlice(), bundle: emptySlice() }
  for (const seed of seeds) {
    const media: Record<string, CatalogMedia[]> = {}
    const items = seed.rows.map(row => {
      const id = "demo-" + row.code.toLowerCase()
      media[id] = row.covers.map((url, index) => ({ id: `${id}-media-${index + 1}`, item_id: id, media_kind: "image", source: "upload", url, mime_type: "image/svg+xml", size_bytes: null, title: "صورة تجريبية " + (index + 1), title_en: null, sort_order: index + 1 }))
      return {
        id, type_id: seed.type.id, code: row.code, name: row.name, name_en: row.name_en, category: row.category,
        description: "سجل تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", description_en: "Demo record for preview only.",
        price_mode: row.price_mode, amount: row.amount, currency_code: "YER", status: row.status,
        published_at: row.published_at, published_by: null, attributes: row.attributes, revision: 1, media_count: row.covers.length,
      } satisfies CatalogItem
    })
    next[seed.kind] = { types: [seed.type], items, media }
  }
  return next
}

export function loadPreviewDemo() { state = buildDemoState(); emit() }
