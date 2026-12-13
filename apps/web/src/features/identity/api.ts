import type { Preferences } from "@/lib/preferences/definition"

export type IdentityProfile = { id: string; name: string; email: string; organization_id: string; permissions: string[]; preferences: Preferences | null; must_change_password: boolean; is_owner: boolean }
export type PageMeta = { page: number; last_page: number; total: number; currency_code?: string }
export type Envelope<T> = { data: T; meta?: PageMeta }
export type Company = { id: string | number; code: string; name: string; name_en: string | null; email: string | null; phone: string | null; address: string | null; currency_code: string; timezone: string }
export type Branch = { id: string | number; code: string; name: string; active: boolean }
export type Staff = { id: string | number; name: string; email: string; active: boolean; role_ids: string[]; must_change_password: boolean }
export type Role = { id: string | number; key: string; name: string; permissions: string[] }
export type AuditEvent = { id: string | number; actor_id: string | number; action: string; occurred_at: string; correlation_id: string; resource_type: string | null; resource_id: string | number | null }
export type VisitorRequestStatus = "new" | "contacted" | "in_progress" | "completed" | "cancelled"
export type VisitorRequestItem = { kind: "product" | "service" | "bundle"; id: string; code: string; name: string; quantity: number }
export type VisitorRequest = { id: string; name: string; phone: string; area: string | null; notes: string | null; reference: string; status: VisitorRequestStatus; items: VisitorRequestItem[]; custom: string | null; created_at: string; updated_at: string }

export const SESSION_EXPIRED_EVENT = "riyada-identity-session-expired"
export class IdentityError extends Error {
  constructor(public readonly status: number, public readonly fields: Record<string, string[]> = {}) {
    super(status === 401 ? "انتهت الجلسة أو بيانات الدخول غير صحيحة." :
      status === 403 ? "لا تملك صلاحية تنفيذ هذه العملية، أو يلزم تغيير كلمة المرور." :
      status === 404 ? "الخدمة غير مفعلة أو السجل غير متاح." :
      status === 409 ? "تغيّر السجل منذ فتحه. حدّث القائمة قبل التعديل مجدداً." :
      status === 413 ? "حجم الملف أكبر من الحد المسموح به على الخادم." :
      status === 419 ? "انتهى رمز الحماية. أعد المحاولة بعد التحقق من حالة الجلسة." :
      status === 422 ? "تحقق من الحقول المدخلة أو كلمة المرور الحالية." :
      status === 429 ? "محاولات كثيرة. أعد المحاولة لاحقاً." :
      "تعذر الاتصال بالخدمة أو إكمال العملية. تحقق من النتيجة قبل تكرارها.")
    this.name = "IdentityError"
  }
}
export function messageFor(error: unknown) { return error instanceof IdentityError ? error.message : "تعذر الاتصال بالخادم. تحقق من تشغيل الخدمة." }

const paths = /^(?:auth\/(?:csrf|login|me|logout)|profile\/(?:preferences|password)|organization(?:\/branches(?:\/[1-9][0-9]{0,17})?)?|identity\/(?:users(?:\/[1-9][0-9]{0,17})?|roles(?:\/[1-9][0-9]{0,17})?|permissions|audit|requests(?:\/[1-9][0-9]{0,17})?)|catalog\/(?:product|service|bundle)\/(?:types|items(?:\/[1-9][0-9]{0,17}(?:\/media(?:\/links|\/[1-9][0-9]{0,17})?)?)?))$/
export function identityUrl(path: string, page?: number, filters?: { q?: string; status?: string; sort?: string }) {
  if (!paths.test(path)) throw new Error("Unsupported identity API path")
  if (page !== undefined && (!Number.isSafeInteger(page) || page < 1 || page > 10000)) throw new Error("Invalid page")
  const query = new URLSearchParams()
  if (page !== undefined) query.set("page", String(page))
  if (filters) {
    const catalogList = /^catalog\/(product|service|bundle)\/items$/.test(path)
    const requestList = path === "identity/requests"
    if (!catalogList && !requestList) throw new Error("Filters require a catalog or request list")
    if (filters.q !== undefined) { if (filters.q.length > 100) throw new Error("Invalid search"); if (filters.q) query.set("q", filters.q) }
    if (filters.status) {
      const statuses = requestList ? ["new","contacted","in_progress","completed","cancelled"] : ["draft","ready","published","archived"]
      if (!statuses.includes(filters.status)) throw new Error("Invalid status")
      query.set("status", filters.status)
    }
    if (filters.sort) { if (!catalogList || !["newest","name","code"].includes(filters.sort)) throw new Error("Invalid sort"); query.set("sort", filters.sort) }
  }
  return "/identity-api/" + path + (query.size ? "?" + query.toString() : "")
}
async function send<T>(path: string, options: RequestInit = {}, page?: number, filters?: { q?: string; status?: string; sort?: string }): Promise<Envelope<T>> {
  const headers = new Headers(options.headers)
  headers.set("Accept", "application/json")
  const response = await fetch(identityUrl(path, page, filters), { ...options, headers, credentials: "same-origin", cache: "no-store", redirect: "error" })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && !options.signal?.aborted && typeof window !== "undefined" && !["auth/me","auth/login","auth/csrf"].includes(path)) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    const fields = body && typeof body === "object" && "errors" in body && body.errors && typeof body.errors === "object" ? body.errors as Record<string,string[]> : {}
    throw new IdentityError(response.status, fields)
  }
  if (!body || typeof body !== "object" || !("data" in body)) throw new IdentityError(502)
  return body as Envelope<T>
}
export function getIdentity<T>(path: string, page?: number, signal?: AbortSignal, filters?: { q?: string; status?: string; sort?: string }) {
  return send<T>(path, { signal }, page, filters)
}
async function write<T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: BodyInit, contentType?: string): Promise<Envelope<T>> {
  // Fresh CSRF for each deliberate write, never persist a token or replay an uncertain mutation.
  const { data: csrf } = await getIdentity<{csrf_token: string}>("auth/csrf")
  if (typeof csrf.csrf_token !== "string" || !csrf.csrf_token) throw new IdentityError(502)
  const headers = new Headers({ "X-CSRF-TOKEN": csrf.csrf_token })
  if (contentType) headers.set("Content-Type", contentType)
  return send<T>(path, { method, headers, body })
}
export function mutateIdentity<T>(path: string, method: "POST" | "PATCH", data: Record<string, unknown>) {
  return write<T>(path, method, JSON.stringify(data), "application/json")
}
// Multipart uploads let the browser set the boundary; the file is never read into memory by the client code.
export function uploadIdentity<T>(path: string, form: FormData) {
  return write<T>(path, "POST", form)
}
export function deleteIdentity<T>(path: string, data?: Record<string, unknown>) {
  return write<T>(path, "DELETE", data ? JSON.stringify(data) : undefined, data ? "application/json" : undefined)
}
export function profileIsValid(value: unknown): value is IdentityProfile {
  if (!value || typeof value !== "object") return false
  const v = value as Partial<IdentityProfile>
  return typeof v.id === "string" && typeof v.name === "string" && typeof v.email === "string" && typeof v.organization_id === "string" &&
    Array.isArray(v.permissions) && v.permissions.every(x => typeof x === "string") && typeof v.must_change_password === "boolean" && typeof v.is_owner === "boolean"
}
export const permissionLabels: Record<string,string> = {
 "organization.profile.read":"قراءة بيانات الشركة","organization.profile.update":"تعديل بيانات الشركة",
 "organization.branch.manage":"إدارة الفروع","identity.user.read":"قراءة الموظفين","identity.user.manage":"إدارة الموظفين",
 "identity.role.read":"قراءة الأدوار","identity.role.manage":"إدارة الأدوار","identity.audit.read":"قراءة التدقيق", "catalog.read":"قراءة الكتالوج", "catalog.manage":"إدارة الكتالوج",
 "requests.read":"قراءة طلبات الزوار","requests.manage":"إدارة طلبات الزوار"
}
