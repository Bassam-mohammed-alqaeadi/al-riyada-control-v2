// Owner-facing configuration of the control panel. Everything here is data the owner can change from the panel
// without touching code: company details, coverage, visible sections, home shortcuts, catalog categories with their
// properties, the status vocabulary and the public website content. Internal keys are generated here, so the owner
// never has to write one. This module has no runtime imports so the Node test suite can load it.
import type { CatalogField, CatalogItem, CatalogKind, CatalogStatus, CatalogType } from "@/features/catalog/model"

export const SETTINGS_VERSION = 2
// The key keeps its name so settings saved by version 1 are read and migrated instead of being dropped.
export const SETTINGS_KEY = "riyada-panel-settings-v1"

export type SectionId = "home" | "sales" | "customers" | "catalog" | "website" | "team" | "activity" | "operations" | "analytics" | "settings"
export type ShortcutId = "add-product" | "add-service" | "add-bundle" | "categories" | "company" | "coverage"
export type WebsitePageId = "home" | "about" | "products" | "services" | "bundles" | "faq" | "contact" | "works"
export type BadgeTone = "neutral" | "warn" | "info" | "success" | "danger" | "gold"

export type Category = { id: string; key: string; name: string; description: string; fields: CatalogField[]; demo: boolean }
export type StatusSetting = { key: CatalogStatus; label: string; tone: BadgeTone; available: boolean }
export type SectionSetting = { id: SectionId; visible: boolean }
export type ShortcutSetting = { id: ShortcutId; visible: boolean }
export type Company = { name: string; tagline: string; phone: string; whatsapp: string; email: string; address: string; hours: string; currency: string; taxNote: string; terms: string }
// Public website content. Steps and questions start with editable text that only describes how the platform itself
// works; safety, guarantee, figures and reviews stay empty because only the owner can state them.
export type WebsiteStep = { id: string; title: string; description: string }
export type WebsiteFaq = { id: string; question: string; answer: string }
export type WebsiteStat = { id: string; value: string; label: string }
export type WebsiteWhy = { id: string; title: string; description: string }
export type WebsiteReview = { id: string; name: string; area: string; text: string; rating: number }
// One before/after case of the works page. Its two pictures are website media stored with the catalog media.
export type WebsiteCase = { id: string; title: string; text: string }
// How the insects move in the background of the hero: nothing at all, a few slow ones, or more and faster.
export type InsectMode = "off" | "calm" | "active"
// The sections of the public home page below the hero. The owner decides which of them appear and in what order.
export type HomeSectionId = "services" | "guide" | "why" | "products" | "bundles" | "trust" | "reviews" | "coverage" | "faq"
// How many of each list the public home page shows. The owner changes these from «الموقع ← الرئيسية ← حدود العرض»;
// the home page reads them instead of fixed numbers, so a saved change is visible there at once.
export type DisplayLimits = { homeProducts: number; homeBundles: number; homeFaq: number; quickLinks: number }
export const DISPLAY_LIMITS: Record<keyof DisplayLimits, { min: number; max: number; default: number }> = {
  homeProducts: { min: 1, max: 12, default: 4 },
  homeBundles: { min: 1, max: 12, default: 3 },
  homeFaq: { min: 1, max: 10, default: 5 },
  quickLinks: { min: 1, max: 12, default: 6 },
}
export const DEFAULT_DISPLAY_LIMITS: DisplayLimits = { homeProducts: 4, homeBundles: 3, homeFaq: 5, quickLinks: 6 }
// Where a hero button may take the visitor: only pages of this site and its request/tracking pages, never an
// outside address typed by hand. The label is the owner's words; an empty second label hides the second button.
export const HERO_CTA_TARGETS = ["/request", "/services", "/products", "/bundles", "/contact", "/faq", "/about", "/works", "/track"] as const
export type HeroCtaTarget = (typeof HERO_CTA_TARGETS)[number]
export const heroCtaTargetLabels: Record<HeroCtaTarget, string> = {
  "/request": "اطلب الآن (نموذج الطلب)",
  "/services": "الخدمات",
  "/products": "المنتجات",
  "/bundles": "الباقات",
  "/contact": "تواصل معنا",
  "/faq": "الأسئلة الشائعة",
  "/about": "من نحن",
  "/works": "أعمالنا",
  "/track": "تتبع الطلب",
}
export const DEFAULT_HERO_PRIMARY_LABEL = "اطلب خدمة الآن"
export const DEFAULT_HERO_SECONDARY_LABEL = "تصفح الخدمات"
export type Website = {
  heroTitle: string
  heroSubtitle: string
  announcement: string
  promise: string
  heroPrimaryLabel: string
  heroPrimaryTarget: HeroCtaTarget
  heroSecondaryLabel: string
  heroSecondaryTarget: HeroCtaTarget
  displayLimits: DisplayLimits
  about: string
  safety: string
  guarantee: string
  pages: { id: WebsitePageId; visible: boolean }[]
  homeSections: { id: HomeSectionId; visible: boolean }[]
  showPrices: boolean
  seoTitle: string
  seoDescription: string
  social: { facebook: string; instagram: string; x: string }
  steps: WebsiteStep[]
  why: WebsiteWhy[]
  faq: WebsiteFaq[]
  stats: WebsiteStat[]
  reviews: WebsiteReview[]
  // What the owner shows of his media. Every switch is on by default and nothing appears without his own files.
  showGallery: boolean
  showVideos: boolean
  showHeroMedia: boolean
  showWorks: boolean
  cases: WebsiteCase[]
  // The interactive tools of the site. Each one is a switch, and each one also needs the owner's own data to show
  // anything: no service categories, no coverage areas, no priced bundles or no figures means nothing appears.
  showGuide: boolean
  showCoverageCheck: boolean
  showBundleCalculator: boolean
  showCounters: boolean
  showReviewsCarousel: boolean
  showFaqSearch: boolean
  showTracking: boolean
  // The insects that move in the background of the hero and of the page heads the owner chooses.
  insects: InsectMode
  insectPages: WebsitePageId[]
}
export const MAX_STEPS = 6
export const MAX_WHY = 6
export const MAX_FAQ = 20
export const MAX_STATS = 4
export const MAX_REVIEWS = 12
export const MAX_CASES = 12
export const INSECT_MODES: InsectMode[] = ["off", "calm", "active"]
export const insectModeLabels: Record<InsectMode, string> = { off: "إيقاف", calm: "هادئ", active: "نشط" }
export type PanelSettings = {
  version: typeof SETTINGS_VERSION
  company: Company
  coverage: string[]
  sections: SectionSetting[]
  shortcuts: ShortcutSetting[]
  categories: Record<CatalogKind, Category[]>
  statuses: StatusSetting[]
  defaultStatus: CatalogStatus
  website: Website
}

export const SECTION_IDS: SectionId[] = ["home", "sales", "customers", "catalog", "website", "team", "activity", "operations", "analytics", "settings"]
export const LOCKED_SECTIONS: SectionId[] = ["home", "settings"]
export const SHORTCUT_IDS: ShortcutId[] = ["add-product", "add-service", "add-bundle", "categories", "company", "coverage"]
export const WEBSITE_PAGE_IDS: WebsitePageId[] = ["home", "about", "products", "services", "bundles", "faq", "contact", "works"]
export const LOCKED_PAGES: WebsitePageId[] = ["home", "contact"]
export const HOME_SECTION_IDS: HomeSectionId[] = ["services", "guide", "why", "products", "bundles", "trust", "reviews", "coverage", "faq"]
// What each section of the home page shows, for the owner who arranges them in the panel.
export const homeSectionLabels: Record<HomeSectionId, { title: string; text: string }> = {
  services: { title: "الخدمات", text: "بطاقات أنواع الخدمة، وروابطها السريعة في أعلى الصفحة." },
  guide: { title: "مساعد اختيار الخدمة", text: "ثلاثة أسئلة تقود الزائر إلى الخدمة الأقرب. يحتاج خدمات منشورة." },
  why: { title: "لماذا نحن", text: "الأسباب التي كتبتها الشركة. لا يظهر إن كانت القائمة فارغة." },
  products: { title: "المنتجات", text: "منتجات منشورة، بعدد تحدده من «حدود العرض»." },
  bundles: { title: "الباقات والعقود", text: "باقات منشورة، بعدد تحدده من «حدود العرض»." },
  trust: { title: "السلامة والضمان", text: "نص السلامة والمواد ونص الضمان. لا يظهر إن كانا فارغين." },
  reviews: { title: "آراء العملاء", text: "تقييمات العملاء كما أدخلتها الشركة. لا يظهر إن كانت القائمة فارغة." },
  coverage: { title: "مناطق التغطية", text: "المناطق التي تغطيها الشركة وفاحص التغطية. لا يظهر بلا مناطق." },
  faq: { title: "الأسئلة الشائعة", text: "أسئلة، بعدد تحدده من «حدود العرض». لا يظهر إن كانت القائمة فارغة." },
}
export const SETTINGS_TABS = [
  { id: "categories", label: "التصنيفات" },
  { id: "company", label: "الشركة" },
  { id: "coverage", label: "التغطية" },
  { id: "sections", label: "أقسام اللوحة" },
  { id: "statuses", label: "الحالات" },
  { id: "data", label: "البيانات" },
  { id: "display", label: "العرض" },
] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]["id"]
export const WEBSITE_TABS = [
  { id: "pages", label: "الصفحات" },
  { id: "home", label: "الرئيسية" },
  { id: "about", label: "من نحن والثقة" },
  { id: "faq", label: "الأسئلة الشائعة" },
  { id: "contact", label: "التواصل والظهور" },
  { id: "media", label: "الصور والفيديو" },
  { id: "interact", label: "التفاعل" },
] as const
export type WebsiteTab = (typeof WEBSITE_TABS)[number]["id"]
export const websitePageLabels: Record<WebsitePageId, string> = { home: "الرئيسية", about: "من نحن", products: "المنتجات", services: "الخدمات", bundles: "الباقات", faq: "الأسئلة الشائعة", contact: "تواصل معنا", works: "أعمالنا" }
export const toneLabels: Record<BadgeTone, string> = { neutral: "محايد", warn: "تنبيه", info: "معلومة", success: "نجاح", danger: "خطر", gold: "ذهبي" }
export const STATUS_KEYS: CatalogStatus[] = ["draft", "ready", "published", "archived"]
export const LOCKED_STATUSES: CatalogStatus[] = ["draft", "published"]
export const CATALOG_KINDS: CatalogKind[] = ["product", "service", "bundle"]
export const KIND_PREFIX: Record<CatalogKind, string> = { product: "PRD", service: "SRV", bundle: "BND" }
export const MAX_CATEGORIES = 100
export const MAX_PROPERTIES = 20
export const MAX_OPTIONS = 30

export function defaultSettings(): PanelSettings {
  return {
    version: SETTINGS_VERSION,
    // Contact details the owner confirmed on 2026-12-03 (DISC-001). Everything else stays empty until he enters it.
    company: { name: "الريادة كنترول", tagline: "للخدمات البيئية", phone: "+967 778 499 884", whatsapp: "+967 784 943 320", email: "alriyadapest@gmail.com", address: "الجمهورية اليمنية، أمانة العاصمة، شارع الستين الشمالي، جوار فندق الرفاهية", hours: "", currency: "YER", taxNote: "", terms: "" },
    coverage: [],
    sections: SECTION_IDS.map(id => ({ id, visible: true })),
    shortcuts: SHORTCUT_IDS.map(id => ({ id, visible: true })),
    categories: { product: [], service: [], bundle: [] },
    statuses: [
      { key: "draft", label: "مسودة", tone: "warn", available: true },
      { key: "ready", label: "جاهز للنشر", tone: "info", available: true },
      { key: "published", label: "منشور", tone: "success", available: true },
      { key: "archived", label: "مؤرشف", tone: "neutral", available: true },
    ],
    defaultStatus: "draft",
    website: {
      heroTitle: "",
      // Opening text that only describes how the site works and the pricing model the owner confirmed; it makes no
      // statement about materials, guarantees or results.
      heroSubtitle: "تصفّح خدماتنا ومنتجاتنا، وأرسل طلبك مباشرة من الموقع برقم مرجعي.",
      announcement: "",
      promise: "أسعار ثابتة معلنة، وعرض سعر بعد المعاينة عند الحاجة.",
      heroPrimaryLabel: DEFAULT_HERO_PRIMARY_LABEL,
      heroPrimaryTarget: "/request",
      heroSecondaryLabel: DEFAULT_HERO_SECONDARY_LABEL,
      heroSecondaryTarget: "/services",
      displayLimits: { ...DEFAULT_DISPLAY_LIMITS },
      about: "",
      safety: "",
      guarantee: "",
      pages: WEBSITE_PAGE_IDS.map(id => ({ id, visible: true })),
      homeSections: HOME_SECTION_IDS.map(id => ({ id, visible: true })),
      showPrices: true,
      seoTitle: "",
      seoDescription: "",
      social: { facebook: "", instagram: "", x: "" },
      // Editable starting text; it describes the request flow the owner confirmed (reference number, fixed packages
      // or a quote after inspection) and nothing about materials, guarantees or results.
      steps: [
        { id: "step_1", title: "أرسل طلبك", description: "اختر ما تحتاجه من الخدمات أو المنتجات، وأدخل اسمك ورقم هاتفك." },
        { id: "step_2", title: "نراجع الطلب", description: "يصلنا طلبك برقم مرجعي، ونتواصل معك لتأكيد التفاصيل." },
        { id: "step_3", title: "عرض سعر واضح", description: "الباقات ذات السعر الثابت يظهر سعرها مباشرة، ولغيرها يُرسل عرض سعر بعد المعاينة." },
        { id: "step_4", title: "التنفيذ", description: "تُنفَّذ الخدمة في الموعد المتفق عليه." },
      ],
      faq: [
        { id: "faq_1", question: "كيف أطلب خدمة أو منتجاً؟", answer: "اختر ما تحتاجه ثم اضغط «اطلب الآن» وأدخل اسمك ورقم هاتفك. يُسجَّل طلبك برقم مرجعي يظهر لك فوراً، ويمكنك التواصل مع الشركة بهذا الرقم." },
        { id: "faq_2", question: "كيف أعرف السعر قبل التنفيذ؟", answer: "العناصر ذات السعر الثابت يظهر سعرها في الصفحة. أما العناصر المسعّرة «حسب الطلب» فيُرسل لك عرض سعر بعد المراجعة أو المعاينة." },
        { id: "faq_3", question: "كيف أتابع طلبي؟", answer: "تواصل مع الشركة واذكر الرقم المرجعي للطلب. وسائل التواصل المتاحة تظهر في أعلى الموقع وفي صفحة «تواصل معنا»." },
      ],
      why: [],
      stats: [],
      reviews: [],
      showGallery: true,
      showVideos: true,
      showHeroMedia: true,
      showWorks: true,
      cases: [],
      showGuide: true,
      showCoverageCheck: true,
      showBundleCalculator: true,
      showCounters: true,
      showReviewsCarousel: true,
      showFaqSearch: true,
      showTracking: true,
      insects: "calm",
      insectPages: ["home"],
    },
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const bounded = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : ""
// A field that was never stored takes the default; a stored string (an empty one included) is kept as it is.
const boundedOr = (value: unknown, max: number, fallback: string) => typeof value === "string" ? bounded(value, max) : fallback
const tones: BadgeTone[] = ["neutral", "warn", "info", "success", "danger", "gold"]
// A display limit the owner typed: an integer inside its own range, otherwise that limit's default. Settings saved
// before display limits existed take the defaults, so old data keeps the numbers the site always showed.
const clampLimit = (value: unknown, rule: { min: number; max: number; default: number }) =>
  typeof value === "number" && Number.isInteger(value) ? Math.min(rule.max, Math.max(rule.min, value)) : rule.default
// The first hero button always has words; a stored label that is empty or too long falls back to the default.
const ctaLabel = (value: unknown, fallback: string) => typeof value === "string" && value.trim() && value.length <= 40 ? value : fallback
const ctaTarget = (value: unknown, fallback: HeroCtaTarget): HeroCtaTarget =>
  typeof value === "string" && (HERO_CTA_TARGETS as readonly string[]).includes(value) ? value as HeroCtaTarget : fallback
const secureUrl = (value: unknown) => typeof value === "string" && value.length <= 300 && /^https:\/\/[^\s]+$/.test(value) ? value : ""

function normalizeField(value: unknown): CatalogField | null {
  if (!isRecord(value) || typeof value.key !== "string" || !/^[a-z][a-z0-9_]{0,63}$/.test(value.key)) return null
  if (typeof value.label !== "string" || !value.label.trim() || value.label.length > 160) return null
  if (value.kind !== "text" && value.kind !== "integer" && value.kind !== "boolean" && value.kind !== "select") return null
  const field: CatalogField = { key: value.key, label: value.label, kind: value.kind, required: value.required === true }
  if (field.kind === "select") {
    if (!Array.isArray(value.options) || value.options.length === 0 || value.options.length > MAX_OPTIONS) return null
    const options = value.options.map(option => isRecord(option) && typeof option.value === "string" && /^[a-z][a-z0-9_]{0,63}$/.test(option.value) && typeof option.label === "string" && option.label.trim() && option.label.length <= 160 ? { value: option.value, label: option.label } : null)
    if (options.some(option => option === null) || new Set(options.map(option => option!.value)).size !== options.length) return null
    field.options = options as { value: string; label: string }[]
  }
  if (value.showInList === true) field.showInList = true
  return field
}

function normalizeCategory(value: unknown): Category | null {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id || value.id.length > 80) return null
  if (typeof value.key !== "string" || !/^[a-z][a-z0-9_]{0,63}$/.test(value.key)) return null
  if (typeof value.name !== "string" || !value.name.trim() || value.name.length > 160) return null
  if (!Array.isArray(value.fields) || value.fields.length > MAX_PROPERTIES) return null
  const fields = value.fields.map(normalizeField)
  if (fields.some(field => field === null) || new Set(fields.map(field => field!.key)).size !== fields.length) return null
  return { id: value.id, key: value.key, name: value.name, description: bounded(value.description, 500), fields: fields as CatalogField[], demo: value.demo === true }
}

function normalizeCategories(value: unknown, fallback: Category[]): Category[] {
  if (!Array.isArray(value) || value.length > MAX_CATEGORIES) return fallback
  const categories = value.map(normalizeCategory)
  if (categories.some(category => category === null)) return fallback
  const list = categories as Category[]
  return new Set(list.map(category => category.id)).size === list.length && new Set(list.map(category => category.key)).size === list.length ? list : fallback
}

// Website lists keep only complete entries, with stable identifiers and no duplicates. A list that was never stored
// (settings saved before the website had it) falls back to the default; an empty stored list stays empty.
function normalizeList<T extends { id: string }>(value: unknown, max: number, fallback: T[], read: (entry: Record<string, unknown>, id: string) => T | null): T[] {
  if (!Array.isArray(value)) return fallback
  const list: T[] = []
  const seen = new Set<string>()
  for (const entry of value) {
    if (list.length >= max) break
    if (!isRecord(entry)) continue
    const id = typeof entry.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(entry.id) ? entry.id : "e" + (list.length + 1)
    if (seen.has(id)) continue
    const item = read(entry, id)
    if (!item) continue
    seen.add(id)
    list.push(item)
  }
  return list
}
const text = (value: unknown, max: number) => typeof value === "string" && value.trim() && value.length <= max ? value : ""

function normalizeOrder<T extends string>(value: unknown, allowed: T[], locked: T[], before?: T): { id: T; visible: boolean }[] {
  const seen = new Set<T>()
  const order: { id: T; visible: boolean }[] = []
  if (Array.isArray(value)) {
    for (const entry of value) {
      if (!isRecord(entry) || typeof entry.id !== "string" || !allowed.includes(entry.id as T) || seen.has(entry.id as T)) continue
      seen.add(entry.id as T)
      order.push({ id: entry.id as T, visible: locked.includes(entry.id as T) || entry.visible === true })
    }
  }
  // A section added after settings were saved takes its place before `before` instead of going to the end.
  const missing = allowed.filter(id => !seen.has(id)).map(id => ({ id, visible: true }))
  const at = before ? order.findIndex(entry => entry.id === before) : -1
  if (at === -1) order.push(...missing)
  else order.splice(at, 0, ...missing)
  return order
}

// Anything unreadable falls back to the default of that part; the panel never starts from a broken configuration.
export function normalizeSettings(value: unknown): PanelSettings {
  const defaults = defaultSettings()
  if (!isRecord(value) || value.version !== SETTINGS_VERSION) return defaults
  const company = isRecord(value.company) ? value.company : {}
  const statuses = Array.isArray(value.statuses)
    ? STATUS_KEYS.map(key => {
      const found = (value.statuses as unknown[]).find(entry => isRecord(entry) && entry.key === key)
      const fallback = defaults.statuses.find(status => status.key === key)!
      if (!isRecord(found)) return fallback
      return { key, label: typeof found.label === "string" && found.label.trim() && found.label.length <= 40 ? found.label : fallback.label, tone: tones.includes(found.tone as BadgeTone) ? found.tone as BadgeTone : fallback.tone, available: LOCKED_STATUSES.includes(key) || found.available === true }
    })
    : defaults.statuses
  const defaultStatus = statuses.find(status => status.key === value.defaultStatus && status.available)?.key ?? "draft"
  const categories = isRecord(value.categories) ? value.categories : {}
  const website = isRecord(value.website) ? value.website : {}
  const social = isRecord(website.social) ? website.social : {}
  const limits = isRecord(website.displayLimits) ? website.displayLimits : {}
  return {
    version: SETTINGS_VERSION,
    company: {
      name: typeof company.name === "string" && company.name.trim() && company.name.length <= 160 ? company.name : defaults.company.name,
      tagline: boundedOr(company.tagline, 160, defaults.company.tagline),
      phone: boundedOr(company.phone, 30, defaults.company.phone),
      whatsapp: boundedOr(company.whatsapp, 30, defaults.company.whatsapp),
      email: boundedOr(company.email, 160, defaults.company.email),
      address: boundedOr(company.address, 300, defaults.company.address),
      hours: boundedOr(company.hours, 160, defaults.company.hours),
      currency: typeof company.currency === "string" && /^[A-Z]{3}$/.test(company.currency) ? company.currency : defaults.company.currency,
      taxNote: boundedOr(company.taxNote, 300, defaults.company.taxNote),
      terms: boundedOr(company.terms, 2000, defaults.company.terms),
    },
    coverage: Array.isArray(value.coverage) ? value.coverage.filter((area): area is string => typeof area === "string" && !!area.trim() && area.length <= 120).slice(0, 100) : [],
    sections: normalizeOrder(value.sections, SECTION_IDS, LOCKED_SECTIONS, "settings"),
    shortcuts: normalizeOrder(value.shortcuts, SHORTCUT_IDS, []),
    categories: {
      product: normalizeCategories(categories.product, []),
      service: normalizeCategories(categories.service, []),
      bundle: normalizeCategories(categories.bundle, []),
    },
    statuses,
    defaultStatus,
    website: {
      heroTitle: bounded(website.heroTitle, 120),
      heroSubtitle: boundedOr(website.heroSubtitle, 300, defaults.website.heroSubtitle),
      announcement: bounded(website.announcement, 160),
      promise: boundedOr(website.promise, 160, defaults.website.promise),
      heroPrimaryLabel: ctaLabel(website.heroPrimaryLabel, DEFAULT_HERO_PRIMARY_LABEL),
      heroPrimaryTarget: ctaTarget(website.heroPrimaryTarget, "/request"),
      // A second label that was never stored takes the default; a stored empty one is kept: it hides the button.
      heroSecondaryLabel: typeof website.heroSecondaryLabel === "string" ? bounded(website.heroSecondaryLabel, 40) : defaults.website.heroSecondaryLabel,
      heroSecondaryTarget: ctaTarget(website.heroSecondaryTarget, "/services"),
      displayLimits: {
        homeProducts: clampLimit(limits.homeProducts, DISPLAY_LIMITS.homeProducts),
        homeBundles: clampLimit(limits.homeBundles, DISPLAY_LIMITS.homeBundles),
        homeFaq: clampLimit(limits.homeFaq, DISPLAY_LIMITS.homeFaq),
        quickLinks: clampLimit(limits.quickLinks, DISPLAY_LIMITS.quickLinks),
      },
      about: bounded(website.about, 2000),
      safety: bounded(website.safety, 600),
      guarantee: bounded(website.guarantee, 600),
      pages: normalizeOrder(website.pages, WEBSITE_PAGE_IDS, LOCKED_PAGES),
      homeSections: normalizeOrder(website.homeSections, HOME_SECTION_IDS, []),
      showPrices: website.showPrices !== false,
      seoTitle: bounded(website.seoTitle, 70),
      seoDescription: bounded(website.seoDescription, 160),
      social: { facebook: secureUrl(social.facebook), instagram: secureUrl(social.instagram), x: secureUrl(social.x) },
      steps: normalizeList(website.steps, MAX_STEPS, defaults.website.steps, (entry, id) => {
        const title = text(entry.title, 80)
        const description = text(entry.description, 240)
        return title && description ? { id, title, description } : null
      }),
      why: normalizeList(website.why, MAX_WHY, defaults.website.why, (entry, id) => {
        const title = text(entry.title, 60)
        const description = text(entry.description, 200)
        return title && description ? { id, title, description } : null
      }),
      faq: normalizeList(website.faq, MAX_FAQ, defaults.website.faq, (entry, id) => {
        const question = text(entry.question, 160)
        const answer = text(entry.answer, 600)
        return question && answer ? { id, question, answer } : null
      }),
      stats: normalizeList(website.stats, MAX_STATS, defaults.website.stats, (entry, id) => {
        const value = text(entry.value, 40)
        const label = text(entry.label, 60)
        return value && label ? { id, value, label } : null
      }),
      reviews: normalizeList(website.reviews, MAX_REVIEWS, defaults.website.reviews, (entry, id) => {
        const name = text(entry.name, 80)
        const reviewText = text(entry.text, 500)
        const rating = typeof entry.rating === "number" && Number.isInteger(entry.rating) && entry.rating >= 1 && entry.rating <= 5 ? entry.rating : 5
        return name && reviewText ? { id, name, area: bounded(entry.area, 80), text: reviewText, rating } : null
      }),
      showGallery: website.showGallery !== false,
      showVideos: website.showVideos !== false,
      showHeroMedia: website.showHeroMedia !== false,
      showWorks: website.showWorks !== false,
      cases: normalizeList(website.cases, MAX_CASES, [], (entry, id) => {
        const title = text(entry.title, 80)
        return title ? { id, title, text: bounded(entry.text, 300) } : null
      }),
      showGuide: website.showGuide !== false,
      showCoverageCheck: website.showCoverageCheck !== false,
      showBundleCalculator: website.showBundleCalculator !== false,
      showCounters: website.showCounters !== false,
      showReviewsCarousel: website.showReviewsCarousel !== false,
      showFaqSearch: website.showFaqSearch !== false,
      showTracking: website.showTracking !== false,
      insects: INSECT_MODES.includes(website.insects as InsectMode) ? website.insects as InsectMode : "calm",
      // Stored pages are kept in the site's own order and without repeats; a list that was never stored starts with the home page.
      insectPages: Array.isArray(website.insectPages) ? WEBSITE_PAGE_IDS.filter(id => (website.insectPages as unknown[]).includes(id)) : ["home"],
    },
  }
}

// Settings saved before the owner confirmed the contact details (version 1) keep everything he entered and receive
// the confirmed contacts and the neutral opening text only where those were still empty.
function migrateVersion1(value: Record<string, unknown>): Record<string, unknown> {
  const defaults = defaultSettings()
  const company = isRecord(value.company) ? { ...value.company } : {}
  for (const key of ["phone", "whatsapp", "email", "address"] as const) {
    if (typeof company[key] !== "string" || !company[key].trim()) company[key] = defaults.company[key]
  }
  const website = isRecord(value.website) ? { ...value.website } : {}
  for (const key of ["heroSubtitle", "promise"] as const) {
    if (typeof website[key] !== "string" || !website[key].trim()) website[key] = defaults.website[key]
  }
  return { ...value, version: SETTINGS_VERSION, company, website }
}

export function decodeSettings(raw: string | null): PanelSettings | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    if (parsed.version === 1) return normalizeSettings(migrateVersion1(parsed))
    if (parsed.version !== SETTINGS_VERSION) return null
    return normalizeSettings(parsed)
  } catch { return null }
}

// Internal identifiers. They are generated, never typed by the owner, and only have to be unique and stable.
export function nextCategoryKey(kind: CatalogKind, categories: Category[]): string {
  const used = new Set(categories.map(category => category.key))
  for (let index = 1; index <= MAX_CATEGORIES + 1; index++) {
    const key = kind + "_cat_" + index
    if (!used.has(key)) return key
  }
  return kind + "_cat_" + (categories.length + 1)
}

export function nextPropertyKey(fields: CatalogField[]): string {
  const used = new Set(fields.map(field => field.key))
  for (let index = 1; index <= MAX_PROPERTIES + 1; index++) {
    const key = "p_" + index
    if (!used.has(key)) return key
  }
  return "p_" + (fields.length + 1)
}

export function nextOptionValue(options: { value: string; label: string }[]): string {
  const used = new Set(options.map(option => option.value))
  for (let index = 1; index <= MAX_OPTIONS + 1; index++) {
    const value = "option_" + index
    if (!used.has(value)) return value
  }
  return "option_" + (options.length + 1)
}

// A readable, unique reference for a new product, service or bundle (PRD-0001, SRV-0001, BND-0001).
export function nextItemCode(kind: CatalogKind, items: Pick<CatalogItem, "code">[]): string {
  const prefix = KIND_PREFIX[kind] + "-"
  const used = new Set(items.map(item => item.code.toUpperCase()))
  let highest = 0
  for (const item of items) {
    if (!item.code.toUpperCase().startsWith(prefix)) continue
    const number = Number.parseInt(item.code.slice(prefix.length), 10)
    if (Number.isInteger(number) && number > highest) highest = number
  }
  let next = highest + 1
  while (used.has(prefix + String(next).padStart(4, "0"))) next++
  return prefix + String(next).padStart(4, "0")
}

export function validateCategory(input: { name: string; description: string; fields: CatalogField[] }, existing: Category[]): string | null {
  const name = input.name.trim()
  if (!name || name.length > 160) return "أدخل اسم التصنيف بما لا يتجاوز 160 حرفاً."
  if (input.description.length > 500) return "وصف التصنيف لا يتجاوز 500 حرف."
  if (existing.some(category => category.name.trim() === name)) return "يوجد تصنيف بهذا الاسم."
  if (input.fields.length > MAX_PROPERTIES) return "الحد الأقصى " + MAX_PROPERTIES + " خاصية لكل تصنيف."
  if (new Set(input.fields.map(field => field.key)).size !== input.fields.length) return "توجد خاصية مكررة في هذا التصنيف."
  for (const field of input.fields) {
    if (!field.label.trim() || field.label.length > 160) return "أدخل اسم كل خاصية بما لا يتجاوز 160 حرفاً."
    if (!/^[a-z][a-z0-9_]{0,63}$/.test(field.key)) return "تعذر توليد معرّف الخاصية «" + field.label + "»."
    if (field.kind === "select" && (!field.options?.length || field.options.length > MAX_OPTIONS || field.options.some(option => !option.label.trim() || option.label.length > 160))) return "أدخل خياراً واحداً على الأقل لكل قائمة، بما لا يتجاوز " + MAX_OPTIONS + " خياراً."
  }
  return null
}

export function validateCompany(company: Company): string | null {
  if (!company.name.trim() || company.name.length > 160) return "أدخل اسم الشركة بما لا يتجاوز 160 حرفاً."
  if (company.tagline.length > 160) return "الوصف المختصر لا يتجاوز 160 حرفاً."
  if (company.phone && !/^[0-9+\-\s()]{6,30}$/.test(company.phone)) return "أدخل رقم هاتف صحيحاً (أرقام فقط، مع رمز الدولة عند الحاجة)."
  if (company.whatsapp && !/^[0-9+\-\s()]{6,30}$/.test(company.whatsapp)) return "أدخل رقم واتساب صحيحاً (أرقام فقط، مع رمز الدولة عند الحاجة)."
  if (company.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email)) return "أدخل بريداً إلكترونياً صحيحاً."
  if (company.address.length > 300) return "العنوان لا يتجاوز 300 حرف."
  if (company.hours.length > 160) return "ساعات العمل لا تتجاوز 160 حرفاً."
  if (!/^[A-Z]{3}$/.test(company.currency)) return "رمز العملة ثلاثة أحرف كبيرة، مثل YER."
  if (company.taxNote.length > 300) return "ملاحظة الضريبة لا تتجاوز 300 حرف."
  if (company.terms.length > 2000) return "الشروط لا تتجاوز 2000 حرف."
  return null
}

export function validateWebsite(website: Website): string | null {
  if (website.heroTitle.length > 120) return "العنوان الرئيسي لا يتجاوز 120 حرفاً."
  if (website.heroSubtitle.length > 300) return "النص التعريفي لا يتجاوز 300 حرف."
  if (website.announcement.length > 160) return "شريط الإعلان لا يتجاوز 160 حرفاً."
  if (website.promise.length > 160) return "سطر الوعد لا يتجاوز 160 حرفاً."
  if (!website.heroPrimaryLabel.trim() || website.heroPrimaryLabel.length > 40) return "أدخل نص الزر الرئيسي بما لا يتجاوز 40 حرفاً."
  if (website.heroSecondaryLabel.length > 40) return "نص الزر الثاني لا يتجاوز 40 حرفاً."
  if (!(HERO_CTA_TARGETS as readonly string[]).includes(website.heroPrimaryTarget)) return "اختر وجهة صحيحة للزر الرئيسي."
  if (!(HERO_CTA_TARGETS as readonly string[]).includes(website.heroSecondaryTarget)) return "اختر وجهة صحيحة للزر الثاني."
  for (const [label, rule, limit] of [["منتجات الصفحة الرئيسية", DISPLAY_LIMITS.homeProducts, website.displayLimits.homeProducts], ["باقات الصفحة الرئيسية", DISPLAY_LIMITS.homeBundles, website.displayLimits.homeBundles], ["أسئلة الصفحة الرئيسية", DISPLAY_LIMITS.homeFaq, website.displayLimits.homeFaq], ["روابط الوصول السريع", DISPLAY_LIMITS.quickLinks, website.displayLimits.quickLinks]] as const) {
    if (!Number.isInteger(limit) || limit < rule.min || limit > rule.max) return "حد «" + label + "» رقم بين " + rule.min + " و" + rule.max + "."
  }
  if (website.about.length > 2000) return "نبذة الشركة لا تتجاوز 2000 حرف."
  if (website.safety.length > 600) return "نص السلامة لا يتجاوز 600 حرف."
  if (website.guarantee.length > 600) return "نص الضمان لا يتجاوز 600 حرف."
  if (website.seoTitle.length > 70) return "عنوان الصفحة في محركات البحث لا يتجاوز 70 حرفاً."
  if (website.seoDescription.length > 160) return "وصف الصفحة في محركات البحث لا يتجاوز 160 حرفاً."
  for (const [label, url] of [["فيسبوك", website.social.facebook], ["إنستغرام", website.social.instagram], ["منصة إكس", website.social.x]] as const) {
    if (url && !/^https:\/\/[^\s]+$/.test(url)) return "رابط " + label + " يجب أن يبدأ بـ https://."
  }
  if (website.steps.length > MAX_STEPS) return "الحد الأقصى " + MAX_STEPS + " خطوات."
  if (website.why.length > MAX_WHY) return "الحد الأقصى " + MAX_WHY + " أسباب."
  if (website.faq.length > MAX_FAQ) return "الحد الأقصى " + MAX_FAQ + " سؤالاً."
  if (website.stats.length > MAX_STATS) return "الحد الأقصى " + MAX_STATS + " أرقام."
  if (website.reviews.length > MAX_REVIEWS) return "الحد الأقصى " + MAX_REVIEWS + " تقييماً."
  if (website.cases.length > MAX_CASES) return "الحد الأقصى " + MAX_CASES + " حالة في أعمالنا."
  if (website.steps.some(step => !step.title.trim() || step.title.length > 80 || !step.description.trim() || step.description.length > 240)) return "أدخل عنوان كل خطوة ووصفها (العنوان حتى 80 حرفاً والوصف حتى 240 حرفاً)."
  if (website.why.some(entry => !entry.title.trim() || entry.title.length > 60 || !entry.description.trim() || entry.description.length > 200)) return "أدخل عنوان كل سبب ووصفه (العنوان حتى 60 حرفاً والوصف حتى 200 حرف)."
  if (website.faq.some(entry => !entry.question.trim() || entry.question.length > 160 || !entry.answer.trim() || entry.answer.length > 600)) return "أدخل كل سؤال وإجابته (السؤال حتى 160 حرفاً والإجابة حتى 600 حرف)."
  if (website.stats.some(entry => !entry.value.trim() || entry.value.length > 40 || !entry.label.trim() || entry.label.length > 60)) return "أدخل كل رقم ووصفه (الرقم حتى 40 حرفاً والوصف حتى 60 حرفاً)."
  if (website.reviews.some(entry => !entry.name.trim() || entry.name.length > 80 || !entry.text.trim() || entry.text.length > 500 || entry.area.length > 80 || !Number.isInteger(entry.rating) || entry.rating < 1 || entry.rating > 5)) return "أدخل اسم كل عميل ونص تقييمه (الاسم حتى 80 حرفاً والنص حتى 500 حرف)."
  if (website.cases.some(entry => !entry.title.trim() || entry.title.length > 80 || entry.text.length > 300)) return "أدخل عنوان كل حالة في أعمالنا (العنوان حتى 80 حرفاً والوصف حتى 300 حرف)."
  return null
}

export function categoryType(category: Category): CatalogType {
  return { id: category.id, key: category.key, name: category.name, version: 1, fields: category.fields }
}

export function statusSetting(settings: PanelSettings, key: CatalogStatus): StatusSetting {
  return settings.statuses.find(status => status.key === key) ?? { key, label: defaultStatusLabel(key), tone: "neutral", available: true }
}
function defaultStatusLabel(key: CatalogStatus) { return key === "draft" ? "مسودة" : key === "ready" ? "جاهز للنشر" : key === "published" ? "منشور" : "مؤرشف" }

export function visibleSections(settings: PanelSettings): SectionId[] {
  return settings.sections.filter(section => section.visible).map(section => section.id)
}

export function visibleShortcuts(settings: PanelSettings): ShortcutId[] {
  return settings.shortcuts.filter(shortcut => shortcut.visible).map(shortcut => shortcut.id)
}

export function moveSetting<T extends { id: string }>(list: T[], id: string, direction: -1 | 1): T[] {
  const index = list.findIndex(entry => entry.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= list.length) return list
  const next = [...list]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}
