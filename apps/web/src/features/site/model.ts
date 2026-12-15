// Public website logic: what a visitor may see and how it is labelled. Only published catalog items are public, and
// nothing here invents company facts — every statement comes from the owner's settings or from the catalog.
// This module has no runtime imports so the Node test suite can load it; other modules are imported for types only.
import type { AttributeValue, CatalogField, CatalogItem, CatalogKind, CatalogMedia } from "@/features/catalog/model"
import type { Category, Company, DisplayLimits, PanelSettings, WebsitePageId } from "@/features/settings/model"
import type { PreviewState } from "@/features/catalog/preview-store"
import type { SaleRequest } from "@/features/business/model"

export const sitePageHrefs: Record<WebsitePageId, string> = { home: "/", about: "/about", products: "/products", services: "/services", bundles: "/bundles", faq: "/faq", contact: "/contact", works: "/works" }
export const sitePageLabels: Record<WebsitePageId, string> = { home: "الرئيسية", about: "من نحن", products: "المنتجات", services: "الخدمات", bundles: "الباقات", faq: "الأسئلة الشائعة", contact: "تواصل معنا", works: "أعمالنا" }
export const KINDS: CatalogKind[] = ["product", "service", "bundle"]
export const kindRoute: Record<CatalogKind, string> = { product: "/products", service: "/services", bundle: "/bundles" }
export const kindWords: Record<CatalogKind, string> = { product: "منتج", service: "خدمة", bundle: "باقة" }
export const kindPlural: Record<CatalogKind, string> = { product: "منتجات", service: "خدمات", bundle: "باقات" }

const kindCountWords: Record<CatalogKind, [string, string, string, string]> = {
  product: ["منتج واحد", "منتجان", "منتجات", "منتج"],
  service: ["خدمة واحدة", "خدمتان", "خدمات", "خدمة"],
  bundle: ["باقة واحدة", "باقتان", "باقات", "باقة"],
}

/** A count with the right Arabic form: one, two, a few (3–10) or many. */
export function countLabel(count: number, words: [string, string, string, string]): string {
  const [one, two, few, many] = words
  if (count === 1) return one
  if (count === 2) return two
  return count + " " + (count >= 3 && count <= 10 ? few : many)
}
export function kindCount(kind: CatalogKind, count: number): string {
  return countLabel(count, kindCountWords[kind])
}
export function areaCount(count: number): string {
  return countLabel(count, ["منطقة واحدة", "منطقتين", "مناطق", "منطقة"])
}

export type SitePage = { id: WebsitePageId; href: string; label: string }

// Media of the website itself rather than of an item: the picture or video of the hero, and the two pictures of
// every before/after case. They are kept with the catalog media under reserved identifiers, so they are stored,
// backed up and restored with it and never appear as items.
export const SITE_HERO_SLOT = "site-hero"
export const siteCaseSlot = (id: string) => "site-case-" + id

/** The media of one website slot, in the owner's order. */
export function slotMedia(state: PreviewState, slot: string): CatalogMedia[] {
  return [...(state.service.media[slot] ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

/** One display limit as the owner set it in «الموقع ← الرئيسية ← حدود العرض» (defaults: 4 منتجات، 3 باقات، 5 أسئلة، 6 روابط). */
export function displayLimit(settings: PanelSettings, key: keyof DisplayLimits): number {
  return settings.website.displayLimits[key]
}

/** Whether a hero-button target has anything to show: a list page with nothing published, or works with no case,
 *  hides the second button instead of sending the visitor to an empty page. */
export function heroTargetAvailable(settings: PanelSettings, state: PreviewState, target: string): boolean {
  if (target === "/services") return categoryViews(settings, state, "service").length > 0
  if (target === "/products") return itemViews(settings, state, "product").length > 0
  if (target === "/bundles") return itemViews(settings, state, "bundle").length > 0
  if (target === "/works") return caseViews(settings, state).length > 0
  return true
}

/** The hero buttons as the owner wrote them: the first always shows, the second only when it has words and its
 *  target has something to show. */
export function heroButtons(settings: PanelSettings, state: PreviewState): { primary: { label: string; href: string }; secondary: { label: string; href: string } | null } {
  const secondary = settings.website.heroSecondaryLabel.trim()
    ? heroTargetAvailable(settings, state, settings.website.heroSecondaryTarget)
      ? { label: settings.website.heroSecondaryLabel, href: settings.website.heroSecondaryTarget }
      : null
    : null
  return { primary: { label: settings.website.heroPrimaryLabel, href: settings.website.heroPrimaryTarget }, secondary }
}

/** The picture or video the owner put in the hero; nothing when he put none or switched it off. */
export function heroMedia(settings: PanelSettings, state: PreviewState): CatalogMedia | undefined {
  return settings.website.showHeroMedia ? slotMedia(state, SITE_HERO_SLOT)[0] : undefined
}

export type CaseView = { id: string; title: string; text: string; before: CatalogMedia; after: CatalogMedia }

/** The before/after cases that have both pictures; the first picture is before and the second is after. */
export function caseViews(settings: PanelSettings, state: PreviewState): CaseView[] {
  if (!settings.website.showWorks) return []
  return settings.website.cases.flatMap(entry => {
    const images = slotMedia(state, siteCaseSlot(entry.id)).filter(media => media.media_kind === "image")
    return images.length >= 2 ? [{ id: entry.id, title: entry.title, text: entry.text, before: images[0], after: images[1] }] : []
  })
}

/** Navigation entries, in the order the owner arranged them. The works page is offered only when it has cases. */
export function sitePages(settings: PanelSettings, state?: PreviewState): SitePage[] {
  const works = settings.website.showWorks && settings.website.cases.length > 0 && (!state || caseViews(settings, state).length > 0)
  return settings.website.pages.filter(page => page.visible && (page.id !== "works" || works)).map(page => ({ id: page.id, href: sitePageHrefs[page.id], label: sitePageLabels[page.id] }))
}

export function pageVisible(settings: PanelSettings, id: WebsitePageId): boolean {
  return settings.website.pages.find(page => page.id === id)?.visible === true
}

/** The navigation entry a path belongs to; category and item pages keep their section highlighted. */
export function activePage(pathname: string): WebsitePageId | null {
  if (pathname === "/") return "home"
  return (Object.keys(sitePageHrefs) as WebsitePageId[]).find(id => id !== "home" && (pathname === sitePageHrefs[id] || pathname.startsWith(sitePageHrefs[id] + "/"))) ?? null
}

/** Only published items are public; drafts, ready and archived items never leave the panel. */
export function publishedItems(state: PreviewState, kind: CatalogKind): CatalogItem[] {
  return state[kind].items.filter(item => item.status === "published")
}

export type CategoryView = { category: Category; items: CatalogItem[] }

/** Categories that have at least one published item, in the owner's order. Empty categories are not offered. */
export function categoryViews(settings: PanelSettings, state: PreviewState, kind: CatalogKind): CategoryView[] {
  const items = publishedItems(state, kind)
  return settings.categories[kind]
    .map(category => ({ category, items: items.filter(item => item.type_id === category.id) }))
    .filter(view => view.items.length > 0)
}

export function findCategoryView(settings: PanelSettings, state: PreviewState, kind: CatalogKind, id: string): CategoryView | undefined {
  return categoryViews(settings, state, kind).find(view => view.category.id === id)
}

export function itemMedia(state: PreviewState, kind: CatalogKind, id: string): CatalogMedia[] {
  return [...(state[kind].media[id] ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

export type ItemView = { kind: CatalogKind; item: CatalogItem; category: Category | undefined; media: CatalogMedia[] }

/** The media a visitor may see for one item: what the owner switched on for the whole site and for this item. */
export function visibleMedia(settings: PanelSettings, item: CatalogItem, media: CatalogMedia[]): CatalogMedia[] {
  return media.filter(entry => entry.media_kind === "document"
    || (entry.media_kind === "image" ? settings.website.showGallery && item.show_images !== false : settings.website.showVideos && item.show_videos !== false))
}

/** Every published item of one kind with its category and the media the owner shows, in catalog order. */
export function itemViews(settings: PanelSettings, state: PreviewState, kind: CatalogKind): ItemView[] {
  return publishedItems(state, kind).map(item => ({ kind, item, category: settings.categories[kind].find(category => category.id === item.type_id), media: visibleMedia(settings, item, itemMedia(state, kind, item.id)) }))
}

export type CatalogSort = "default" | "price-asc" | "price-desc" | "name"
export const CATALOG_SORTS: CatalogSort[] = ["default", "price-asc", "price-desc", "name"]
export const catalogSortLabels: Record<CatalogSort, string> = { default: "الافتراضي", "price-asc": "السعر: الأقل أولاً", "price-desc": "السعر: الأعلى أولاً", name: "الاسم (أ–ي)" }

/** The views in the order the visitor asked for. An item without a fixed price keeps its place at the end of a price order. */
export function sortViews(views: ItemView[], sort: CatalogSort): ItemView[] {
  if (sort === "default") return views
  const amount = (view: ItemView) => {
    if (view.item.price_mode !== "fixed" || view.item.amount === null) return null
    const value = Number(view.item.amount)
    return Number.isFinite(value) ? value : null
  }
  return [...views].sort((first, second) => {
    if (sort === "name") return first.item.name.localeCompare(second.item.name, "ar")
    const a = amount(first), b = amount(second)
    if (a === null && b === null) return 0
    if (a === null) return 1
    if (b === null) return -1
    return sort === "price-asc" ? a - b : b - a
  })
}

export function findItem(settings: PanelSettings, state: PreviewState, id: string): ItemView | undefined {
  for (const kind of KINDS) {
    const view = itemViews(settings, state, kind).find(entry => entry.item.id === id)
    if (view) return view
  }
  return undefined
}

export function coverImage(media: CatalogMedia[]): CatalogMedia | undefined {
  return media.find(entry => entry.media_kind === "image")
}

const amountPattern = /^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/

// Same rule as the catalog: thousands separators, trailing zeros after the decimal dropped.
export function formatAmount(amount: string | null): string {
  if (amount === null || !amountPattern.test(amount)) return amount ?? "—"
  const [whole, fraction] = amount.split(".")
  return new Intl.NumberFormat("en-US").format(Number(whole)) + (fraction && Number(fraction) > 0 ? "." + fraction : "")
}

export function hasFixedPrice(item: CatalogItem): boolean {
  return item.price_mode === "fixed" && item.amount !== null && amountPattern.test(item.amount)
}

/** What the visitor sees for the price: the amount, "السعر عند الطلب" when the owner hides prices, or "حسب الطلب". */
export function priceLabel(item: CatalogItem, currency: string, showPrices: boolean): string {
  if (!hasFixedPrice(item)) return "حسب الطلب"
  return showPrices ? formatAmount(item.amount) + " " + currency : "السعر عند الطلب"
}

function valueText(field: CatalogField, value: AttributeValue | undefined): string {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "نعم" : "لا"
  if (field.kind === "select") return field.options?.find(option => option.value === value)?.label ?? String(value)
  return String(value)
}

/** The category's properties that this item has filled in, in the order the owner defined them. */
export function propertyRows(category: Category | undefined, item: CatalogItem): { label: string; value: string }[] {
  if (!category) return []
  return category.fields
    .map(field => ({ label: field.label, value: valueText(field, item.attributes[field.key]) }))
    .filter(row => row.value !== "—")
}

/** Search text without case, Arabic diacritics or the common letter variants, so "مكافحه" finds "مكافحة". */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
}

/** Whether a text answers a search: every word of the query is found in it, without case, diacritics or letter variants. */
export function matchesText(text: string, query: string): boolean {
  const needle = normalizeSearch(query)
  if (!needle) return true
  const haystack = normalizeSearch(text)
  return needle.split(" ").every(word => haystack.includes(word))
}

/** Whether an item answers a search: its names, its description or the name of its category. */
export function matchesQuery(view: ItemView, query: string): boolean {
  return matchesText([view.item.name, view.item.name_en ?? "", view.item.description ?? "", view.category?.name ?? ""].join(" "), query)
}

// ---- Interactive tools of the site. Each one works on the owner's own data and says nothing the owner did not enter. ----

/** The area of the owner's list the visitor typed, when it is one of them; nothing when it is not listed. */
export function matchCoverage(areas: string[], text: string): string | null {
  const needle = normalizeSearch(text)
  if (!needle) return null
  return areas.find(area => normalizeSearch(area) === needle) ?? null
}

/** The services the guide offers for the answers: inside the chosen category (or all of them), and only the priced
 *  ones when the visitor asked for prices. Priced services come first. */
export function guideServices(views: ItemView[], categoryId: string | null, pricedOnly: boolean): ItemView[] {
  const inCategory = categoryId ? views.filter(view => view.item.type_id === categoryId) : views
  const list = pricedOnly ? inCategory.filter(view => hasFixedPrice(view.item)) : inCategory
  return [...list].sort((a, b) => Number(hasFixedPrice(b.item)) - Number(hasFixedPrice(a.item)))
}

/** What a number of one priced item costs at the owner's price; nothing when the item has no fixed price. */
export function estimateTotal(item: CatalogItem, qty: number): number | null {
  if (!hasFixedPrice(item) || !Number.isInteger(qty) || qty < 1 || qty > 100000) return null
  return Math.round(Number(item.amount) * qty * 100) / 100
}

/** A link to the request form with an item, its quantity and the visitor's area filled in. */
export function requestHref(options: { item?: string; qty?: number; area?: string }): string {
  const query = new URLSearchParams()
  if (options.item) query.set("item", options.item)
  if (options.qty && options.qty > 1) query.set("qty", String(options.qty))
  if (options.area?.trim()) query.set("area", options.area.trim())
  const text = query.toString()
  return text ? "/request?" + text : "/request"
}

export const TRACK_HREF = "/track"

/** A link to the request tracking page, with the reference filled in when the visitor already has it. */
export function trackHref(reference?: string): string {
  return reference ? TRACK_HREF + "?ref=" + encodeURIComponent(reference) : TRACK_HREF
}

const arabicIndic = "٠١٢٣٤٥٦٧٨٩"
const extendedArabic = "۰۱۲۳۴۵۶۷۸۹"

/** Digits typed on any of the Arabic keyboards, as Latin digits. */
export function toLatinDigits(text: string): string {
  return text.replace(/[٠-٩]/g, digit => String(arabicIndic.indexOf(digit))).replace(/[۰-۹]/g, digit => String(extendedArabic.indexOf(digit)))
}

/** A reference as it is compared: Latin digits, capitals, nothing but letters and digits (RQ-0001 and rq 0001 are the same). */
export function normalizeReference(text: string): string {
  return toLatinDigits(text).toUpperCase().replace(/[^A-Z0-9]/g, "")
}

/** A phone number as it is compared: digits only, without the international prefix, and at most the last nine. */
/** Strict public API input normalization; keep formatting validation separate from comparison. */
export function publicRequestPhone(phone: string): string {
  return toLatinDigits(phone).trim()
}

export function publicRequestReference(reference: string): string {
  const value = toLatinDigits(reference).trim().toUpperCase()
  const match = /^RQ[\s-]*([A-Z0-9]{10})$/.exec(value)
  return match ? "RQ-" + match[1] : value
}

export const publicRequestStatuses = ["new", "contacted", "in_progress", "completed"] as const
const publicRequestStatusLabels: Record<string, string> = {
  new: "طلب جديد", contacted: "تم التواصل", in_progress: "قيد التنفيذ", completed: "مكتمل", cancelled: "ملغي",
}
export function publicRequestStatusLabel(status: string): string {
  return Object.hasOwn(publicRequestStatusLabels, status) ? publicRequestStatusLabels[status] : "قيد المعالجة"
}

export function phoneKey(phone: string): string {
  const digits = toLatinDigits(phone).replace(/\D/g, "").replace(/^00/, "")
  return digits.length > 9 ? digits.slice(-9) : digits
}

/** The request with this reference whose phone number matches. Both must agree; nothing says which one did not. */
export function findRequest(requests: SaleRequest[], reference: string, phone: string): SaleRequest | null {
  const key = normalizeReference(reference)
  const number = phoneKey(phone)
  if (!key || number.length < 6) return null
  return requests.find(request => normalizeReference(request.reference) === key && phoneKey(request.phone) === number) ?? null
}

export type StatNumber = { prefix: string; value: number; decimals: number; group: "" | "," | "٬"; arabic: boolean; suffix: string }

/** The number inside a figure the owner wrote ("1,200+ (تجريبي)", "٤.٩", "24/7") with what stands around it, so a
 *  counter can move the number and leave the rest as it is. Nothing when there is no number to count. */
export function splitStatValue(text: string): StatNumber | null {
  const match = /[0-9٠-٩۰-۹][0-9٠-٩۰-۹.,٫٬]*/.exec(text)
  if (!match) return null
  const raw = match[0].replace(/[.,٫٬]+$/, "")
  const western = toLatinDigits(raw)
  const cleaned = western.replace(/,/g, "").replace("٫", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const value = Number(cleaned)
  if (!Number.isFinite(value) || value > 999999999) return null
  return {
    prefix: text.slice(0, match.index),
    value,
    decimals: cleaned.includes(".") ? cleaned.split(".")[1].length : 0,
    group: western.includes(",") ? "," : raw.includes("٬") ? "٬" : "",
    arabic: /[٠-٩]/.test(raw),
    suffix: text.slice(match.index + raw.length),
  }
}

/** The number of a figure as text, in the digits and with the separators the owner used. */
export function formatStatNumber(value: number, parts: StatNumber): string {
  const [whole, fraction] = value.toFixed(parts.decimals).split(".")
  const grouped = parts.group ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, parts.group) : whole
  const text = grouped + (fraction ? "." + fraction : "")
  return parts.arabic ? text.replace(/\d/g, digit => arabicIndic[Number(digit)]) : text
}

/** Whether the insects move in the background of one page: the owner's mode, the pages he chose, and the visitor's
 *  wish for less motion. */
export function insectsOnPage(settings: PanelSettings, page: WebsitePageId | null, reducedMotion: boolean): boolean {
  return !reducedMotion && settings.website.insects !== "off" && page !== null && settings.website.insectPages.includes(page)
}

export function excerpt(text: string | null | undefined, max = 140): string {
  const value = (text ?? "").trim().replace(/\s+/g, " ")
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + "…"
}

export type SiteIcon = "bug" | "rat" | "bird" | "spray" | "droplets" | "wrench" | "sparkles" | "trees" | "home" | "building" | "package" | "layers" | "shield"

// A picture for a category from the words in its name, so the owner never has to choose an icon.
const iconRules: [RegExp, SiteIcon][] = [
  [/فئران|قوارض|جرذان|فأر/, "rat"],
  [/حمام|طيور|عصافير|غربان/, "bird"],
  [/خزان|خزانات|مياه|فلتر|فلاتر|تحلية|مسابح|صرف/, "droplets"],
  [/تعقيم|تطهير|رش|مبيد|مبيدات|معقم/, "spray"],
  [/تنظيف|نظافة|غسيل/, "sparkles"],
  [/صيانة|تركيب|إصلاح|اصلاح/, "wrench"],
  [/حديقة|حدائق|أشجار|اشجار|نخيل|مزارع|مسطحات/, "trees"],
  [/صراصير|حشرات|حشرة|نمل|بق|براغيث|قراد|سوس|وزغ|أرضة|ارضة|عقارب|ثعابين|زواحف|بعوض|ناموس|نامس|ذباب/, "bug"],
  [/منزل|منازل|شقة|شقق|سكن|فيلا/, "home"],
  [/مطعم|مطاعم|محل|محلات|شركة|شركات|منشأة|منشآت|مكتب|مكاتب|مصنع|فنادق|فندق/, "building"],
]

export function iconFor(name: string, kind: CatalogKind): SiteIcon {
  if (kind === "bundle" && /باقة|باقات|عقد|عقود|سنوي/.test(name)) return "layers"
  for (const [pattern, icon] of iconRules) if (pattern.test(name)) return icon
  return kind === "product" ? "package" : kind === "bundle" ? "layers" : "shield"
}

export function telHref(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, "")
  return /^\+?\d{6,18}$/.test(cleaned) ? "tel:" + cleaned : null
}

/** A map search for the address the owner entered; no coordinates or map key are needed. */
export function mapHref(address: string): string | null {
  const value = address.trim()
  return value ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(value) : null
}

export function mailHref(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "mailto:" + email : null
}

export function contactLinks(company: Company): { tel: string | null; mail: string | null } {
  return { tel: telHref(company.phone), mail: mailHref(company.email) }
}

export type SiteRequestDraft = { name: string; phone: string; area: string; notes: string; lines: { name: string; qty: number }[] }

/** A website request as the panel stores it: source "website", status "new", no customer record yet. */
export function buildSiteRequest(draft: SiteRequestDraft): Omit<SaleRequest, "id" | "reference" | "created_at"> {
  return {
    customer_id: null,
    customer_name: draft.name.trim(),
    phone: draft.phone.trim(),
    channel: "website",
    area: draft.area.trim(),
    lines: draft.lines.map(line => ({ name: line.name.trim(), qty: line.qty })),
    notes: draft.notes.trim(),
    status: "new",
  }
}

/** The message the visitor can send to the company on WhatsApp after submitting; the site never sends by itself. */
export function requestText(request: Pick<SaleRequest, "reference" | "lines">, companyName: string): string {
  const items = request.lines.map(line => line.name + (line.qty > 1 ? " × " + line.qty : "")).join("، ")
  return "مرحباً " + companyName + "، أرسلت طلباً رقم " + request.reference + " عبر الموقع الإلكتروني: " + items + "."
}

/** What is missing before the visitor may move to the next step of the request form. */
export type SiteRequestIssue = { field: "items" | "name" | "phone"; message: string }

// Every problem of one step, each tied to the field it belongs to, so the form can mark that field and say why.
export function stepIssues(step: number, draft: SiteRequestDraft): SiteRequestIssue[] {
  if (step === 1 && draft.lines.length === 0) return [{ field: "items", message: "اختر عنصراً واحداً على الأقل، أو اكتب ما تحتاجه." }]
  if (step === 2) {
    const issues: SiteRequestIssue[] = []
    if (!draft.name.trim()) issues.push({ field: "name", message: "أدخل اسمك." })
    if (publicRequestPhone(draft.phone).replace(/\D/g, "").length < 7) issues.push({ field: "phone", message: "أدخل رقم هاتف صحيحاً مع رمز الدولة." })
    return issues
  }
  return []
}

export function stepIssue(step: number, draft: SiteRequestDraft): string | null {
  return stepIssues(step, draft)[0]?.message ?? null
}
