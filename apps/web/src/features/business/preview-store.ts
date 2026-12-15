// In-memory sales and customer data used only while the backend is not connected. It never leaves the browser tab.
// This module has no runtime imports so it can be loaded by the Node test suite.
import type { BusinessState, Customer, Quote, SaleRequest } from "./model"

let state: BusinessState = { customers: [], requests: [], quotes: [] }
const listeners = new Set<() => void>()
const SERVER_SNAPSHOT: BusinessState = Object.freeze({ customers: [], requests: [], quotes: [] }) as BusinessState

function emit() { for (const listener of listeners) listener() }

export function subscribeBusiness(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function businessSnapshot(): BusinessState { return state }
export function businessServerSnapshot(): BusinessState { return SERVER_SNAPSHOT }
export function updateBusiness(update: (current: BusinessState) => BusinessState) {
  state = update(state)
  emit()
}
export function clearBusiness() { state = { customers: [], requests: [], quotes: [] }; emit() }
export function replaceBusiness(next: BusinessState) { state = next; emit() }

// Reading back what was stored in the browser or supplied in a backup file: anything that does not fit the record
// shape is dropped, so a damaged store can never break the panel.
const CUSTOMER_KINDS = ["individual", "company", "government"]
const CHANNELS = ["website", "whatsapp", "phone", "visit"]
const REQUEST_STATUSES = ["new", "reviewing", "quoted", "done", "cancelled"]
const QUOTE_STATUSES = ["draft", "sent", "approved", "rejected"]
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : null
const optional = (value: unknown, max: number) => value === null || value === undefined ? null : text(value, max)
const stamp = (value: unknown) => typeof value === "string" && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : null
const quantity = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 100000 ? value : null

function cleanCustomer(value: unknown): Customer | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80), name = text(value.name, 160)?.trim(), phone = text(value.phone, 30), created = stamp(value.created_at)
  if (!id || !name || !phone || !created || !CUSTOMER_KINDS.includes(value.kind as Customer["kind"])) return null
  return { id, name, kind: value.kind as Customer["kind"], phone, area: text(value.area, 120) ?? "", notes: text(value.notes, 1000) ?? "", created_at: created }
}

function cleanRequest(value: unknown): SaleRequest | null {
  if (!isRecord(value) || !Array.isArray(value.lines) || value.lines.length === 0 || value.lines.length > 30) return null
  const id = text(value.id, 80), reference = text(value.reference, 40), name = text(value.customer_name, 160)?.trim(), phone = text(value.phone, 30), created = stamp(value.created_at)
  if (!id || !reference || !name || !phone || !created) return null
  if (!CHANNELS.includes(value.channel as SaleRequest["channel"]) || !REQUEST_STATUSES.includes(value.status as SaleRequest["status"])) return null
  const lines: SaleRequest["lines"] = []
  for (const entry of value.lines) {
    if (!isRecord(entry)) return null
    const lineName = text(entry.name, 160)?.trim(), qty = quantity(entry.qty)
    if (!lineName || qty === null) return null
    lines.push({ name: lineName, qty })
  }
  return {
    id, reference, customer_id: optional(value.customer_id, 80), customer_name: name, phone,
    channel: value.channel as SaleRequest["channel"], area: text(value.area, 120) ?? "", lines,
    notes: text(value.notes, 1000) ?? "", status: value.status as SaleRequest["status"], created_at: created,
  }
}

function cleanQuote(value: unknown): Quote | null {
  if (!isRecord(value) || !Array.isArray(value.lines) || value.lines.length === 0 || value.lines.length > 30) return null
  const id = text(value.id, 80), reference = text(value.reference, 40), name = text(value.customer_name, 160)?.trim(), phone = text(value.phone, 30), created = stamp(value.created_at)
  if (!id || !reference || !name || !phone || !created || !QUOTE_STATUSES.includes(value.status as Quote["status"])) return null
  const lines: Quote["lines"] = []
  for (const entry of value.lines) {
    if (!isRecord(entry)) return null
    const description = text(entry.description, 200)?.trim(), qty = quantity(entry.qty), unitPrice = text(entry.unit_price, 40)
    if (!description || qty === null || unitPrice === null || !/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(unitPrice)) return null
    lines.push({ description, qty, unit_price: unitPrice })
  }
  const validUntil = text(value.valid_until, 40) ?? ""
  if (validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) return null
  return {
    id, reference, request_id: optional(value.request_id, 80), customer_id: optional(value.customer_id, 80), customer_name: name, phone, lines,
    status: value.status as Quote["status"], valid_until: validUntil, notes: text(value.notes, 1000) ?? "", created_at: created,
  }
}

function cleanList<T extends { id: string }>(value: unknown, clean: (entry: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) return null
  const list: T[] = []
  const seen = new Set<string>()
  for (const entry of value) {
    const cleaned = clean(entry)
    if (!cleaned) continue
    const id = cleaned.id
    if (seen.has(id)) continue
    seen.add(id)
    list.push(cleaned)
  }
  return list
}

/** A complete, well-formed state, or null when the stored value is not one. Invalid records are dropped. */
export function sanitizeBusinessState(value: unknown): BusinessState | null {
  if (!isRecord(value)) return null
  const customers = cleanList(value.customers, cleanCustomer)
  const requests = cleanList(value.requests, cleanRequest)
  const quotes = cleanList(value.quotes, cleanQuote)
  if (!customers || !requests || !quotes) return null
  return { customers, requests, quotes }
}

// Every demo record is labelled as demo content; the owner replaces it with real customers and requests.
export function buildBusinessDemo(): BusinessState {
  const customers: Customer[] = [
    { id: "demo-customer-1", name: "عميل تجريبي 01", kind: "individual", phone: "+967 700 000 001", area: "منطقة تجريبية أ", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-28T09:00:00.000Z" },
    { id: "demo-customer-2", name: "شركة تجريبية 02", kind: "company", phone: "+967 700 000 002", area: "منطقة تجريبية ب", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-29T11:30:00.000Z" },
    { id: "demo-customer-3", name: "جهة حكومية تجريبية 03", kind: "government", phone: "+967 700 000 003", area: "منطقة تجريبية أ", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-30T08:15:00.000Z" },
    { id: "demo-customer-4", name: "عميل تجريبي 04", kind: "individual", phone: "+967 700 000 004", area: "منطقة تجريبية ج", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-01T14:45:00.000Z" },
    { id: "demo-customer-5", name: "عميل تجريبي 05", kind: "individual", phone: "+967 700 000 005", area: "منطقة تجريبية ب", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-02T08:10:00.000Z" },
    { id: "demo-customer-6", name: "شركة تجريبية 06", kind: "company", phone: "+967 700 000 006", area: "منطقة تجريبية ج", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-02T11:25:00.000Z" },
    { id: "demo-customer-7", name: "جهة حكومية تجريبية 07", kind: "government", phone: "+967 700 000 007", area: "منطقة تجريبية أ", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-03T07:50:00.000Z" },
    { id: "demo-customer-8", name: "عميل تجريبي 08", kind: "individual", phone: "+967 700 000 008", area: "منطقة تجريبية ج", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-03T09:30:00.000Z" },
  ]
  const requests: SaleRequest[] = [
    { id: "demo-request-1", reference: "RQ-0001", customer_id: "demo-customer-1", customer_name: "عميل تجريبي 01", phone: "+967 700 000 001", channel: "website", area: "منطقة تجريبية أ", lines: [{ name: "بخاخ حشرات منزلي (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "new", created_at: "2026-12-02T09:20:00.000Z" },
    { id: "demo-request-2", reference: "RQ-0002", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", channel: "whatsapp", area: "منطقة تجريبية ب", lines: [{ name: "مكافحة الصراصير (تجريبي)", qty: 2 }], notes: "طلب تجريبي للمعاينة فقط.", status: "reviewing", created_at: "2026-12-02T12:05:00.000Z" },
    { id: "demo-request-3", reference: "RQ-0003", customer_id: "demo-customer-3", customer_name: "جهة حكومية تجريبية 03", phone: "+967 700 000 003", channel: "phone", area: "منطقة تجريبية أ", lines: [{ name: "عقد سنوي للمنازل (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "quoted", created_at: "2026-12-01T10:40:00.000Z" },
    { id: "demo-request-4", reference: "RQ-0004", customer_id: "demo-customer-4", customer_name: "عميل تجريبي 04", phone: "+967 700 000 004", channel: "website", area: "منطقة تجريبية ج", lines: [{ name: "جل للصراصير (تجريبي)", qty: 3 }], notes: "طلب تجريبي للمعاينة فقط.", status: "done", created_at: "2026-11-30T16:10:00.000Z" },
    { id: "demo-request-5", reference: "RQ-0005", customer_id: "demo-customer-5", customer_name: "عميل تجريبي 05", phone: "+967 700 000 005", channel: "website", area: "منطقة تجريبية ب", lines: [{ name: "مكافحة النمل (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "new", created_at: "2026-12-03T08:30:00.000Z" },
    { id: "demo-request-6", reference: "RQ-0006", customer_id: "demo-customer-6", customer_name: "شركة تجريبية 06", phone: "+967 700 000 006", channel: "whatsapp", area: "منطقة تجريبية ج", lines: [{ name: "رش البعوض والذباب (تجريبي)", qty: 2 }, { name: "شبك حماية من الحشرات (تجريبي)", qty: 4 }], notes: "طلب تجريبي للمعاينة فقط.", status: "reviewing", created_at: "2026-12-03T10:15:00.000Z" },
    { id: "demo-request-7", reference: "RQ-0007", customer_id: "demo-customer-7", customer_name: "جهة حكومية تجريبية 07", phone: "+967 700 000 007", channel: "phone", area: "منطقة تجريبية أ", lines: [{ name: "باقة المنشآت التجارية (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "quoted", created_at: "2026-12-02T15:40:00.000Z" },
    { id: "demo-request-8", reference: "RQ-0008", customer_id: "demo-customer-8", customer_name: "عميل تجريبي 08", phone: "+967 700 000 008", channel: "website", area: "منطقة تجريبية ج", lines: [{ name: "باقة زيارة واحدة (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "done", created_at: "2026-12-01T09:05:00.000Z" },
    { id: "demo-request-9", reference: "RQ-0009", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", channel: "visit", area: "منطقة تجريبية ب", lines: [{ name: "مكافحة الفئران (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "done", created_at: "2026-11-29T13:20:00.000Z" },
    { id: "demo-request-10", reference: "RQ-0010", customer_id: "demo-customer-3", customer_name: "جهة حكومية تجريبية 03", phone: "+967 700 000 003", channel: "phone", area: "منطقة تجريبية أ", lines: [{ name: "معالجة النمل الأبيض (تجريبي)", qty: 1 }], notes: "طلب تجريبي ملغي للمعاينة فقط.", status: "cancelled", created_at: "2026-11-28T10:00:00.000Z" },
  ]
  const quotes: Quote[] = [
    { id: "demo-quote-1", reference: "QT-0001", request_id: "demo-request-3", customer_id: "demo-customer-3", customer_name: "جهة حكومية تجريبية 03", phone: "+967 700 000 003", lines: [{ description: "عقد سنوي للمنازل (تجريبي)", qty: 1, unit_price: "33600.00" }, { description: "شبك حماية من الحشرات (تجريبي)", qty: 2, unit_price: "6500.00" }], status: "sent", valid_until: "2026-12-17", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-01T13:00:00.000Z" },
    { id: "demo-quote-2", reference: "QT-0002", request_id: "demo-request-2", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", lines: [{ description: "مكافحة الفئران (تجريبي)", qty: 2, unit_price: "15000.00" }], status: "draft", valid_until: "2026-12-20", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-02T14:30:00.000Z" },
    { id: "demo-quote-3", reference: "QT-0003", request_id: "demo-request-4", customer_id: "demo-customer-4", customer_name: "عميل تجريبي 04", phone: "+967 700 000 004", lines: [{ description: "جل للصراصير (تجريبي)", qty: 3, unit_price: "2500.00" }], status: "approved", valid_until: "2026-12-10", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-11-30T17:00:00.000Z" },
    { id: "demo-quote-4", reference: "QT-0004", request_id: "demo-request-7", customer_id: "demo-customer-7", customer_name: "جهة حكومية تجريبية 07", phone: "+967 700 000 007", lines: [{ description: "باقة المنشآت التجارية (تجريبي)", qty: 1, unit_price: "48000.00" }, { description: "تعقيم خزانات المياه (تجريبي)", qty: 2, unit_price: "10000.00" }], status: "sent", valid_until: "2026-12-06", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-02T16:10:00.000Z" },
    { id: "demo-quote-5", reference: "QT-0005", request_id: "demo-request-6", customer_id: "demo-customer-6", customer_name: "شركة تجريبية 06", phone: "+967 700 000 006", lines: [{ description: "رش البعوض والذباب (تجريبي)", qty: 2, unit_price: "9000.00" }, { description: "شبك حماية من الحشرات (تجريبي)", qty: 4, unit_price: "6500.00" }], status: "draft", valid_until: "2026-12-25", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-03T11:00:00.000Z" },
    { id: "demo-quote-6", reference: "QT-0006", request_id: "demo-request-9", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", lines: [{ description: "مكافحة الفئران (تجريبي)", qty: 1, unit_price: "15000.00" }], status: "rejected", valid_until: "2026-12-05", notes: "عرض سعر تجريبي مرفوض للمعاينة فقط.", created_at: "2026-11-29T14:00:00.000Z" },
  ]
  return { customers, requests, quotes }
}

// Demo data must never replace a non-empty business workspace.
export function loadBusinessDemo() {
  if (state.customers.length || state.requests.length || state.quotes.length) return
  state = buildBusinessDemo()
  emit()
}

export function clearBusinessDemo() {
  const quotes = state.quotes.filter(entry => !entry.id.startsWith("demo-"))
  const requests = state.requests.filter(entry => !entry.id.startsWith("demo-") || quotes.some(quote => quote.request_id === entry.id))
  const customers = state.customers.filter(entry => !entry.id.startsWith("demo-") ||
    requests.some(request => request.customer_id === entry.id) || quotes.some(quote => quote.customer_id === entry.id))
  state = { customers, requests, quotes }
  emit()
}
