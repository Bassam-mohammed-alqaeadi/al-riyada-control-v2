// Demo content for the parts of the design preview that only the owner can fill: the website texts and figures, the
// coverage areas, the extra company fields, the team and the activity log. It exists so the owner can see the whole
// platform as it looks when it holds data.
//
// Two rules keep it honest:
// 1. Every text carries the word «تجريبي», and every record has an identifier that starts with DEMO_PREFIX, so demo
//    content can never be mistaken for what the owner stated.
// 2. Loading fills only what is empty, and clearing removes only what is still exactly the demo value. Anything the
//    owner changed stays.
//
// This module has no runtime imports so the Node test suite can load it.

import type { Company, PanelSettings, Website } from "@/features/settings/model"
import type { TeamMember } from "@/features/team/model"
import type { ActivityEntry } from "@/features/activity/model"

export const DEMO_WORD = "تجريبي"
export const DEMO_PREFIX = "demo-"
export const DEMO_TEAM_PREFIX = "demo-member-"
export const DEMO_ACTIVITY_PREFIX = "demo-activity-"

// The before/after cases of the works page. Their pictures are demo media kept with the catalog (see preview-store).
export const demoCases = [
  { id: "demo-case-1", title: "مكافحة الصراصير في مطبخ (حالة تجريبية)", text: "وصف تجريبي للمعاينة فقط: يكتب المالك هنا ما كان عليه الوضع قبل التنفيذ." },
  { id: "demo-case-2", title: "تعقيم خزان مياه (حالة تجريبية)", text: "وصف تجريبي للمعاينة فقط: يكتب المالك هنا ما كان عليه الوضع قبل التنفيذ." },
]

export const demoWebsiteTexts = {
  heroTitle: "بيئة آمنة ونظيفة لمنزلك ومنشأتك (عنوان تجريبي)",
  announcement: "شريط إعلان تجريبي للمعاينة فقط — يُمسح مع بيانات المعاينة.",
  about: "نبذة تجريبية للمعاينة فقط. هنا يكتب المالك نبذة شركته المعتمدة: نشاطها، وما تقدمه، وما يميزها. هذا النص لا يُنشر ويُستبدل بما يكتبه المالك من تبويب «من نحن والثقة» في قسم الموقع الإلكتروني.",
  safety: "نص تجريبي للمعاينة فقط. هنا يكتب المالك ما يوثّقه عن المواد المستخدمة وإجراءات السلامة وفترة إخلاء المكان. لا يُنشر قبل توثيقه.",
  guarantee: "نص تجريبي للمعاينة فقط. هنا يكتب المالك شروط الضمان ومدته وما يشمله. لا يُنشر قبل اعتماده.",
  seoTitle: "الريادة كنترول — خدمات بيئية (عنوان تجريبي)",
  seoDescription: "وصف تجريبي للمعاينة فقط: يُكتب هنا وصف الصفحة كما يظهر في محركات البحث.",
  social: { facebook: "https://example.com/demo-facebook", instagram: "https://example.com/demo-instagram", x: "https://example.com/demo-x" },
} as const

export const demoWhy = [
  { id: "demo-why-1", title: "أسعار معلنة (تجريبي)", description: "نص تجريبي: يظهر السعر الثابت في الصفحة، ولغيره يُرسل عرض سعر بعد المعاينة." },
  { id: "demo-why-2", title: "طلب برقم مرجعي (تجريبي)", description: "نص تجريبي: كل طلب يُسجَّل برقم مرجعي يسهل الرجوع إليه عند التواصل." },
  { id: "demo-why-3", title: "ثلاث خطوات للطلب (تجريبي)", description: "نص تجريبي: يختار الزائر ما يحتاجه، ثم يكتب اسمه ورقم هاتفه، ثم يرسل الطلب." },
  { id: "demo-why-4", title: "مناطق تغطية معلنة (تجريبي)", description: "نص تجريبي: تظهر المناطق التي تغطيها الشركة في الصفحة الرئيسية والتذييل." },
]

export const demoStats = [
  { id: "demo-stat-1", value: "1,200+ (تجريبي)", label: "عميل — رقم تجريبي للمعاينة" },
  { id: "demo-stat-2", value: "5,000+ (تجريبي)", label: "خدمة منفذة — رقم تجريبي للمعاينة" },
  { id: "demo-stat-3", value: "10 (تجريبي)", label: "سنوات خبرة — رقم تجريبي للمعاينة" },
  { id: "demo-stat-4", value: "98% (تجريبي)", label: "نسبة رضا — رقم تجريبي للمعاينة" },
]

export const demoReviews = [
  { id: "demo-review-1", name: "عميل تجريبي 01", area: "منطقة تجريبية أ", text: "تقييم تجريبي للمعاينة فقط: يُكتب هنا رأي حقيقي للعميل بعد موافقته. لا يُنشر تقييم تجريبي.", rating: 5 },
  { id: "demo-review-2", name: "شركة تجريبية 02", area: "منطقة تجريبية ب", text: "تقييم تجريبي للمعاينة فقط: يوضّح هذا النص شكل التقييم في الصفحة وطول السطر.", rating: 4 },
  { id: "demo-review-3", name: "جهة حكومية تجريبية 03", area: "منطقة تجريبية أ", text: "تقييم تجريبي للمعاينة فقط: النجوم والتعليق والمنطقة عناصر يملؤها المالك من اللوحة.", rating: 5 },
]

export const demoCoverage = ["منطقة تجريبية أ", "منطقة تجريبية ب", "منطقة تجريبية ج"]

export const demoCompanyTexts = {
  hours: "السبت إلى الخميس، 8 صباحاً حتى 6 مساءً (تجريبي)",
  taxNote: "ملاحظة ضريبية تجريبية للمعاينة فقط.",
  terms: "شروط بيع وتسليم تجريبية للمعاينة فقط: يكتب المالك هنا شروطه المعتمدة للتسليم والدفع والمرتجعات. هذا النص لا يُنشر.",
} as const

export const demoTeam: TeamMember[] = [
  { id: "demo-member-1", name: "مشرف مبيعات (تجريبي)", title: "مشرف مبيعات", phone: "+967 700 000 011", email: "demo1@example.com", active: true, access: { sales: "edit", customers: "edit", catalog: "view", website: "none", team: "none", operations: "edit", settings: "none" } },
  { id: "demo-member-2", name: "محرر الموقع (تجريبي)", title: "مسؤول المحتوى", phone: "+967 700 000 012", email: "demo2@example.com", active: true, access: { sales: "none", customers: "none", catalog: "edit", website: "edit", team: "none", operations: "none", settings: "none" } },
  { id: "demo-member-3", name: "مشاهد (تجريبي)", title: "متدرب", phone: "+967 700 000 013", email: "demo3@example.com", active: true, access: { sales: "view", customers: "view", catalog: "view", website: "view", team: "none", operations: "view", settings: "none" } },
  { id: "demo-member-4", name: "عضو موقوف (تجريبي)", title: "موظف سابق", phone: "+967 700 000 014", email: "demo4@example.com", active: false, access: { sales: "view", customers: "none", catalog: "none", website: "none", team: "none", operations: "none", settings: "none" } },
]

const hoursAgo = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString()

/** A few days of log entries so the log shows its grouping, filters and actors. */
export function demoActivity(now: Date): ActivityEntry[] {
  const rows: [number, string, ActivityEntry["section"], string, string][] = [
    [1, "مالك اللوحة", "catalog", "إضافة منتج", "بخاخ حشرات منزلي (تجريبي)"],
    [2, "مالك اللوحة", "catalog", "نشر عنصر", "مكافحة الصراصير (تجريبي)"],
    [3, "مشرف مبيعات (تجريبي)", "sales", "تغيير حالة طلب", "RQ-0002 إلى «قيد المراجعة» (تجريبي)"],
    [5, "مشرف مبيعات (تجريبي)", "sales", "إرسال عرض سعر", "QT-0001 — جهة حكومية تجريبية 03"],
    [7, "مالك اللوحة", "website", "حفظ إعدادات الموقع", "تعديل الصفحة الرئيسية (تجريبي)"],
    [22, "مالك اللوحة", "team", "إضافة عضو", "محرر الموقع (تجريبي)"],
    [25, "محرر الموقع (تجريبي)", "catalog", "تعديل عنصر", "جل للصراصير (تجريبي)"],
    [28, "مالك اللوحة", "customers", "إضافة عميل", "شركة تجريبية 02"],
    [31, "مالك اللوحة", "data", "تصدير نسخة احتياطية", "نسخة تجريبية للمعاينة فقط"],
    [47, "مالك اللوحة", "site", "طلب جديد من الموقع", "RQ-0001 — عميل تجريبي 01"],
    [50, "مشرف مبيعات (تجريبي)", "sales", "إنشاء عرض سعر", "QT-0002 — شركة تجريبية 02"],
    [53, "مالك اللوحة", "settings", "تحديث بيانات الشركة", "ساعات العمل (تجريبي)"],
  ]
  return rows.map(([hours, actor, section, action, summary], index) => ({ id: DEMO_ACTIVITY_PREFIX + (index + 1), at: hoursAgo(now, hours), actor, section, action, summary }))
}

const same = (value: string, demo: string) => value === demo

/** The website with every empty field the demo can fill. A field the owner already filled is left alone. */
export function applyDemoWebsite(website: Website): Website {
  const fill = (value: string, demo: string) => value.trim() ? value : demo
  return {
    ...website,
    heroTitle: fill(website.heroTitle, demoWebsiteTexts.heroTitle),
    announcement: fill(website.announcement, demoWebsiteTexts.announcement),
    about: fill(website.about, demoWebsiteTexts.about),
    safety: fill(website.safety, demoWebsiteTexts.safety),
    guarantee: fill(website.guarantee, demoWebsiteTexts.guarantee),
    seoTitle: fill(website.seoTitle, demoWebsiteTexts.seoTitle),
    seoDescription: fill(website.seoDescription, demoWebsiteTexts.seoDescription),
    social: {
      facebook: fill(website.social.facebook, demoWebsiteTexts.social.facebook),
      instagram: fill(website.social.instagram, demoWebsiteTexts.social.instagram),
      x: fill(website.social.x, demoWebsiteTexts.social.x),
    },
    // Copies, so that a later change to one entry can never reach the demo content itself.
    why: website.why.length === 0 ? demoWhy.map(entry => ({ ...entry })) : website.why,
    stats: website.stats.length === 0 ? demoStats.map(entry => ({ ...entry })) : website.stats,
    reviews: website.reviews.length === 0 ? demoReviews.map(entry => ({ ...entry })) : website.reviews,
    cases: website.cases.length === 0 ? demoCases.map(entry => ({ ...entry })) : website.cases,
  }
}

/** The website without the demo content that was never changed by the owner. */
export function stripDemoWebsite(website: Website): Website {
  const drop = (value: string, demo: string) => same(value, demo) ? "" : value
  const without = <T extends { id: string }>(list: T[], demo: T[]) => list.filter(entry => !demo.some(sample => sample.id === entry.id && JSON.stringify(sample) === JSON.stringify(entry)))
  return {
    ...website,
    heroTitle: drop(website.heroTitle, demoWebsiteTexts.heroTitle),
    announcement: drop(website.announcement, demoWebsiteTexts.announcement),
    about: drop(website.about, demoWebsiteTexts.about),
    safety: drop(website.safety, demoWebsiteTexts.safety),
    guarantee: drop(website.guarantee, demoWebsiteTexts.guarantee),
    seoTitle: drop(website.seoTitle, demoWebsiteTexts.seoTitle),
    seoDescription: drop(website.seoDescription, demoWebsiteTexts.seoDescription),
    social: {
      facebook: drop(website.social.facebook, demoWebsiteTexts.social.facebook),
      instagram: drop(website.social.instagram, demoWebsiteTexts.social.instagram),
      x: drop(website.social.x, demoWebsiteTexts.social.x),
    },
    why: without(website.why, demoWhy),
    stats: without(website.stats, demoStats),
    reviews: without(website.reviews, demoReviews),
    cases: without(website.cases, demoCases),
  }
}

/** The company with its empty extra fields filled. The confirmed contacts are never touched. */
export function applyDemoCompany(company: Company): Company {
  return {
    ...company,
    hours: company.hours.trim() ? company.hours : demoCompanyTexts.hours,
    taxNote: company.taxNote.trim() ? company.taxNote : demoCompanyTexts.taxNote,
    terms: company.terms.trim() ? company.terms : demoCompanyTexts.terms,
  }
}

export function stripDemoCompany(company: Company): Company {
  return {
    ...company,
    hours: same(company.hours, demoCompanyTexts.hours) ? "" : company.hours,
    taxNote: same(company.taxNote, demoCompanyTexts.taxNote) ? "" : company.taxNote,
    terms: same(company.terms, demoCompanyTexts.terms) ? "" : company.terms,
  }
}

export function applyDemoSettings(settings: PanelSettings): PanelSettings {
  return {
    ...settings,
    company: applyDemoCompany(settings.company),
    coverage: settings.coverage.length === 0 ? demoCoverage : settings.coverage,
    website: applyDemoWebsite(settings.website),
  }
}

export function stripDemoSettings(settings: PanelSettings): PanelSettings {
  return {
    ...settings,
    company: stripDemoCompany(settings.company),
    coverage: settings.coverage.filter(area => !demoCoverage.includes(area)),
    website: stripDemoWebsite(settings.website),
  }
}

export const isDemoMember = (member: TeamMember) => member.id.startsWith(DEMO_TEAM_PREFIX) && member.name.includes(DEMO_WORD)
export const isDemoActivity = (entry: ActivityEntry) => entry.id.startsWith(DEMO_ACTIVITY_PREFIX)

/** True when the owner has not entered anything yet in the parts the demo fills. */
export function settingsArePristine(settings: PanelSettings): boolean {
  const { company, website } = settings
  return settings.coverage.length === 0
    && website.why.length === 0 && website.stats.length === 0 && website.reviews.length === 0 && website.cases.length === 0
    && !website.heroTitle.trim() && !website.announcement.trim() && !website.about.trim() && !website.safety.trim() && !website.guarantee.trim()
    && !website.seoTitle.trim() && !website.seoDescription.trim()
    && !website.social.facebook && !website.social.instagram && !website.social.x
    && !company.hours.trim() && !company.taxNote.trim() && !company.terms.trim()
}
