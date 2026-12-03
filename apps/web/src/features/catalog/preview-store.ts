// In-memory catalog used only while the backend is not connected. It never leaves the browser tab and is never sent
// to the server. Categories live in the panel settings; this store holds the items and their media.
// This module has no runtime imports so it can be loaded by the Node test suite.
import type { CatalogItem, CatalogMedia, CatalogStatus, CatalogKind } from "./model"
import type { Category } from "@/features/settings/model"

export type PreviewSlice = { items: CatalogItem[]; media: Record<string, CatalogMedia[]> }
export type PreviewState = Record<CatalogKind, PreviewSlice>

const emptySlice = (): PreviewSlice => ({ items: [], media: {} })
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
export function updatePreview(kind: CatalogKind, update: (slice: PreviewSlice) => PreviewSlice) {
  state = { ...state, [kind]: update(state[kind]) }
  emit()
}
export function clearPreview() { state = EMPTY; emit() }
export function previewIsEmpty(value: PreviewState = state) {
  return (Object.keys(value) as CatalogKind[]).every(kind => value[kind].items.length === 0)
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

// Demo categories show how a category and its properties look. They are flagged as demo and removed with the demo data.
export function demoCategories(): Record<CatalogKind, Category[]> {
  return {
    product: [
      { id: "demo-product-cat-1", key: "product_cat_1", name: "خزانات مياه", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "السعة", kind: "text", required: true, showInList: true },
        { key: "p_2", label: "عدد الطبقات", kind: "integer", required: false, showInList: true },
        { key: "p_3", label: "شامل الضمان", kind: "boolean", required: false },
      ] },
      { id: "demo-product-cat-2", key: "product_cat_2", name: "فلاتر ومعالجات مياه", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "نوع الفلتر", kind: "select", required: true, showInList: true, options: [{ value: "option_1", label: "تحلية" }, { value: "option_2", label: "رواسب" }, { value: "option_3", label: "كربون" }] },
        { key: "p_2", label: "عدد المراحل", kind: "integer", required: false, showInList: true },
      ] },
    ],
    service: [
      { id: "demo-service-cat-1", key: "service_cat_1", name: "تنظيف وتعقيم الخزانات", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "مدة التنفيذ (أيام)", kind: "integer", required: false, showInList: true },
        { key: "p_2", label: "في موقع العميل", kind: "boolean", required: false },
      ] },
      { id: "demo-service-cat-2", key: "service_cat_2", name: "صيانة الفلاتر", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات", kind: "integer", required: false, showInList: true },
      ] },
    ],
    bundle: [
      { id: "demo-bundle-cat-1", key: "bundle_cat_1", name: "باقات صيانة سنوية", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات السنوية", kind: "integer", required: false, showInList: true },
        { key: "p_2", label: "نسبة الخصم %", kind: "integer", required: false },
      ] },
    ],
  }
}

type DemoRow = { category: string; name: string; name_en: string; status: CatalogStatus; price_mode: "fixed" | "quote"; amount: string | null; attributes: CatalogItem["attributes"]; published_at: string | null; covers: string[] }
const rows: Record<CatalogKind, DemoRow[]> = {
  product: [
    { category: "demo-product-cat-1", name: "خزان مياه تجريبي 1000 لتر", name_en: "Demo water tank 1000 L", status: "published", price_mode: "fixed", amount: "125000.00", attributes: { p_1: "1000 لتر", p_2: 3, p_3: true }, published_at: "2026-12-01T09:00:00.000Z", covers: [cover("#141848", "#ee952b", "circles"), cover("#1d6f5f", "#0f1136", "bars")] },
    { category: "demo-product-cat-1", name: "خزان مياه تجريبي 5000 لتر", name_en: "Demo water tank 5000 L", status: "ready", price_mode: "quote", amount: null, attributes: { p_1: "5000 لتر", p_2: 4, p_3: true }, published_at: null, covers: [cover("#2b6cb0", "#0f1136", "ring")] },
    { category: "demo-product-cat-2", name: "فلتر مياه تجريبي 3 مراحل", name_en: "Demo 3-stage water filter", status: "draft", price_mode: "fixed", amount: "32000.50", attributes: { p_1: "option_2", p_2: 3 }, published_at: null, covers: [] },
    { category: "demo-product-cat-2", name: "فلتر مياه تجريبي 5 مراحل", name_en: "Demo 5-stage water filter", status: "published", price_mode: "fixed", amount: "78000.00", attributes: { p_1: "option_1", p_2: 5 }, published_at: "2026-12-02T13:30:00.000Z", covers: [cover("#7155a5", "#0f1136", "bars")] },
  ],
  service: [
    { category: "demo-service-cat-1", name: "خدمة تنظيف خزان تجريبية", name_en: "Demo tank cleaning service", status: "published", price_mode: "quote", amount: null, attributes: { p_1: 1, p_2: true }, published_at: "2026-12-01T10:15:00.000Z", covers: [cover("#0f1136", "#2b6cb0", "ring")] },
    { category: "demo-service-cat-1", name: "خدمة تعقيم خزان تجريبية", name_en: "Demo tank sanitizing service", status: "ready", price_mode: "fixed", amount: "45000.00", attributes: { p_1: 2, p_2: true }, published_at: null, covers: [cover("#ee952b", "#0f1136", "circles"), cover("#1d6f5f", "#141848", "bars")] },
    { category: "demo-service-cat-2", name: "خدمة صيانة فلاتر تجريبية", name_en: "Demo filter maintenance service", status: "draft", price_mode: "quote", amount: null, attributes: { p_1: 2 }, published_at: null, covers: [] },
  ],
  bundle: [
    { category: "demo-bundle-cat-1", name: "باقة صيانة سنوية تجريبية", name_en: "Demo annual maintenance bundle", status: "draft", price_mode: "fixed", amount: "90000.00", attributes: { p_1: 4, p_2: 15 }, published_at: null, covers: [cover("#141848", "#7155a5", "circles")] },
  ],
}
const prefixes: Record<CatalogKind, string> = { product: "PRD", service: "SRV", bundle: "BND" }

// Every demo item is labelled as demo content; the owner replaces it with real products and services.
export function buildDemoState(): PreviewState {
  const next: PreviewState = { product: emptySlice(), service: emptySlice(), bundle: emptySlice() }
  for (const kind of Object.keys(rows) as CatalogKind[]) {
    const media: Record<string, CatalogMedia[]> = {}
    const items = rows[kind].map((row, index) => {
      const id = "demo-" + kind + "-" + (index + 1)
      const code = prefixes[kind] + "-" + String(index + 1).padStart(4, "0")
      media[id] = row.covers.map((url, position) => ({ id: `${id}-media-${position + 1}`, item_id: id, media_kind: "image", source: "upload", url, mime_type: "image/svg+xml", size_bytes: null, title: "صورة تجريبية " + (position + 1), title_en: null, sort_order: position + 1 }))
      return {
        id, type_id: row.category, code, name: row.name, name_en: row.name_en, category: null,
        description: "عنصر تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", description_en: "Demo item for preview only.",
        price_mode: row.price_mode, amount: row.amount, currency_code: "YER", status: row.status,
        published_at: row.published_at, published_by: null, attributes: row.attributes, revision: 1, media_count: row.covers.length,
      } satisfies CatalogItem
    })
    next[kind] = { items, media }
  }
  return next
}
