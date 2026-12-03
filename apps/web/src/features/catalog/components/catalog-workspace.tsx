"use client"

import { useEffect, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react"
import Link from "next/link"
import { CheckCircle2, Coins, Image as ImageIcon, Layers, LayoutGrid, List, Lock, Package, Plus, RefreshCw, Search, SlidersHorizontal, Trash2 } from "lucide-react"
import { PanelBadge, PanelButton, PanelDrawer, PanelEmpty, PanelField, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { formatDate } from "@/lib/format"
import { getIdentity, mutateIdentity, uploadIdentity, deleteIdentity, messageFor, IdentityError } from "@/features/identity/api"
import { useIdentitySession } from "@/features/identity/use-session"
import { MEDIA_PER_ITEM, filterItems, kindLabels, mediaKindFor, mediaLimits, statusLabels, validExternalUrl, validateDraft, validateType, type AttributeValue, type CatalogDraft, type CatalogField, type CatalogFilters, type CatalogItem, type CatalogKind, type CatalogMedia, type CatalogStatus, type CatalogType, type MediaKind } from "../model"
import { clearPreview, loadPreviewDemo, previewIsEmpty, updatePreview, type PreviewSlice } from "../preview-store"
import { usePreviewSlice } from "../use-preview"
import { MediaManager } from "./media-manager"

type Notice = { tone: "success" | "error" | "info"; message: string }
type Loaded = { types: CatalogType[]; items: CatalogItem[]; page: number; lastPage: number; total: number; currency: string }
type Remote = { key: string; data?: Loaded; error?: string }
type Editor = { kind: "type" } | { kind: "item"; item?: CatalogItem } | { kind: "details"; item: CatalogItem }
type MediaState = { itemId: string; token: number; list: CatalogMedia[]; error?: string }
type TypeDraft = { key: string; name: string; fields: CatalogField[] }
type EditorActions = {
  close: () => void
  saveType: (data: TypeDraft, password: string) => Promise<void>
  saveItem: (draft: CatalogDraft, password: string, existing?: CatalogItem) => Promise<void>
  upload: (itemId: string, files: File[], password: string) => void
  link: (itemId: string, url: string, mediaKind: MediaKind, title: string, password: string) => void
  move: (itemId: string, index: number, direction: -1 | 1, password: string) => void
  remove: (itemId: string, media: CatalogMedia, password: string) => void
  reloadMedia: () => void
}
const defaultFilters: CatalogFilters = { q: "", status: "", sort: "newest" }
const NARROW_QUERY = "(max-width: 700px)"
function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const isNarrow = () => window.matchMedia(NARROW_QUERY).matches
const statusTone = (status: CatalogStatus) => status === "published" ? "success" : status === "ready" ? "info" : status === "archived" ? "neutral" : "warn"
const fieldKinds: Record<CatalogField["kind"], string> = { text: "نص", integer: "عدد صحيح", boolean: "نعم / لا", select: "اختيار" }
const valueLabel = (value: AttributeValue | undefined, field: CatalogField) => value == null ? "—" : typeof value === "boolean" ? (value ? "نعم" : "لا") : field.kind === "select" ? field.options?.find(option => option.value === value)?.label ?? String(value) : String(value)
const failure = (error: unknown) => error instanceof IdentityError ? messageFor(error) : error instanceof Error ? error.message : messageFor(error)
const publishedLabel = (item: CatalogItem) => item.status !== "published" ? "غير منشور" : item.published_at && !Number.isNaN(Date.parse(item.published_at)) ? "نُشر في " + formatDate(item.published_at, { dateStyle: "medium" }) : "منشور"

function Price({ item }: { item: CatalogItem }) {
  if (item.price_mode === "quote") return <span className="rp-price">طلب عرض سعر</span>
  return <span className="rp-price rp-num">{item.amount ?? "—"}<small>{item.currency_code}</small></span>
}

export function CatalogWorkspace({ initialKind, pilot }: { initialKind: "product" | "service"; pilot: boolean }) {
  const [kind, setKind] = useState<CatalogKind>(initialKind)
  return (
    <>
      {initialKind === "service" && (
        <div className="rp-seg" role="group" aria-label="نوع الكتالوج">
          {(["service", "bundle"] as const).map(option => (
            <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>{kindLabels[option]}</button>
          ))}
        </div>
      )}
      {kind === "bundle" && <PanelNote tone="info">الباقة هنا سجل عرض مستقل. ربط الخدمات المكوّنة لها وكمياتها سيأتي مع قواعد الباقات؛ لا بيع أو حجز حالياً.</PanelNote>}
      {pilot ? <PilotCatalog key={kind} kind={kind} /> : <PreviewCatalog key={kind} kind={kind} />}
    </>
  )
}

function CatalogSkeleton() {
  return (
    <div className="rp-page" aria-busy="true" aria-label="جاري التحميل">
      <span className="rp-skeleton rp-skeleton-title" />
      <div className="rp-minis">{[0, 1, 2, 3].map(index => <span key={index} className="rp-skeleton rp-skeleton-card" />)}</div>
      <span className="rp-skeleton rp-skeleton-card" />
    </div>
  )
}

function PilotCatalog({ kind }: { kind: CatalogKind }) {
  const session = useIdentitySession(true)
  if (session.state === "loading") return <CatalogSkeleton />
  if (session.state === "guest") {
    return <PanelEmpty icon={<Lock size={28} />} title="سجّل الدخول إلى التجربة المحلية" description="تحتاج جلسة مخوّلة بإدارة الكتالوج لعرض السجلات." action={<Link className="rp-btn rp-btn-primary" href="/identity">تسجيل الدخول</Link>} />
  }
  if (session.state === "error") {
    return <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={session.retry}>إعادة المحاولة</PanelButton>}>{session.message ?? "تعذر التحقق من الجلسة."}</PanelNote>
  }
  const profile = session.profile
  if (!profile || profile.must_change_password || !profile.permissions.includes("catalog.read")) {
    return <PanelEmpty icon={<Lock size={28} />} title="لا تملك صلاحية إدارة الكتالوج" description="يلزم حساب مخول بإدارة الكتالوج. غيّر كلمة المرور المؤقتة أولاً إن وجدت." action={<Link className="rp-btn rp-btn-ghost" href="/identity">إدارة الحساب</Link>} />
  }
  return <CatalogPanel key={profile.id + ":" + kind} kind={kind} remote canEdit={profile.permissions.includes("catalog.manage")} requiresPassword={profile.is_owner} />
}

function PreviewCatalog({ kind }: { kind: CatalogKind }) {
  return <CatalogPanel kind={kind} remote={false} canEdit requiresPassword={false} />
}

function CatalogPanel({ kind, remote, canEdit, requiresPassword }: { kind: CatalogKind; remote: boolean; canEdit: boolean; requiresPassword: boolean }) {
  const { toast } = usePanel()
  const preview = usePreviewSlice(kind)
  const [filters, setFilters] = useState<CatalogFilters>(defaultFilters)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState<Remote | null>(null)
  const [viewChoice, setViewChoice] = useState<"table" | "cards" | null>(null)
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false)
  const view = viewChoice ?? (narrow ? "cards" : "table")
  const [editor, setEditor] = useState<Editor | null>(null)
  const [editorSession, setEditorSession] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [mediaState, setMediaState] = useState<MediaState | null>(null)
  const [mediaReload, setMediaReload] = useState(0)
  const [mediaReset, setMediaReset] = useState(0)

  const requestKey = JSON.stringify([kind, page, filters, refresh])
  useEffect(() => {
    if (!remote) return
    const controller = new AbortController()
    Promise.all([
      getIdentity<CatalogType[]>("catalog/" + kind + "/types", undefined, controller.signal),
      getIdentity<CatalogItem[]>("catalog/" + kind + "/items", page, controller.signal, filters),
    ]).then(([types, items]) => {
      if (controller.signal.aborted) return
      if (!Array.isArray(types.data) || !Array.isArray(items.data) || !items.meta || typeof items.meta.currency_code !== "string" || !/^[A-Z]{3}$/.test(items.meta.currency_code)) throw new IdentityError(502)
      setResult({ key: requestKey, data: { types: types.data, items: items.data, page: items.meta.page, lastPage: items.meta.last_page, total: items.meta.total, currency: items.meta.currency_code } })
    }).catch(error => { if (!controller.signal.aborted) setResult({ key: requestKey, error: messageFor(error) }) })
    return () => controller.abort()
  }, [remote, kind, page, filters, requestKey])

  const editingItemId = editor && "item" in editor ? editor.item?.id : undefined
  useEffect(() => {
    if (!remote || !editingItemId) return
    const controller = new AbortController()
    getIdentity<CatalogMedia[]>("catalog/" + kind + "/items/" + editingItemId + "/media", undefined, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!Array.isArray(data)) throw new IdentityError(502)
      setMediaState({ itemId: editingItemId, token: mediaReload, list: data })
    }).catch(error => { if (!controller.signal.aborted) setMediaState({ itemId: editingItemId, token: mediaReload, list: [], error: messageFor(error) }) })
    return () => controller.abort()
  }, [remote, kind, editingItemId, mediaReload])

  const matched = remote ? [] : filterItems(preview.items, filters)
  const loaded: Loaded | undefined = remote
    ? (result?.key === requestKey ? result.data : undefined)
    : { types: preview.types, items: matched.slice((page - 1) * 20, page * 20), page, lastPage: Math.max(1, Math.ceil(matched.length / 20)), total: matched.length, currency: "YER" }
  const error = remote && result?.key === requestKey ? result.error : undefined
  // Loading is derived from the last resolved response, so no state is set synchronously inside the effect.
  const loadedMedia = mediaState && mediaState.itemId === editingItemId && mediaState.token === mediaReload ? mediaState : null
  const media: CatalogMedia[] = !editingItemId ? [] : remote ? (loadedMedia ? loadedMedia.list : []) : (preview.media[editingItemId] ?? [])
  const mediaLoading = remote && !!editingItemId && !loadedMedia
  const mediaError = loadedMedia?.error
  const mediaCount = (item: CatalogItem) => remote ? item.media_count : (preview.media[item.id]?.length ?? 0)
  const coverOf = (item: CatalogItem) => remote ? undefined : preview.media[item.id]?.find(entry => entry.media_kind === "image")?.url
  const confirm = (password: string) => requiresPassword ? { current_password: password } : {}
  const patch = (update: (slice: PreviewSlice) => PreviewSlice) => { if (!remote) updatePreview(kind, update) }

  function close() { setEditor(null) }
  function update() { setRefresh(value => value + 1) }
  function open(next: Editor) { setNotice(null); setEditor(next); setEditorSession(value => value + 1) }
  function success(message: string) { setEditor(null); setNotice(null); update(); toast("success", message) }
  function currentMedia(itemId: string) { return remote ? (mediaState && mediaState.itemId === itemId ? mediaState.list : []) : (preview.media[itemId] ?? []) }
  function commitMedia(itemId: string, next: CatalogMedia[]) {
    if (remote) setMediaState(old => old && old.itemId === itemId ? { ...old, list: next, error: undefined } : old)
    else patch(slice => ({ ...slice, media: { ...slice.media, [itemId]: next } }))
  }
  function requirePassword(password: string) {
    if (requiresPassword && !password) { setNotice({ tone: "error", message: "أدخل كلمة مرور المالك لتأكيد العملية." }); return false }
    return true
  }
  async function saveType(data: TypeDraft, password: string) {
    if (busy || !loaded) return
    setBusy(true); setNotice(null)
    try {
      const issue = validateType(data.key, data.name, data.fields); if (issue) throw new Error(issue)
      if (loaded.types.length >= 100) throw new Error("تم بلوغ الحد الحالي للأنواع.")
      if (loaded.types.some(type => type.key === data.key)) throw new Error("مفتاح النوع مستخدم مسبقاً.")
      if (remote) await mutateIdentity("catalog/" + kind + "/types", "POST", { ...data, ...confirm(password) })
      else patch(slice => ({ ...slice, types: [...slice.types, { ...data, id: crypto.randomUUID(), version: 1 }] }))
      success(remote ? "تم حفظ النوع في قاعدة التجربة." : "تم إنشاء النوع داخل المعاينة المؤقتة.")
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function saveItem(draft: CatalogDraft, password: string, existing?: CatalogItem) {
    if (busy || !loaded) return
    setBusy(true); setNotice(null)
    try {
      const type = loaded.types.find(entry => entry.id === draft.type_id); if (!type) throw new Error("اختر نوعاً صالحاً.")
      const issue = validateDraft(draft, type); if (issue) throw new Error(issue)
      if (remote) await mutateIdentity("catalog/" + kind + "/items" + (existing ? "/" + existing.id : ""), existing ? "PATCH" : "POST", { ...draft, ...(existing ? { revision: existing.revision } : {}), ...confirm(password) })
      else {
        if (preview.items.some(row => row.code.toUpperCase() === draft.code.toUpperCase() && row.id !== existing?.id)) throw new Error("الرمز مستخدم مسبقاً.")
        const item: CatalogItem = { ...draft, code: draft.code.toUpperCase(), id: existing?.id ?? crypto.randomUUID(), revision: (existing?.revision ?? 0) + 1, currency_code: existing?.currency_code ?? loaded.currency, published_at: draft.status === "published" ? new Date().toISOString() : null, published_by: null, media_count: existing?.media_count ?? 0 }
        patch(slice => ({ ...slice, items: [item, ...slice.items.filter(row => row.id !== item.id)] }))
      }
      success(remote ? "تم حفظ السجل في قاعدة التجربة." : "تم حفظ السجل داخل المعاينة المؤقتة.")
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function uploadMedia(itemId: string, files: File[], password: string) {
    if (busy || !requirePassword(password)) return
    setBusy(true); setNotice(null)
    try {
      let next = currentMedia(itemId)
      if (next.length + files.length > MEDIA_PER_ITEM) throw new Error("الحد الأقصى " + MEDIA_PER_ITEM + " وسائط لكل سجل.")
      for (const file of files) {
        const mediaKind = mediaKindFor(file.type)
        if (!mediaKind) throw new Error("نوع الملف غير مدعوم: " + file.name)
        if (file.size > mediaLimits[mediaKind].megabytes * 1024 * 1024) throw new Error("حجم " + file.name + " يتجاوز " + mediaLimits[mediaKind].megabytes + " م.ب.")
        if (remote) {
          const form = new FormData()
          form.set("media_kind", mediaKind)
          form.set("file", file)
          if (requiresPassword) form.set("current_password", password)
          const { data } = await uploadIdentity<CatalogMedia>("catalog/" + kind + "/items/" + itemId + "/media", form)
          if (!data || typeof data.id !== "string" || typeof data.url !== "string") throw new IdentityError(502)
          next = [...next, data]
        } else {
          next = [...next, { id: crypto.randomUUID(), item_id: itemId, media_kind: mediaKind, source: "upload", url: URL.createObjectURL(file), mime_type: file.type, size_bytes: file.size, title: null, title_en: null, sort_order: next.length + 1 }]
        }
        commitMedia(itemId, next)
      }
      setNotice({ tone: "success", message: remote ? "تم رفع الوسائط وحفظها." : "أضيفت الوسائط إلى المعاينة المؤقتة." })
      update()
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function linkMedia(itemId: string, url: string, mediaKind: MediaKind, title: string, password: string) {
    if (busy || !requirePassword(password)) return
    setBusy(true); setNotice(null)
    try {
      if (!validExternalUrl(url)) throw new Error("أدخل رابطاً خارجياً صحيحاً يبدأ بـ https:// دون اسم مستخدم أو كلمة مرور.")
      const next = currentMedia(itemId)
      if (next.length >= MEDIA_PER_ITEM) throw new Error("الحد الأقصى " + MEDIA_PER_ITEM + " وسائط لكل سجل.")
      let added: CatalogMedia
      if (remote) {
        const { data } = await mutateIdentity<CatalogMedia>("catalog/" + kind + "/items/" + itemId + "/media/links", "POST", { media_kind: mediaKind, url, title: title || null, ...confirm(password) })
        if (!data || typeof data.id !== "string" || typeof data.url !== "string") throw new IdentityError(502)
        added = data
      } else {
        added = { id: crypto.randomUUID(), item_id: itemId, media_kind: mediaKind, source: "external", url, mime_type: null, size_bytes: null, title: title || null, title_en: null, sort_order: next.length + 1 }
      }
      commitMedia(itemId, [...next, added])
      setMediaReset(value => value + 1)
      setNotice({ tone: "success", message: remote ? "تم حفظ الرابط الخارجي." : "أضيف الرابط إلى المعاينة المؤقتة." })
      update()
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function moveMedia(itemId: string, index: number, direction: -1 | 1, password: string) {
    if (busy || !requirePassword(password)) return
    const list = currentMedia(itemId)
    const target = index + direction
    if (target < 0 || target >= list.length) return
    setBusy(true); setNotice(null)
    try {
      const moved = list[index], displaced = list[target]
      const next = list.map(entry => entry.id === moved.id ? { ...moved, sort_order: displaced.sort_order } : entry.id === displaced.id ? { ...displaced, sort_order: moved.sort_order } : entry)
      if (remote) {
        for (const entry of [moved, displaced]) await mutateIdentity("catalog/" + kind + "/items/" + itemId + "/media/" + entry.id, "PATCH", { title: entry.title, title_en: entry.title_en, sort_order: entry.id === moved.id ? displaced.sort_order : moved.sort_order, ...confirm(password) })
      }
      commitMedia(itemId, next)
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function removeMedia(itemId: string, entry: CatalogMedia, password: string) {
    if (busy || !requirePassword(password)) return
    setBusy(true); setNotice(null)
    try {
      if (remote) await deleteIdentity("catalog/" + kind + "/items/" + itemId + "/media/" + entry.id, requiresPassword ? { current_password: password } : undefined)
      else if (entry.source === "upload") URL.revokeObjectURL(entry.url)
      commitMedia(itemId, currentMedia(itemId).filter(item => item.id !== entry.id))
      setNotice({ tone: "success", message: remote ? "تم حذف الوسيط." : "حُذف الوسيط من المعاينة المؤقتة." })
      update()
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  function filter(next: CatalogFilters) { setFilters(next); setPage(1); close() }
  function start() { open(loaded?.types.length ? { kind: "item" } : { kind: "type" }) }

  const actions: EditorActions = { close, saveType, saveItem, upload: uploadMedia, link: linkMedia, move: moveMedia, remove: removeMedia, reloadMedia: () => setMediaReload(value => value + 1) }
  const hasFilters = Boolean(filters.q || filters.status)
  const publishedHere = loaded?.items.filter(item => item.status === "published").length ?? 0
  const editorItem = editor && "item" in editor ? editor.item : undefined
  const editorTitle = editor?.kind === "type" ? "تعريف نوع جديد" : editor?.kind === "details" ? "تفاصيل السجل" : editorItem ? "تعديل السجل" : "إضافة سجل"
  const editorForm = editor?.kind === "type" ? "catalog-type-form" : "catalog-item-form"

  return (
    <>
      {remote
        ? <PanelNote tone="info">بيانات قاعدة التجربة المعزولة. الحالة «منشور» تسجل اعتماد النشر، ويظهر السجل للزوار عند إطلاق الموقع العام.</PanelNote>
        : (
          <PanelNote
            tone="gold"
            title="معاينة تفاعلية مؤقتة"
            action={previewIsEmpty()
              ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
              : <PanelButton size="sm" variant="ghost" onClick={clearPreview}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
          >
            أنشئ أنواعاً وسجلات وجرّب النماذج والوسائط. تبقى البيانات داخل هذا التبويب فقط، ولا تُرسل إلى الخادم، وتزول عند إعادة تحميل الصفحة.
          </PanelNote>
        )}
      <div className="rp-minis">
        <div className="rp-card rp-mini"><span><Package size={20} /></span><div><small>السجلات المطابقة</small><strong className="rp-num">{loaded?.total ?? "—"}</strong></div></div>
        <div className="rp-card rp-mini"><span><Layers size={20} /></span><div><small>الأنواع المعرّفة</small><strong className="rp-num">{loaded?.types.length ?? "—"}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-success-soft)", "--rp-mini-ink": "var(--rp-success)" } as CSSProperties}><span><CheckCircle2 size={20} /></span><div><small>{remote ? "منشور في الصفحة" : "منشور"}</small><strong className="rp-num">{loaded ? publishedHere : "—"}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-info-soft)", "--rp-mini-ink": "var(--rp-info)" } as CSSProperties}><span><Coins size={20} /></span><div><small>عملة السجلات الجديدة</small><strong>{loaded?.currency ?? "—"}</strong></div></div>
      </div>
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head">
          <div><h2>{"كتالوج " + kindLabels[kind]}</h2><p>إدارة السجلات والأنواع والخصائص والتسعير والوسائط والنشر.</p></div>
          {canEdit && loaded && (
            <div className="rp-page-actions">
              <PanelButton variant="ghost" disabled={busy} onClick={() => open({ kind: "type" })}><SlidersHorizontal size={16} />نوع جديد</PanelButton>
              <PanelButton disabled={busy} onClick={start}><Plus size={16} />إضافة سجل</PanelButton>
            </div>
          )}
        </div>
        <form className="rp-toolbar" onSubmit={event => { event.preventDefault(); filter({ ...filters, q: search }) }}>
          <label className="rp-search">
            <Search size={17} aria-hidden="true" />
            <input value={search} maxLength={100} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الرمز أو التصنيف" aria-label="البحث في السجلات" />
          </label>
          <select className="rp-select" aria-label="تصفية بالحالة" value={filters.status} disabled={busy} onChange={event => filter({ ...filters, status: event.target.value as CatalogFilters["status"] })}>
            <option value="">كل الحالات</option>
            {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select className="rp-select" aria-label="الترتيب" value={filters.sort} disabled={busy} onChange={event => filter({ ...filters, sort: event.target.value as CatalogFilters["sort"] })}>
            <option value="newest">الأحدث</option>
            <option value="name">الاسم</option>
            <option value="code">الرمز</option>
          </select>
          <div className="rp-seg" role="group" aria-label="طريقة العرض">
            <button type="button" aria-pressed={view === "table"} onClick={() => setViewChoice("table")}><List size={16} />جدول</button>
            <button type="button" aria-pressed={view === "cards"} onClick={() => setViewChoice("cards")}><LayoutGrid size={16} />بطاقات</button>
          </div>
          <PanelButton type="submit" variant="ghost" disabled={busy}><Search size={16} />بحث</PanelButton>
          {hasFilters && <PanelButton variant="ghost" disabled={busy} onClick={() => { setSearch(""); filter(defaultFilters) }}>مسح</PanelButton>}
          {remote && <PanelButton variant="ghost" icon disabled={busy} aria-label="تحديث القائمة" onClick={() => { close(); update() }}><RefreshCw size={16} /></PanelButton>}
        </form>
        {error
          ? <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={update}>إعادة المحاولة</PanelButton>}>{error}</PanelNote>
          : !loaded
            ? <p role="status" className="rp-muted">جاري تحميل الكتالوج…</p>
            : loaded.items.length === 0
              ? (
                <PanelEmpty
                  icon={<Package size={30} />}
                  title={hasFilters ? "لا توجد سجلات مطابقة" : "لا توجد سجلات بعد"}
                  description={hasFilters ? "جرّب تعديل عبارة البحث أو إزالة تصفية الحالة." : "ابدأ بتعريف نوع وخصائصه، ثم أضف أول سجل."}
                  action={hasFilters
                    ? <PanelButton variant="ghost" onClick={() => { setSearch(""); filter(defaultFilters) }}>مسح التصفية</PanelButton>
                    : canEdit ? <PanelButton onClick={start} disabled={busy}><Plus size={16} />البدء</PanelButton> : undefined}
                />
              )
              : view === "table"
                ? (
                  <div className="rp-table-wrap">
                    <table className="rp-table">
                      <caption className="rp-sr">{kindLabels[kind]}</caption>
                      <thead><tr><th>الاسم والرمز</th><th>النوع</th><th>التصنيف</th><th>السعر</th><th>الوسائط</th><th>الحالة</th><th><span className="rp-sr">الإجراءات</span></th></tr></thead>
                      <tbody>
                        {loaded.items.map(item => {
                          const cover = coverOf(item)
                          return (
                            <tr key={item.id}>
                              <td>
                                <div className="rp-cell-main">
                                  <span className="rp-thumb">
                                    {cover
                                      // eslint-disable-next-line @next/next/no-img-element
                                      ? <img src={cover} alt="" loading="lazy" />
                                      : <Package size={20} aria-hidden="true" />}
                                  </span>
                                  <div><strong>{item.name}</strong><small>{item.code}</small></div>
                                </div>
                              </td>
                              <td>{loaded.types.find(type => type.id === item.type_id)?.name ?? "—"}</td>
                              <td>{item.category ?? "—"}</td>
                              <td><Price item={item} /></td>
                              <td className="rp-num">{mediaCount(item)}</td>
                              <td><PanelBadge tone={statusTone(item.status)}>{statusLabels[item.status]}</PanelBadge></td>
                              <td>
                                <div className="rp-row-actions">
                                  <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => open({ kind: "details", item })}>عرض</PanelButton>
                                  {canEdit && <PanelButton size="sm" variant="soft" disabled={busy} onClick={() => open({ kind: "item", item })}>تعديل</PanelButton>}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )
                : (
                  <div className="rp-grid">
                    {loaded.items.map(item => {
                      const cover = coverOf(item)
                      const count = mediaCount(item)
                      return (
                        <article key={item.id} className="rp-card rp-record">
                          <div className="rp-record-cover">
                            {cover
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={cover} alt="" loading="lazy" />
                              : <Package size={34} aria-hidden="true" />}
                            <PanelBadge tone={statusTone(item.status)}>{statusLabels[item.status]}</PanelBadge>
                            {count > 0 && <span className="rp-media-count rp-num"><ImageIcon size={13} aria-hidden="true" />{count}</span>}
                          </div>
                          <div className="rp-record-body">
                            <h3>{item.name}</h3>
                            <p>{item.description ?? item.category ?? "بدون وصف"}</p>
                            <div className="rp-record-foot">
                              <Price item={item} />
                              <div className="rp-row-actions">
                                <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => open({ kind: "details", item })}>التفاصيل</PanelButton>
                                {canEdit && <PanelButton size="sm" variant="soft" disabled={busy} onClick={() => open({ kind: "item", item })}>تعديل</PanelButton>}
                              </div>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
        {loaded && (
          <div className="rp-pager">
            <span>الصفحة {loaded.page} من {loaded.lastPage} · {loaded.total} سجل</span>
            <div className="rp-pager-buttons">
              <PanelButton size="sm" variant="ghost" disabled={page <= 1 || busy} onClick={() => { close(); setPage(value => value - 1) }}>السابق</PanelButton>
              <PanelButton size="sm" variant="ghost" disabled={page >= loaded.lastPage || page >= 10000 || busy} onClick={() => { close(); setPage(value => value + 1) }}>التالي</PanelButton>
            </div>
          </div>
        )}
      </section>
      {loaded && (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>أنواع السجلات</h2><p>كل سجل مرتبط بتعريف ثابت الإصدار، ولا تتغير خصائصه بصمت.</p></div></div>
          {loaded.types.length === 0
            ? <p className="rp-muted">لم يتم إنشاء أي نوع.</p>
            : (
              <div className="rp-types">
                {loaded.types.map(type => (
                  <div key={type.id} className="rp-type">
                    <strong>{type.name}</strong>
                    <small>{type.key} · v{type.version}</small>
                    <div className="rp-tags">
                      {type.fields.length === 0 ? <span className="rp-tag">بدون حقول مخصصة</span> : type.fields.map(field => <span key={field.key} className="rp-tag">{field.label} · {fieldKinds[field.kind]}{field.required ? " · مطلوب" : ""}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </section>
      )}
      <PanelDrawer
        open={!!editor && !!loaded}
        title={editorTitle}
        subtitle={"كتالوج " + kindLabels[kind]}
        onClose={close}
        footer={editor && (
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" disabled={busy} onClick={close}>{editor.kind === "details" ? "إغلاق" : "إلغاء"}</PanelButton>
            {editor.kind !== "details" && <PanelButton type="submit" form={editorForm} disabled={busy}>{busy ? "جاري الحفظ…" : editor.kind === "type" ? "حفظ النوع" : "حفظ السجل"}</PanelButton>}
          </>
        )}
      >
        {editor && loaded && (
          <CatalogEditor
            key={editor.kind + (editorItem?.id ?? "new") + ":" + editorSession}
            editor={editor}
            types={loaded.types}
            currency={loaded.currency}
            busy={busy}
            remote={remote}
            canEdit={canEdit}
            requiresPassword={requiresPassword}
            media={media}
            mediaLoading={mediaLoading}
            mediaError={mediaError}
            mediaReset={mediaReset}
            notice={notice}
            onDismiss={() => setNotice(null)}
            actions={actions}
          />
        )}
      </PanelDrawer>
    </>
  )
}

function CatalogEditor({ editor, types, currency, busy, remote, canEdit, requiresPassword, media, mediaLoading, mediaError, mediaReset, notice, onDismiss, actions }: {
  editor: Editor; types: CatalogType[]; currency: string; busy: boolean; remote: boolean; canEdit: boolean; requiresPassword: boolean
  media: CatalogMedia[]; mediaLoading: boolean; mediaError?: string; mediaReset: number; notice: Notice | null; onDismiss: () => void; actions: EditorActions
}) {
  // One owner confirmation per open editor; it is discarded when the editor closes.
  const [password, setPassword] = useState("")
  const item = editor.kind === "type" ? undefined : editor.item
  const manager = (
    <MediaManager
      media={media}
      loading={mediaLoading}
      error={mediaError}
      canEdit={canEdit && editor.kind === "item"}
      busy={busy}
      resetToken={mediaReset}
      onUpload={files => { if (item) actions.upload(item.id, files, password) }}
      onLink={(url, mediaKind, title) => { if (item) actions.link(item.id, url, mediaKind, title, password) }}
      onMove={(index, direction) => { if (item) actions.move(item.id, index, direction, password) }}
      onRemove={entry => { if (item) actions.remove(item.id, entry, password) }}
      onReload={actions.reloadMedia}
    />
  )
  return (
    <>
      {remote && requiresPassword && <PanelField label="كلمة مرور المالك الحالية" hint="تؤكد بها كل حفظ أو تعديل وسائط في هذا النموذج." type="password" value={password} maxLength={72} autoComplete="current-password" onChange={event => setPassword(event.target.value)} />}
      {remote && !requiresPassword && canEdit && <PanelNote tone="info">تدير الكتالوج بصلاحية مفوضة؛ لا يلزم تأكيد كلمة المرور.</PanelNote>}
      {notice && <PanelNote tone={notice.tone === "error" ? "danger" : notice.tone === "success" ? "success" : "info"} action={<PanelButton size="sm" variant="ghost" onClick={onDismiss}>إخفاء</PanelButton>}>{notice.message}</PanelNote>}
      {editor.kind === "type"
        ? <TypeEditor formId="catalog-type-form" busy={busy} onSave={data => actions.saveType(data, password)} />
        : editor.kind === "details"
          ? <><ItemDetails item={editor.item} type={types.find(type => type.id === editor.item.type_id)} />{manager}</>
          : <><ItemEditor formId="catalog-item-form" item={editor.item} types={types} busy={busy} currency={currency} onSave={draft => actions.saveItem(draft, password, editor.item)} />{editor.item ? manager : <PanelNote tone="info">احفظ السجل أولاً، ثم أضف الصور والفيديو والملفات.</PanelNote>}</>}
    </>
  )
}

function TypeEditor({ formId, busy, onSave }: { formId: string; busy: boolean; onSave: (data: TypeDraft) => Promise<void> }) {
  const [fields, setFields] = useState<(CatalogField & { rowId: string; optionText: string })[]>([])
  function edit(id: string, patch: Partial<CatalogField & { optionText: string }>) { setFields(old => old.map(field => field.rowId === id ? { ...field, ...patch } : field)) }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget, data = new FormData(form)
    await onSave({
      name: String(data.get("name") ?? ""),
      key: String(data.get("key") ?? ""),
      fields: fields.map(field => ({ key: field.key, label: field.label, kind: field.kind, required: field.required, ...(field.kind === "select" ? { options: field.optionText.split("\n").map(option => option.trim()).filter(Boolean).map((label, index) => ({ value: "option_" + (index + 1), label })) } : {}) })),
    })
  }
  return (
    <form id={formId} className="rp-form-stack" onSubmit={submit} noValidate>
      <fieldset disabled={busy} className="rp-fieldset">
        <div className="rp-form-grid">
          <PanelField name="name" label="اسم النوع" required maxLength={160} />
          <PanelField name="key" label="المفتاح الثابت" required pattern="[a-z][a-z0-9_]{0,63}" maxLength={64} dir="ltr" />
        </div>
        <section className="rp-section">
          <h3>الخصائص المخصصة</h3>
          {fields.map((field, index) => (
            <div key={field.rowId} className="rp-type">
              <div className="rp-card-head">
                <strong>الحقل {index + 1}</strong>
                <PanelButton size="sm" variant="danger" onClick={() => setFields(old => old.filter(entry => entry.rowId !== field.rowId))}><Trash2 size={15} />إزالة</PanelButton>
              </div>
              <div className="rp-form-grid">
                <PanelField label="الاسم" value={field.label} required maxLength={160} onChange={event => edit(field.rowId, { label: event.target.value })} />
                <PanelField label="المفتاح" value={field.key} required pattern="[a-z][a-z0-9_]{0,63}" maxLength={64} dir="ltr" onChange={event => edit(field.rowId, { key: event.target.value })} />
                <PanelSelect label="نوع القيمة" value={field.kind} onChange={event => edit(field.rowId, { kind: event.target.value as CatalogField["kind"] })}>
                  <option value="text">نص</option>
                  <option value="integer">عدد صحيح</option>
                  <option value="boolean">نعم / لا</option>
                  <option value="select">اختيار</option>
                </PanelSelect>
                <label className="rp-check"><input type="checkbox" checked={field.required} onChange={event => edit(field.rowId, { required: event.target.checked })} />حقل مطلوب</label>
              </div>
              {field.kind === "select" && <PanelTextarea label="الخيارات (خيار في كل سطر)" value={field.optionText} required maxLength={4800} onChange={event => edit(field.rowId, { optionText: event.target.value })} />}
            </div>
          ))}
          <div>
            <PanelButton variant="ghost" size="sm" disabled={fields.length >= 20} onClick={() => setFields(old => [...old, { rowId: crypto.randomUUID(), key: "", label: "", kind: "text", required: false, optionText: "" }])}><Plus size={16} />إضافة حقل</PanelButton>
          </div>
        </section>
        <PanelNote tone="info">التعريف يصبح ثابتاً بعد الحفظ. لا يوجد تعديل أو حذف للنوع في هذه الشريحة؛ التغيير المستقبلي يحتاج إصداراً جديداً.</PanelNote>
      </fieldset>
    </form>
  )
}

function ItemEditor({ formId, item, types, busy, currency, onSave }: { formId: string; item?: CatalogItem; types: CatalogType[]; busy: boolean; currency: string; onSave: (draft: CatalogDraft) => Promise<void> }) {
  const [typeId, setTypeId] = useState(item?.type_id ?? types[0]?.id ?? "")
  const [mode, setMode] = useState<"fixed" | "quote">(item?.price_mode ?? "quote")
  const [status, setStatus] = useState<CatalogStatus>(item?.status ?? "draft")
  const [attrs, setAttrs] = useState<Record<string, AttributeValue>>(item?.attributes ?? {})
  const type = types.find(entry => entry.id === typeId)
  function change(key: string, value: AttributeValue) { setAttrs(current => ({ ...current, [key]: value })) }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget, data = new FormData(form), text = (key: string) => String(data.get(key) ?? "").trim()
    await onSave({ type_id: typeId, code: text("code"), name: text("name"), name_en: text("name_en") || null, category: text("category") || null, description: text("description") || null, description_en: text("description_en") || null, price_mode: mode, amount: mode === "fixed" ? text("amount") : null, status, attributes: attrs })
  }
  return (
    <form id={formId} className="rp-form-stack" onSubmit={submit} noValidate>
      <fieldset disabled={busy} className="rp-fieldset">
        <section className="rp-section">
          <h3>البيانات الأساسية</h3>
          <div className="rp-form-grid">
            <PanelSelect label="النوع" value={typeId} disabled={!!item} required onChange={event => { setTypeId(event.target.value); setAttrs({}) }}>
              {types.map(entry => <option key={entry.id} value={entry.id}>{entry.name} · v{entry.version}</option>)}
            </PanelSelect>
            <PanelField label="الرمز" name="code" defaultValue={item?.code ?? ""} required maxLength={64} pattern="[a-zA-Z0-9][a-zA-Z0-9_\-]{0,63}" dir="ltr" />
            <PanelField label="الاسم العربي" name="name" defaultValue={item?.name ?? ""} required maxLength={160} />
            <PanelField label="الاسم الإنجليزي" name="name_en" defaultValue={item?.name_en ?? ""} maxLength={160} dir="ltr" />
            <PanelField label="التصنيف (نصي حالياً)" name="category" defaultValue={item?.category ?? ""} maxLength={120} />
            <PanelSelect label="الحالة" name="status" value={status} onChange={event => setStatus(event.target.value as CatalogStatus)}>
              <option value="draft">مسودة</option>
              <option value="ready">جاهز للمراجعة</option>
              <option value="published">منشور</option>
              {item && <option value="archived">مؤرشف</option>}
            </PanelSelect>
          </div>
          <PanelTextarea label="الوصف" name="description" defaultValue={item?.description ?? ""} maxLength={5000} />
          <PanelTextarea label="الوصف الإنجليزي" name="description_en" dir="ltr" defaultValue={item?.description_en ?? ""} maxLength={5000} />
        </section>
        <section className="rp-section">
          <h3>التسعير</h3>
          <div className="rp-form-grid">
            <PanelSelect label="طريقة التسعير" value={mode} onChange={event => setMode(event.target.value as "fixed" | "quote")}>
              <option value="quote">طلب عرض سعر</option>
              <option value="fixed">سعر ثابت</option>
            </PanelSelect>
            {mode === "fixed" && <PanelField label={"المبلغ (" + (item?.currency_code ?? currency) + ")"} name="amount" defaultValue={item?.amount ?? ""} required inputMode="decimal" pattern="(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?" dir="ltr" />}
          </div>
          {status === "published" && <PanelNote tone="gold">النشر يسجل السجل كمنشور باسمك وتاريخه، ويظهر للزوار عند إطلاق الموقع العام. لتعديله لاحقاً أعده إلى مسودة أو جاهز للمراجعة.</PanelNote>}
        </section>
        <section className="rp-section">
          <h3>خصائص النوع</h3>
          <div className="rp-form-grid">
            {type?.fields.map(field => {
              const value = attrs[field.key]
              if (field.kind === "boolean") {
                return (
                  <PanelSelect key={field.key} label={field.label + (field.required ? " *" : "")} required={field.required} value={value == null ? "" : String(value)} onChange={event => change(field.key, event.target.value === "" ? null : event.target.value === "true")}>
                    <option value="">غير محدد</option>
                    <option value="true">نعم</option>
                    <option value="false">لا</option>
                  </PanelSelect>
                )
              }
              if (field.kind === "select") {
                return (
                  <PanelSelect key={field.key} label={field.label + (field.required ? " *" : "")} required={field.required} value={typeof value === "string" ? value : ""} onChange={event => change(field.key, event.target.value || null)}>
                    <option value="">اختر</option>
                    {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </PanelSelect>
                )
              }
              return (
                <PanelField
                  key={field.key}
                  label={field.label + (field.required ? " *" : "")}
                  required={field.required}
                  type={field.kind === "integer" ? "number" : "text"}
                  min={field.kind === "integer" ? -2147483648 : undefined}
                  max={field.kind === "integer" ? 2147483647 : undefined}
                  step={field.kind === "integer" ? 1 : undefined}
                  maxLength={field.kind === "text" ? 1000 : undefined}
                  value={value == null ? "" : String(value)}
                  onChange={event => change(field.key, field.kind === "integer" ? (event.target.value === "" ? null : event.target.valueAsNumber) : event.target.value)}
                />
              )
            })}
            {type && type.fields.length === 0 && <p className="rp-muted">لا يحتوي هذا النوع على حقول مخصصة.</p>}
          </div>
        </section>
      </fieldset>
    </form>
  )
}

function ItemDetails({ item, type }: { item: CatalogItem; type?: CatalogType }) {
  const rows: [string, string][] = [
    ["الرمز", item.code],
    ["الاسم الإنجليزي", item.name_en ?? "—"],
    ["التصنيف", item.category ?? "—"],
    ["السعر", item.price_mode === "quote" ? "طلب عرض سعر" : (item.amount ?? "—") + " " + item.currency_code],
    ["النوع", type?.name ?? "—"],
    ["النشر", publishedLabel(item)],
    ["مراجعة السجل", String(item.revision)],
    ...(type?.fields.map(field => [field.label, valueLabel(item.attributes[field.key], field)] as [string, string]) ?? []),
  ]
  return (
    <section className="rp-section">
      <div className="rp-card-head">
        <div><h3>{item.name}</h3><p>{item.description ?? "لا يوجد وصف"}</p></div>
        <PanelBadge tone={statusTone(item.status)}>{statusLabels[item.status]}</PanelBadge>
      </div>
      {item.description_en && <p className="rp-muted rp-en"><span>الوصف الإنجليزي</span><span dir="ltr" lang="en">{item.description_en}</span></p>}
      <dl className="rp-dl">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  )
}
