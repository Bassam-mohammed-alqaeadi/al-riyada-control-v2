// In-memory catalog used only while the backend is not connected. It never leaves the browser tab and is never sent
// to the server. Categories live in the panel settings; this store holds the items and their media.
// This module has no runtime imports so it can be loaded by the Node test suite.
import type { AttributeValue, CatalogItem, CatalogMedia, CatalogStatus, CatalogKind, MediaKind } from "./model"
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

// Demo rows and demo pictures are removed; whatever the owner entered himself stays.
const withoutDemo = (slice: PreviewSlice): PreviewSlice => {
  const media = Object.fromEntries(Object.entries(slice.media)
    .map(([key, list]) => [key, list.filter(entry => !entry.id.startsWith("demo-"))] as const)
    .filter(([, list]) => list.length > 0))
  return { items: slice.items.filter(item => !item.id.startsWith("demo-")), media }
}
export function clearDemoPreview() {
  state = { product: withoutDemo(state.product), service: withoutDemo(state.service), bundle: withoutDemo(state.bundle) }
  emit()
}
export function replacePreview(next: PreviewState) { state = next; emit() }

// Reading back what was stored in the browser or supplied in a backup file: anything that does not fit the item or
// media shape is dropped, so a damaged store can never break the panel.
const KINDS: CatalogKind[] = ["product", "service", "bundle"]
const STATUSES: CatalogStatus[] = ["draft", "ready", "published", "archived"]
const MEDIA_KINDS: MediaKind[] = ["image", "video", "document"]
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : null
const optional = (value: unknown, max: number) => value === null || value === undefined ? null : text(value, max)
const count = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null

function cleanItem(value: unknown): CatalogItem | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80), typeId = text(value.type_id, 80), code = text(value.code, 80), name = text(value.name, 160)
  if (!id || !typeId || !code || !name) return null
  if (value.price_mode !== "fixed" && value.price_mode !== "quote") return null
  if (!STATUSES.includes(value.status as CatalogStatus)) return null
  const amount = optional(value.amount, 40)
  if (value.price_mode === "fixed" && amount === null) return null
  if (!isRecord(value.attributes)) return null
  const attributes: Record<string, AttributeValue> = {}
  for (const [key, entry] of Object.entries(value.attributes).slice(0, 100)) {
    if (key.length > 80) continue
    if (entry === null || typeof entry === "boolean" || (typeof entry === "number" && Number.isFinite(entry))) attributes[key] = entry
    else if (typeof entry === "string" && entry.length <= 1000) attributes[key] = entry
  }
  return {
    id, type_id: typeId, code, name,
    name_en: optional(value.name_en, 160), category: optional(value.category, 120),
    description: optional(value.description, 5000), description_en: optional(value.description_en, 5000),
    price_mode: value.price_mode, amount, currency_code: text(value.currency_code, 3) ?? "YER",
    status: value.status as CatalogStatus, published_at: optional(value.published_at, 40), published_by: optional(value.published_by, 160),
    attributes, revision: count(value.revision) ?? 1, media_count: count(value.media_count) ?? 0,
    // Items stored before the owner could switch media off show everything they have.
    show_images: value.show_images !== false, show_videos: value.show_videos !== false,
  }
}

// Local demo pictures shipped with the preview (public/demo/*.webp). The only relative paths ever accepted:
// same-origin files inside /demo/, with a plain file name and a webp extension. Anything else relative —
// another folder, a parent step, a query string, another extension — is dropped, so a stored or pasted path
// can never point the preview at another file on the site. Pure: unit-tested in tests/foundation.test.mjs.
export function isLocalDemoAsset(url: string): boolean {
  return /^\/demo\/[A-Za-z0-9._-]+\.webp$/.test(url)
}

function cleanMedia(value: unknown): CatalogMedia | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80), itemId = text(value.item_id, 80), url = text(value.url, 16_000_000)
  if (!id || !itemId || !url || !(isLocalDemoAsset(url) || /^(https:\/\/|data:(image|video|application\/pdf)\/|blob:)/.test(url))) return null
  if (!MEDIA_KINDS.includes(value.media_kind as MediaKind)) return null
  if (value.source !== "upload" && value.source !== "external") return null
  return {
    id, item_id: itemId, media_kind: value.media_kind as MediaKind, source: value.source, url,
    mime_type: optional(value.mime_type, 160), size_bytes: count(value.size_bytes),
    title: optional(value.title, 200), title_en: optional(value.title_en, 200), sort_order: count(value.sort_order) ?? 0,
    alt: optional(value.alt, 200),
    thumb_url: imageUrl(value.thumb_url), poster_url: imageUrl(value.poster_url),
  }
}

// The small copy of an image and the poster of a video are pictures; nothing else is accepted for them.
function imageUrl(value: unknown): string | null {
  const url = optional(value, 16_000_000)
  return url && (isLocalDemoAsset(url) || /^(https:\/\/|data:image\/)/.test(url)) ? url : null
}


/** A complete, well-formed state, or null when the stored value is not one. Invalid items and media are dropped. */
export function sanitizePreviewState(value: unknown): PreviewState | null {
  if (!isRecord(value)) return null
  const next: PreviewState = { product: emptySlice(), service: emptySlice(), bundle: emptySlice() }
  for (const kind of KINDS) {
    const slice = value[kind]
    if (!isRecord(slice) || !Array.isArray(slice.items) || !isRecord(slice.media)) return null
    const items = slice.items.map(cleanItem).filter((item): item is CatalogItem => item !== null)
    const media: Record<string, CatalogMedia[]> = {}
    for (const [itemId, list] of Object.entries(slice.media)) {
      if (itemId.length > 80 || !Array.isArray(list)) continue
      const clean = list.map(cleanMedia).filter((entry): entry is CatalogMedia => entry !== null).slice(0, 20)
      if (clean.length) media[itemId] = clean
    }
    next[kind] = { items, media }
  }
  return next
}
// Empty means no items and no media at all, the website's own pictures included: loading the demo replaces the slices.
export function previewIsEmpty(value: PreviewState = state) {
  return (Object.keys(value) as CatalogKind[]).every(kind => value[kind].items.length === 0 && Object.keys(value[kind].media).length === 0)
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

// Demo categories show how a category and its properties look in a pest-control and environmental services
// business. They are flagged as demo and removed with the demo data; the owner replaces them with his own.
export function demoCategories(): Record<CatalogKind, Category[]> {
  return {
    product: [
      { id: "demo-product-cat-1", key: "product_cat_1", name: "مبيدات منزلية", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "الشكل", kind: "select", required: true, showInList: true, options: [{ value: "option_1", label: "بخاخ" }, { value: "option_2", label: "جل" }, { value: "option_3", label: "طعم" }] },
        { key: "p_2", label: "الوزن أو الحجم", kind: "text", required: false, showInList: true },
        { key: "p_3", label: "مناسب للاستخدام المنزلي", kind: "boolean", required: false },
      ] },
      { id: "demo-product-cat-2", key: "product_cat_2", name: "معدات الوقاية", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "النوع", kind: "text", required: true, showInList: true },
        { key: "p_2", label: "العدد في العبوة", kind: "integer", required: false, showInList: true },
      ] },
    ],
    service: [
      { id: "demo-service-cat-1", key: "service_cat_1", name: "مكافحة الحشرات الزاحفة", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "مدة التنفيذ (دقيقة)", kind: "integer", required: false, showInList: true },
        { key: "p_2", label: "عدد الزيارات", kind: "integer", required: true, showInList: true },
        { key: "p_3", label: "في موقع العميل", kind: "boolean", required: false },
      ] },
      { id: "demo-service-cat-2", key: "service_cat_2", name: "مكافحة بق الفراش", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات", kind: "integer", required: true, showInList: true },
        { key: "p_2", label: "معالجة بالبخار", kind: "boolean", required: false },
      ] },
      { id: "demo-service-cat-3", key: "service_cat_3", name: "مكافحة القوارض", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات", kind: "integer", required: true, showInList: true },
        { key: "p_2", label: "سد الفتحات", kind: "boolean", required: false },
      ] },
      { id: "demo-service-cat-4", key: "service_cat_4", name: "مكافحة النمل الأبيض (الأرضة)", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "نوع المعالجة", kind: "select", required: true, showInList: true, options: [{ value: "option_1", label: "قبل البناء" }, { value: "option_2", label: "بعد البناء" }] },
        { key: "p_2", label: "عدد الزيارات", kind: "integer", required: false },
      ] },
      { id: "demo-service-cat-5", key: "service_cat_5", name: "مكافحة الحشرات الطائرة", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات", kind: "integer", required: true, showInList: true },
      ] },
      { id: "demo-service-cat-6", key: "service_cat_6", name: "التعقيم والتطهير", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "المساحة (م²)", kind: "integer", required: false, showInList: true },
        { key: "p_2", label: "في موقع العميل", kind: "boolean", required: false },
      ] },
      { id: "demo-service-cat-7", key: "service_cat_7", name: "تبخير الحبوب المخزنة", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "نوع الحبوب", kind: "select", required: true, showInList: true, options: [{ value: "option_1", label: "قمح" }, { value: "option_2", label: "ذرة" }, { value: "option_3", label: "أرز" }] },
        { key: "p_2", label: "الكمية (طن)", kind: "integer", required: false, showInList: true },
        { key: "p_3", label: "في موقع العميل", kind: "boolean", required: false },
      ] },
    ],
    bundle: [
      { id: "demo-bundle-cat-1", key: "bundle_cat_1", name: "عقود وباقات", description: "تصنيف تجريبي للمعاينة فقط.", demo: true, fields: [
        { key: "p_1", label: "عدد الزيارات السنوية", kind: "integer", required: true, showInList: true },
        { key: "p_2", label: "نسبة الخصم %", kind: "integer", required: false, showInList: true },
      ] },
    ],
  }
}

type DemoRow = { category: string; name: string; name_en: string; description: string; status: CatalogStatus; price_mode: "fixed" | "quote"; amount: string | null; attributes: CatalogItem["attributes"]; published_at: string | null; covers: string[] }
const rows: Record<CatalogKind, DemoRow[]> = {
  product: [
    { category: "demo-product-cat-1", name: "بخاخ حشرات منزلي (تجريبي)", name_en: "Demo household insect spray", description: "منتج تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", status: "published", price_mode: "fixed", amount: "3500.00", attributes: { p_1: "option_1", p_2: "500 مل", p_3: true }, published_at: "2026-12-01T09:00:00.000Z", covers: ["/demo/prd-spray.webp"] },
    { category: "demo-product-cat-1", name: "جل للصراصير (تجريبي)", name_en: "Demo cockroach gel", description: "منتج تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", status: "published", price_mode: "fixed", amount: "2500.00", attributes: { p_1: "option_2", p_2: "30 جم", p_3: true }, published_at: "2026-12-02T13:30:00.000Z", covers: ["/demo/prd-gel.webp"] },
    { category: "demo-product-cat-1", name: "طعم للفئران (تجريبي)", name_en: "Demo rodent bait", description: "منتج تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", status: "ready", price_mode: "fixed", amount: "4000.00", attributes: { p_1: "option_3", p_2: "100 جم", p_3: false }, published_at: null, covers: ["/demo/prd-bait.webp"] },
    { category: "demo-product-cat-2", name: "شبك حماية من الحشرات (تجريبي)", name_en: "Demo insect screen", description: "منتج تجريبي للمعاينة فقط؛ لا يُحفظ ولا يُنشر.", status: "published", price_mode: "fixed", amount: "6500.00", attributes: { p_1: "شبك نافذة", p_2: 1 }, published_at: "2026-12-02T16:10:00.000Z", covers: ["/demo/prd-screen.webp"] },
  ],
  service: [
    { category: "demo-service-cat-1", name: "مكافحة الصراصير (تجريبي)", name_en: "Demo cockroach control", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر. السعر بعد المعاينة.", status: "published", price_mode: "quote", amount: null, attributes: { p_1: 60, p_2: 1, p_3: true }, published_at: "2026-12-01T10:15:00.000Z", covers: ["/demo/svc-cockroaches.webp"] },
    { category: "demo-service-cat-1", name: "مكافحة النمل (تجريبي)", name_en: "Demo ant control", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "7000.00", attributes: { p_1: 45, p_2: 1, p_3: true }, published_at: "2026-12-01T11:00:00.000Z", covers: ["/demo/svc-ants.webp"] },
    { category: "demo-service-cat-2", name: "مكافحة بق الفراش (تجريبي)", name_en: "Demo bed bug control", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر. السعر بعد المعاينة.", status: "published", price_mode: "quote", amount: null, attributes: { p_1: 2, p_2: true }, published_at: "2026-12-01T12:20:00.000Z", covers: ["/demo/svc-bedbugs.webp"] },
    { category: "demo-service-cat-3", name: "مكافحة الفئران (تجريبي)", name_en: "Demo rodent control", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "15000.00", attributes: { p_1: 2, p_2: true }, published_at: "2026-12-02T09:40:00.000Z", covers: ["/demo/svc-rodents.webp"] },
    { category: "demo-service-cat-4", name: "معالجة النمل الأبيض (تجريبي)", name_en: "Demo termite treatment", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر. السعر بعد المعاينة.", status: "published", price_mode: "quote", amount: null, attributes: { p_1: "option_2", p_2: 2 }, published_at: "2026-12-02T10:05:00.000Z", covers: ["/demo/svc-termites.webp"] },
    { category: "demo-service-cat-5", name: "رش البعوض والذباب (تجريبي)", name_en: "Demo mosquito and fly spraying", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "9000.00", attributes: { p_1: 1 }, published_at: "2026-12-02T11:30:00.000Z", covers: ["/demo/svc-mosquitoes.webp"] },
    { category: "demo-service-cat-6", name: "تعقيم منزل (تجريبي)", name_en: "Demo home sanitizing", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "draft", price_mode: "fixed", amount: "12000.00", attributes: { p_1: 120, p_2: true }, published_at: null, covers: ["/demo/svc-home-disinfection.webp"] },
    { category: "demo-service-cat-7", name: "تبخير الحبوب المخزنة (تجريبي)", name_en: "Demo stored-grain fumigation", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر. السعر بعد المعاينة.", status: "published", price_mode: "quote", amount: null, attributes: { p_1: "option_1", p_2: 5, p_3: true }, published_at: "2026-12-02T12:45:00.000Z", covers: ["/demo/svc-grain-fumigation.webp"] },
    { category: "demo-service-cat-6", name: "تعقيم خزانات المياه (تجريبي)", name_en: "Demo water tank sanitizing", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "10000.00", attributes: { p_1: 6, p_2: true }, published_at: "2026-12-03T08:20:00.000Z", covers: ["/demo/svc-water-tank.webp"] },
    { category: "demo-service-cat-5", name: "رش الحدائق (تجريبي)", name_en: "Demo garden spraying", description: "خدمة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر. عنصر مؤرشف يظهر في اللوحة فقط.", status: "archived", price_mode: "fixed", amount: "8000.00", attributes: { p_1: 2 }, published_at: null, covers: ["/demo/svc-garden.webp"] },
  ],
  bundle: [
    { category: "demo-bundle-cat-1", name: "باقة زيارة واحدة (تجريبي)", name_en: "Demo single-visit plan", description: "باقة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "7000.00", attributes: { p_1: 1, p_2: 0 }, published_at: "2026-12-01T08:00:00.000Z", covers: ["/demo/svc-cockroaches.webp"] },
    { category: "demo-bundle-cat-1", name: "باقة نصف سنوية (تجريبي)", name_en: "Demo half-year plan", description: "باقة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "18900.00", attributes: { p_1: 3, p_2: 10 }, published_at: "2026-12-01T08:10:00.000Z", covers: ["/demo/svc-bedbugs.webp"] },
    { category: "demo-bundle-cat-1", name: "عقد سنوي للمنازل (تجريبي)", name_en: "Demo annual home contract", description: "باقة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "33600.00", attributes: { p_1: 6, p_2: 20 }, published_at: "2026-12-01T08:20:00.000Z", covers: ["/demo/svc-home-disinfection.webp"] },
    { category: "demo-bundle-cat-1", name: "باقة المنشآت التجارية (تجريبي)", name_en: "Demo commercial premises plan", description: "باقة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "published", price_mode: "fixed", amount: "48000.00", attributes: { p_1: 12, p_2: 15 }, published_at: "2026-12-03T09:00:00.000Z", covers: ["/demo/svc-grain-fumigation.webp"] },
    { category: "demo-bundle-cat-1", name: "باقة موسمية (تجريبي)", name_en: "Demo seasonal plan", description: "باقة تجريبية للمعاينة فقط؛ لا تُحفظ ولا تُنشر.", status: "ready", price_mode: "fixed", amount: "14000.00", attributes: { p_1: 2, p_2: 5 }, published_at: null, covers: ["/demo/svc-mosquitoes.webp"] },
  ],
}
const prefixes: Record<CatalogKind, string> = { product: "PRD", service: "SRV", bundle: "BND" }

// The website's own media places, shown with the demo: one picture for the home hero and the two pictures of each
// demo case. The place names are the reserved identifiers of site/model.ts (SITE_HERO_SLOT and siteCaseSlot).
function demoSiteMedia(): Record<string, CatalogMedia[]> {
  const picture = (slot: string, order: number, url: string, title: string): CatalogMedia => ({
    id: "demo-" + slot + "-" + order, item_id: slot, media_kind: "image", source: "upload", url,
    mime_type: url.endsWith(".webp") ? "image/webp" : "image/svg+xml",
    size_bytes: null, title, title_en: null, sort_order: order, alt: title, thumb_url: null, poster_url: null,
  })
  return {
    "site-hero": [picture("site-hero", 1, cover("#0f1136", "#1d6f5f", "ring"), "صورة تجريبية لواجهة الصفحة الرئيسية")],
    "site-case-demo-case-1": [
      picture("site-case-demo-case-1", 1, "/demo/case1-before.webp", "صورة تجريبية: قبل التنفيذ"),
      picture("site-case-demo-case-1", 2, "/demo/case1-after.webp", "صورة تجريبية: بعد التنفيذ"),
    ],
    "site-case-demo-case-2": [
      picture("site-case-demo-case-2", 1, "/demo/case2-before.webp", "صورة تجريبية: قبل التنفيذ"),
      picture("site-case-demo-case-2", 2, "/demo/case2-after.webp", "صورة تجريبية: بعد التنفيذ"),
    ],
  }
}

// Every demo item is labelled as demo content; the owner replaces it with real products and services.
export function buildDemoState(): PreviewState {
  const next: PreviewState = { product: emptySlice(), service: emptySlice(), bundle: emptySlice() }
  for (const kind of Object.keys(rows) as CatalogKind[]) {
    const media: Record<string, CatalogMedia[]> = {}
    const items = rows[kind].map((row, index) => {
      const id = "demo-" + kind + "-" + (index + 1)
      const code = prefixes[kind] + "-" + String(index + 1).padStart(4, "0")
      media[id] = row.covers.map((url, position) => ({ id: `${id}-media-${position + 1}`, item_id: id, media_kind: "image", source: "upload", url, mime_type: url.endsWith(".webp") ? "image/webp" : "image/svg+xml", size_bytes: null, title: "صورة تجريبية " + (position + 1), title_en: null, sort_order: position + 1, alt: "صورة تجريبية " + (position + 1), thumb_url: null, poster_url: null }))
      return {
        id, type_id: row.category, code, name: row.name, name_en: row.name_en, category: null,
        description: row.description, description_en: "Demo item for preview only.",
        price_mode: row.price_mode, amount: row.amount, currency_code: "YER", status: row.status,
        published_at: row.published_at, published_by: null, attributes: row.attributes, revision: 1, media_count: row.covers.length,
        show_images: true, show_videos: true,
      } satisfies CatalogItem
    })
    next[kind] = { items, media }
  }
  next.service = { ...next.service, media: { ...next.service.media, ...demoSiteMedia() } }
  return next
}
