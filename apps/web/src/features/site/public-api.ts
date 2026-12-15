"use client"

// The public website's one data layer. In production the catalog, the request form and request tracking talk to
// the real API through the same-origin /identity-api proxy; the in-browser preview (demo content included) is a
// development tool only and is never what a visitor sees. The panel keeps using the preview store untouched.
// API items are converted here, once, into the shape the site pages already render (PreviewState + categories),
// so no page knows the wire format. The public catalog carries no media, so production items honestly show the
// icon fallback instead of a picture.
import { useEffect, useMemo, useSyncExternalStore } from "react"
import type { AttributeValue, CatalogItem, CatalogKind } from "@/features/catalog/model"
import type { PreviewState } from "@/features/catalog/preview-store"
import { usePreviewState } from "@/features/catalog/use-preview"
import type { Category, PanelSettings } from "@/features/settings/model"
import { useSettings } from "@/features/settings/store"
import { KINDS, publicRequestPhone, publicRequestReference } from "./model"

/** True in a production build: the visitor gets the real catalog and real request submission. */
export const publicApiLive = process.env.NODE_ENV === "production"

export type SiteCatalogStatus = "loading" | "ready" | "error"

type CatalogSnapshot = {
  status: SiteCatalogStatus
  state: PreviewState
  categories: Record<CatalogKind, Category[]>
}

const emptyState = (): PreviewState => ({
  product: { items: [], media: {} },
  service: { items: [], media: {} },
  bundle: { items: [], media: {} },
})
const emptyCategories = (): Record<CatalogKind, Category[]> => ({ product: [], service: [], bundle: [] })

let snapshot: CatalogSnapshot = { status: "loading", state: emptyState(), categories: emptyCategories() }
let started = false
const listeners = new Set<() => void>()

function emit() { for (const listener of listeners) listener() }
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const getSnapshot = () => snapshot
const serverSnapshot: CatalogSnapshot = { status: "loading", state: emptyState(), categories: emptyCategories() }
const getServerSnapshot = () => serverSnapshot

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null)
const amountPattern = /^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/

function cleanAttributes(value: unknown): Record<string, AttributeValue> {
  if (!isRecord(value)) return {}
  const attributes: Record<string, AttributeValue> = {}
  for (const [key, entry] of Object.entries(value).slice(0, 100)) {
    if (key.length > 80) continue
    if (entry === null || typeof entry === "boolean" || (typeof entry === "number" && Number.isFinite(entry))) attributes[key] = entry
    else if (typeof entry === "string" && entry.length <= 1000) attributes[key] = entry
  }
  return attributes
}

// A stable, URL-safe category identifier derived from the category name the API sends, so a category address
// keeps working across visits even though the public catalog has no category ids of its own.
function categoryId(kind: CatalogKind, name: string): string {
  let hash = 0x811c9dc5
  const source = kind + ":" + name
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return "cat-" + kind + "-" + (hash >>> 0).toString(16).padStart(8, "0")
}

type KindCatalog = { items: CatalogItem[]; categories: Category[] }

/** One kind of the public catalog ({data:[...]}) as catalog items plus the categories their names imply.
 *  Items without a category share one plainly named group, so they stay reachable from the category views.
 *  Property labels are not part of the public contract, so categories carry no fields and no property rows
 *  are invented for the visitor. */
export function convertPublicKind(kind: CatalogKind, body: unknown): KindCatalog {
  const rows = isRecord(body) && Array.isArray(body.data) ? body.data : []
  const categories: Category[] = []
  const byName = new Map<string, Category>()
  const categoryFor = (name: string | null): Category => {
    const label = name ?? { product: "كل المنتجات", service: "كل الخدمات", bundle: "كل الباقات" }[kind]
    const existing = byName.get(label)
    if (existing) return existing
    let id = categoryId(kind, label)
    if (categories.some(category => category.id === id)) id = id + "-" + (categories.length + 1)
    const category: Category = { id, key: id, name: label, description: "", fields: [], demo: false }
    byName.set(label, category)
    categories.push(category)
    return category
  }
  const items: CatalogItem[] = []
  for (const row of rows) {
    if (!isRecord(row)) continue
    const id = typeof row.id === "number" && Number.isFinite(row.id) ? String(row.id) : text(row.id)
    const name = text(row.name)
    if (!id || !name) continue
    const rawAmount = typeof row.amount === "number" && Number.isFinite(row.amount) ? String(row.amount) : text(row.amount)
    const fixed = row.price_mode === "fixed" && rawAmount !== null && amountPattern.test(rawAmount)
    const categoryName = text(row.category)
    items.push({
      id,
      type_id: categoryFor(categoryName).id,
      code: text(row.code) ?? id,
      name,
      name_en: text(row.name_en),
      category: categoryName,
      description: text(row.description),
      description_en: text(row.description_en),
      price_mode: fixed ? "fixed" : "quote",
      amount: fixed ? rawAmount : null,
      currency_code: text(row.currency_code) ?? "",
      status: "published",
      published_at: null,
      published_by: null,
      attributes: cleanAttributes(row.attributes),
      revision: 1,
      media_count: 0,
      show_images: true,
      show_videos: true,
    })
  }
  return { items, categories: items.length > 0 ? categories : [] }
}

async function fetchKind(kind: CatalogKind): Promise<KindCatalog> {
  const response = await fetch("/identity-api/public/catalog/" + kind + "/items", {
    headers: { Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok) throw new Error("public catalog " + kind + " answered " + response.status)
  return convertPublicKind(kind, await response.json())
}

function loadCatalog() {
  snapshot = { ...snapshot, status: "loading" }
  emit()
  Promise.all(KINDS.map(fetchKind)).then(
    ([product, service, bundle]) => {
      snapshot = {
        status: "ready",
        state: {
          product: { items: product.items, media: {} },
          service: { items: service.items, media: {} },
          bundle: { items: bundle.items, media: {} },
        },
        categories: { product: product.categories, service: service.categories, bundle: bundle.categories },
      }
      emit()
    },
    () => {
      // Nothing partial is presented as the catalog: the visitor is told it could not be loaded and may retry.
      snapshot = { status: "error", state: emptyState(), categories: emptyCategories() }
      emit()
    },
  )
}

/** Reload the public catalog after a failure. */
export function retrySiteCatalog() {
  if (!publicApiLive) return
  started = true
  loadCatalog()
}

export type SiteCatalog = {
  settings: PanelSettings
  state: PreviewState
  status: SiteCatalogStatus
  live: boolean
  retry: () => void
}

/**
 * What every public page renders from. Production: the real published catalog, with the settings' categories
 * replaced by the ones the API items belong to (company and website texts still come from the settings, as no
 * public endpoint carries them yet). Development: the owner's preview exactly as before.
 */
export function useSiteCatalog(): SiteCatalog {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const preview = usePreviewState()
  const live = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  useEffect(() => {
    if (!publicApiLive || started) return
    started = true
    loadCatalog()
  }, [])
  const merged = useMemo(
    () => (publicApiLive ? { ...settings, categories: live.categories } : settings),
    [settings, live.categories],
  )
  if (!publicApiLive) return { settings, state: preview, status: "ready", live: false, retry: retrySiteCatalog }
  return { settings: merged, state: live.state, status: live.status, live: true, retry: retrySiteCatalog }
}

// ---- Visitor requests: real submission and real tracking in production. ----

export class PublicApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = "PublicApiError"
  }
}

function serverMessage(body: unknown): string | null {
  if (!isRecord(body)) return null
  if (isRecord(body.errors)) {
    for (const value of Object.values(body.errors)) {
      if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim()) return value[0].trim()
      if (typeof value === "string" && value.trim()) return value.trim()
    }
  }
  return text(body.message)
}

async function readBody(response: Response): Promise<unknown> {
  return response.json().catch(() => null)
}

export type PublicRequestItem = { kind: CatalogKind; id: string; quantity: number }
export type PublicRequestInput = {
  name: string
  phone: string
  area: string
  notes: string
  custom: string
  items: PublicRequestItem[]
}

/**
 * Send the visitor's request to the company and return the real reference the server issued. A reference is
 * never invented here: an unexpected answer is an error the visitor sees, with his entries left in place.
 * The CSRF token of the identity session is attached when the server offers one, so the same call works
 * whether the public route sits behind the session middleware or not.
 */
export async function submitPublicRequest(input: PublicRequestInput): Promise<{ reference: string }> {
  const headers = new Headers({ Accept: "application/json", "Content-Type": "application/json" })
  try {
    const csrf = await fetch("/identity-api/auth/csrf", { headers: { Accept: "application/json" }, credentials: "same-origin", cache: "no-store" })
    if (csrf.ok) {
      const body: unknown = await readBody(csrf)
      const token = isRecord(body) && isRecord(body.data) ? text(body.data.csrf_token) : null
      if (token) headers.set("X-CSRF-TOKEN", token)
    }
  } catch { /* no token offered: the public route may not need one */ }
  let response: Response
  try {
    response = await fetch("/identity-api/public/requests", {
      method: "POST",
      headers,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      body: JSON.stringify({
        name: input.name,
        phone: publicRequestPhone(input.phone),
        area: input.area,
        notes: input.notes,
        custom: input.custom,
        items: input.items.map(item => ({
          kind: item.kind,
          id: /^[0-9]{1,15}$/.test(item.id) ? Number(item.id) : item.id,
          quantity: item.quantity,
        })),
      }),
    })
  } catch {
    throw new PublicApiError(0, "تعذر الاتصال بالخادم، فلم نتأكد من وصول طلبك. تحقق من اتصالك وحاول مجدداً، وإن تكرر الخطأ تواصل معنا مباشرة.")
  }
  const body = await readBody(response)
  if (!response.ok) {
    if (response.status === 422) throw new PublicApiError(422, serverMessage(body) ?? "تحقق من البيانات المدخلة ثم أعد الإرسال.")
    if (response.status === 429) throw new PublicApiError(429, "أرسلت طلبات كثيرة في وقت قصير. انتظر قليلاً ثم حاول مجدداً.")
    throw new PublicApiError(response.status, "تعذر إرسال الطلب الآن. حاول مجدداً بعد قليل، وإن استمر الخطأ تواصل معنا مباشرة.")
  }
  const data = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : null
  const reference = data ? text(data.reference) ?? (typeof data.reference === "number" ? String(data.reference) : null) : null
  if (!reference) {
    throw new PublicApiError(502, "وصلنا رد غير متوقع من الخادم ولم يظهر رقم مرجعي لطلبك. تواصل معنا قبل إعادة الإرسال حتى لا يتكرر الطلب.")
  }
  return { reference }
}

export type PublicTrackedRequest = {
  reference: string
  status: string
  createdAt: string | null
  area: string | null
  lines: { name: string; qty: number }[]
  quote: { reference: string; status: string; validUntil: string | null; total: string | null; currency: string | null } | null
}

function trackedLines(data: Record<string, unknown>): { name: string; qty: number }[] {
  const rows = Array.isArray(data.lines) ? data.lines : Array.isArray(data.items) ? data.items : []
  const lines: { name: string; qty: number }[] = []
  for (const row of rows) {
    if (!isRecord(row)) continue
    const name = text(row.name) ?? text(row.title) ?? text(row.item_name)
    if (!name) continue
    const rawQty = typeof row.qty === "number" ? row.qty : typeof row.quantity === "number" ? row.quantity : Number(text(row.qty) ?? text(row.quantity) ?? "1")
    lines.push({ name, qty: Number.isFinite(rawQty) && rawQty > 0 ? Math.trunc(rawQty) : 1 })
  }
  const custom = text(data.custom)
  if (custom && !lines.some(line => line.name === custom)) lines.push({ name: custom, qty: 1 })
  return lines
}

/** The visitor's own request, proven by its reference and the phone it was made with. Nothing about which of
 *  the two did not match is revealed: a 404 is the only answer for a wrong pair. */
export async function fetchPublicRequest(reference: string, phone: string): Promise<PublicTrackedRequest> {
  let response: Response
  try {
    response = await fetch(
      "/identity-api/public/requests/" + encodeURIComponent(publicRequestReference(reference)) + "?phone=" + encodeURIComponent(publicRequestPhone(phone)),
      { headers: { Accept: "application/json" }, cache: "no-store", redirect: "error" },
    )
  } catch {
    throw new PublicApiError(0, "تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مجدداً.")
  }
  const body = await readBody(response)
  if (!response.ok) {
    if (response.status === 404) throw new PublicApiError(404, "لم نجد طلباً بهذا الرقم والهاتف. تأكد منهما وحاول مجدداً.")
    if (response.status === 429) throw new PublicApiError(429, "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.")
    throw new PublicApiError(response.status, serverMessage(body) ?? "تعذر عرض حالة الطلب الآن. حاول مجدداً بعد قليل.")
  }
  const data = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : null
  if (!data) throw new PublicApiError(502, "وصلنا رد غير متوقع من الخادم. حاول مجدداً بعد قليل.")
  const quote = isRecord(data.quote)
    ? {
        reference: text(data.quote.reference) ?? "",
        status: text(data.quote.status) ?? "",
        validUntil: text(data.quote.valid_until),
        total: typeof data.quote.total === "number" ? String(data.quote.total) : text(data.quote.total) ?? text(data.quote.amount),
        currency: text(data.quote.currency_code) ?? text(data.quote.currency),
      }
    : null
  return {
    reference: text(data.reference) ?? reference.trim(),
    status: text(data.status) ?? "",
    createdAt: text(data.created_at),
    area: text(data.area),
    lines: trackedLines(data),
    quote: quote && (quote.reference || quote.status) ? quote : null,
  }
}
