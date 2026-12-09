// Sales and customers in the owner's language: requests with a reference number, quotes with lines and a total,
// and customer records. This module has no runtime imports so the Node test suite can load it.
export type CustomerKind = "individual" | "company" | "government"
export type Customer = { id: string; name: string; kind: CustomerKind; phone: string; area: string; notes: string; created_at: string }
export type RequestChannel = "website" | "whatsapp" | "phone" | "visit"
export type RequestStatus = "new" | "reviewing" | "quoted" | "done" | "cancelled"
export type RequestLine = { name: string; qty: number }
export type SaleRequest = { id: string; reference: string; customer_id: string | null; customer_name: string; phone: string; channel: RequestChannel; area: string; lines: RequestLine[]; notes: string; status: RequestStatus; created_at: string }
export type QuoteStatus = "draft" | "sent" | "approved" | "rejected"
export type QuoteLine = { description: string; qty: number; unit_price: string }
export type Quote = { id: string; reference: string; request_id: string | null; customer_id: string | null; customer_name: string; phone: string; lines: QuoteLine[]; status: QuoteStatus; valid_until: string; notes: string; created_at: string }
export type BusinessState = { customers: Customer[]; requests: SaleRequest[]; quotes: Quote[] }

export const customerKindLabels: Record<CustomerKind, string> = { individual: "فرد", company: "شركة أو منشأة", government: "جهة حكومية" }
export const channelLabels: Record<RequestChannel, string> = { website: "الموقع الإلكتروني", whatsapp: "واتساب", phone: "اتصال هاتفي", visit: "زيارة" }
export const requestStatusLabels: Record<RequestStatus, string> = { new: "طلب جديد", reviewing: "قيد المراجعة", quoted: "أُرسل عرض سعر", done: "مكتمل", cancelled: "ملغي" }
export const quoteStatusLabels: Record<QuoteStatus, string> = { draft: "مسودة", sent: "أُرسل للعميل", approved: "معتمد", rejected: "مرفوض" }
export const REQUEST_STATUSES: RequestStatus[] = ["new", "reviewing", "quoted", "done", "cancelled"]
export const QUOTE_STATUSES: QuoteStatus[] = ["draft", "sent", "approved", "rejected"]
export const MAX_LINES = 30

export function emptyBusiness(): BusinessState {
  return { customers: [], requests: [], quotes: [] }
}

export function nextReference(prefix: string, existing: { reference: string }[]): string {
  const head = prefix + "-"
  const used = new Set(existing.map(entry => entry.reference.toUpperCase()))
  let highest = 0
  for (const entry of existing) {
    if (!entry.reference.toUpperCase().startsWith(head)) continue
    const number = Number.parseInt(entry.reference.slice(head.length), 10)
    if (Number.isInteger(number) && number > highest) highest = number
  }
  let next = highest + 1
  while (used.has(head + String(next).padStart(4, "0"))) next++
  return head + String(next).padStart(4, "0")
}

export function lineTotal(line: QuoteLine): number {
  const price = Number(line.unit_price)
  return Number.isFinite(price) && price >= 0 ? Math.round(price * line.qty * 100) / 100 : 0
}

export function quoteTotal(quote: Pick<Quote, "lines">): number {
  return Math.round(quote.lines.reduce((sum, line) => sum + lineTotal(line), 0) * 100) / 100
}

export function money(value: number | string, currency: string): string {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number)) return "—"
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(number) + " " + currency
}

// A ready message for manual WhatsApp follow-up. The panel never sends anything by itself.
export function whatsappUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "")
  if (digits.length < 6 || digits.length > 15) return null
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message)
}

const phoneOk = (phone: string) => /^[0-9+\-\s()]{6,30}$/.test(phone) && phone.replace(/\D/g, "").length >= 6

export function validateCustomer(input: { name: string; kind: string; phone: string; area: string; notes: string }, customers: Customer[], currentId?: string): string | null {
  const name = input.name.trim()
  if (!name || name.length > 160) return "أدخل اسم العميل بما لا يتجاوز 160 حرفاً."
  if (!Object.hasOwn(customerKindLabels, input.kind)) return "اختر نوع العميل."
  if (!phoneOk(input.phone)) return "أدخل رقم هاتف صحيحاً مع رمز الدولة (مثال: +967 7xx xxx xxx)."
  if (input.area.length > 120) return "المنطقة لا تتجاوز 120 حرفاً."
  if (input.notes.length > 1000) return "الملاحظات لا تتجاوز 1000 حرف."
  if (customers.some(customer => customer.id !== currentId && customer.phone.replace(/\D/g, "") === input.phone.replace(/\D/g, ""))) return "يوجد عميل مسجل بهذا الرقم."
  return null
}

export function validateRequest(input: { customer_name: string; phone: string; channel: string; area: string; lines: RequestLine[]; notes: string; status: string }): string | null {
  if (!input.customer_name.trim() || input.customer_name.length > 160) return "أدخل اسم العميل بما لا يتجاوز 160 حرفاً."
  if (!phoneOk(input.phone)) return "أدخل رقم هاتف صحيحاً مع رمز الدولة (مثال: +967 7xx xxx xxx)."
  if (!Object.hasOwn(channelLabels, input.channel)) return "اختر مصدر الطلب."
  if (input.area.length > 120) return "المنطقة لا تتجاوز 120 حرفاً."
  if (input.lines.length === 0 || input.lines.length > MAX_LINES) return "أضف عنصراً واحداً على الأقل إلى الطلب."
  for (const line of input.lines) {
    if (!line.name.trim() || line.name.length > 160) return "أدخل اسم كل عنصر بما لا يتجاوز 160 حرفاً."
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 100000) return "الكمية يجب أن تكون عدداً صحيحاً بين 1 و100000."
  }
  if (input.notes.length > 1000) return "الملاحظات لا تتجاوز 1000 حرف."
  if (!Object.hasOwn(requestStatusLabels, input.status)) return "اختر حالة الطلب."
  return null
}

export function validateQuote(input: { customer_name: string; phone: string; lines: QuoteLine[]; status: string; valid_until: string; notes: string }): string | null {
  if (!input.customer_name.trim() || input.customer_name.length > 160) return "أدخل اسم العميل بما لا يتجاوز 160 حرفاً."
  if (!phoneOk(input.phone)) return "أدخل رقم هاتف صحيحاً مع رمز الدولة (مثال: +967 7xx xxx xxx)."
  if (input.lines.length === 0 || input.lines.length > MAX_LINES) return "أضف بنداً واحداً على الأقل إلى عرض السعر."
  for (const line of input.lines) {
    if (!line.description.trim() || line.description.length > 200) return "أدخل وصف كل بند بما لا يتجاوز 200 حرف."
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 100000) return "الكمية يجب أن تكون عدداً صحيحاً بين 1 و100000."
    if (!/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(line.unit_price)) return "أدخل سعراً صحيحاً لكل بند (أرقام فقط، حتى خانتين عشريتين)."
  }
  if (!Object.hasOwn(quoteStatusLabels, input.status)) return "اختر حالة عرض السعر."
  if (input.valid_until && !/^\d{4}-\d{2}-\d{2}$/.test(input.valid_until)) return "أدخل تاريخ صلاحية صحيحاً."
  if (input.notes.length > 1000) return "الملاحظات لا تتجاوز 1000 حرف."
  return null
}

export function businessIsEmpty(value: BusinessState): boolean {
  return value.customers.length === 0 && value.requests.length === 0 && value.quotes.length === 0
}
