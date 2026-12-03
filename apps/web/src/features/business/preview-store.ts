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

// Every demo record is labelled as demo content; the owner replaces it with real customers and requests.
export function buildBusinessDemo(): BusinessState {
  const customers: Customer[] = [
    { id: "demo-customer-1", name: "عميل تجريبي 01", kind: "individual", phone: "+967 700 000 001", area: "منطقة تجريبية أ", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-28T09:00:00.000Z" },
    { id: "demo-customer-2", name: "شركة تجريبية 02", kind: "company", phone: "+967 700 000 002", area: "منطقة تجريبية ب", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-29T11:30:00.000Z" },
    { id: "demo-customer-3", name: "جهة حكومية تجريبية 03", kind: "government", phone: "+967 700 000 003", area: "منطقة تجريبية أ", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-11-30T08:15:00.000Z" },
    { id: "demo-customer-4", name: "عميل تجريبي 04", kind: "individual", phone: "+967 700 000 004", area: "منطقة تجريبية ج", notes: "بيانات تجريبية للمعاينة فقط.", created_at: "2026-12-01T14:45:00.000Z" },
  ]
  const requests: SaleRequest[] = [
    { id: "demo-request-1", reference: "RQ-0001", customer_id: "demo-customer-1", customer_name: "عميل تجريبي 01", phone: "+967 700 000 001", channel: "website", area: "منطقة تجريبية أ", lines: [{ name: "بخاخ حشرات منزلي (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "new", created_at: "2026-12-02T09:20:00.000Z" },
    { id: "demo-request-2", reference: "RQ-0002", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", channel: "whatsapp", area: "منطقة تجريبية ب", lines: [{ name: "مكافحة الصراصير (تجريبي)", qty: 2 }], notes: "طلب تجريبي للمعاينة فقط.", status: "reviewing", created_at: "2026-12-02T12:05:00.000Z" },
    { id: "demo-request-3", reference: "RQ-0003", customer_id: "demo-customer-3", customer_name: "جهة حكومية تجريبية 03", phone: "+967 700 000 003", channel: "phone", area: "منطقة تجريبية أ", lines: [{ name: "عقد سنوي للمنازل (تجريبي)", qty: 1 }], notes: "طلب تجريبي للمعاينة فقط.", status: "quoted", created_at: "2026-12-01T10:40:00.000Z" },
    { id: "demo-request-4", reference: "RQ-0004", customer_id: "demo-customer-4", customer_name: "عميل تجريبي 04", phone: "+967 700 000 004", channel: "website", area: "منطقة تجريبية ج", lines: [{ name: "جل للصراصير (تجريبي)", qty: 3 }], notes: "طلب تجريبي للمعاينة فقط.", status: "done", created_at: "2026-11-30T16:10:00.000Z" },
  ]
  const quotes: Quote[] = [
    { id: "demo-quote-1", reference: "QT-0001", request_id: "demo-request-3", customer_id: "demo-customer-3", customer_name: "جهة حكومية تجريبية 03", phone: "+967 700 000 003", lines: [{ description: "عقد سنوي للمنازل (تجريبي)", qty: 1, unit_price: "33600.00" }, { description: "شبك حماية من الحشرات (تجريبي)", qty: 2, unit_price: "6500.00" }], status: "sent", valid_until: "2026-12-17", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-01T13:00:00.000Z" },
    { id: "demo-quote-2", reference: "QT-0002", request_id: "demo-request-2", customer_id: "demo-customer-2", customer_name: "شركة تجريبية 02", phone: "+967 700 000 002", lines: [{ description: "مكافحة الفئران (تجريبي)", qty: 2, unit_price: "15000.00" }], status: "draft", valid_until: "2026-12-20", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-12-02T14:30:00.000Z" },
    { id: "demo-quote-3", reference: "QT-0003", request_id: "demo-request-4", customer_id: "demo-customer-4", customer_name: "عميل تجريبي 04", phone: "+967 700 000 004", lines: [{ description: "جل للصراصير (تجريبي)", qty: 3, unit_price: "2500.00" }], status: "approved", valid_until: "2026-12-10", notes: "عرض سعر تجريبي للمعاينة فقط.", created_at: "2026-11-30T17:00:00.000Z" },
  ]
  return { customers, requests, quotes }
}

export function loadBusinessDemo() { state = buildBusinessDemo(); emit() }
