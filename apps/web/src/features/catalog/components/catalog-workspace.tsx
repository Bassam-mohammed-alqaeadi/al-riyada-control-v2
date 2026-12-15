"use client"

// Catalog workspace: products, services and bundles organised by category. The owner picks a category, fills the
// properties that category defines, then the name, price and images. References and property identifiers are generated.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react"
import Link from "next/link"
import { CheckCircle2, Download, FolderTree, Image as ImageIcon, Layers, LayoutGrid, List, Lock, Package, Plus, RefreshCw, Search, Trash2, UploadCloud } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelModal, PanelNote, PanelSelect, PanelSwitch, PanelTextarea } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { PanelColumnMenu, useColumns, type PanelColumn } from "@/features/panel/columns"
import { PanelTable } from "@/features/panel/data-table"
import { PanelPager, useTableView } from "@/features/panel/table-ui"
import { PanelSide, PanelSplit } from "@/features/panel/side"
import { PanelCount } from "@/features/panel/motion"
import { useIndicator } from "@/features/panel/use-indicator"
import { formatDate } from "@/lib/format"
import { datedName, downloadCsv } from "@/lib/download"
import { createPortal } from "react-dom"
import { getIdentity, mutateIdentity, uploadIdentity, deleteIdentity, messageFor, IdentityError } from "@/features/identity/api"
import { useIdentitySession } from "@/features/identity/use-session"
import { useSettings } from "@/features/settings/store"
import { CategoryEditorForm, CategoryManager } from "@/features/settings/components/category-editor"
import { categoryType, nextItemCode, statusSetting, type Category, type PanelSettings } from "@/features/settings/model"
import { useAccess } from "@/features/team/store"
import { recordActivity } from "@/features/activity/store"
import { MEDIA_PER_ITEM, filterItems, formatAmount, formatBytes, kindLabels, kindSingular, mediaAccept, mediaKindFor, mediaLabels, priceModeLabels, validExternalUrl, validateDraft, valueLabel, type AttributeValue, type CatalogDraft, type CatalogField, type CatalogFilters, type CatalogItem, type CatalogKind, type CatalogMedia, type CatalogStatus, type MediaKind } from "../model"
import { mediaFileIssue, mediaFromFile, prepareMediaFile } from "../media-tools"
import { clearPreviewDemo, loadPreviewDemo } from "../demo"
import { previewIsEmpty, updatePreview, type PreviewSlice } from "../preview-store"
import { usePreviewSlice, usePreviewState } from "../use-preview"
import { useCategories } from "../use-categories"
import { MediaManager } from "./media-manager"

type Notice = { tone: "success" | "error" | "info"; message: string }
type Loaded = { items: CatalogItem[]; page: number; lastPage: number; total: number; currency: string }
type Remote = { key: string; data?: Loaded; error?: string }
type Editor = { kind: "item"; item?: CatalogItem } | { kind: "details"; item: CatalogItem } | { kind: "categories" }
type MediaState = { itemId: string; token: number; list: CatalogMedia[]; error?: string }
// What the owner lets visitors see of an item's media; the pilot server keeps neither switch yet.
type ItemDisplay = { images: boolean; videos: boolean }
type EditorActions = {
  close: () => void
  saveItem: (draft: CatalogDraft, password: string, existing: CatalogItem | undefined, files: File[], display: ItemDisplay) => Promise<void>
  upload: (itemId: string, files: File[], password: string) => void
  link: (itemId: string, url: string, mediaKind: MediaKind, title: string, password: string) => void
  move: (itemId: string, index: number, direction: -1 | 1, password: string) => void
  reorder: (itemId: string, ids: string[], password: string) => void
  describe: (itemId: string, media: CatalogMedia, alt: string) => void
  remove: (itemId: string, media: CatalogMedia, password: string) => void
  reloadMedia: () => void
}
const defaultFilters: CatalogFilters = { q: "", status: "", category: "", sort: "newest" }
const NARROW_QUERY = "(max-width: 700px)"
function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const isNarrow = () => window.matchMedia(NARROW_QUERY).matches
const failure = (error: unknown) => error instanceof IdentityError ? messageFor(error) : error instanceof Error ? error.message : messageFor(error)
const byOrder = (list: CatalogMedia[]) => [...list].sort((first, second) => first.sort_order - second.sort_order)
const publishedLabel = (item: CatalogItem) => item.status !== "published" ? "غير منشور" : item.published_at && !Number.isNaN(Date.parse(item.published_at)) ? "نُشر في " + formatDate(item.published_at, { dateStyle: "medium" }) : "منشور"
const tabs = [{ id: "products", kind: "product" }, { id: "services", kind: "service" }, { id: "bundles", kind: "bundle" }] as const

function Price({ item }: { item: CatalogItem }) {
  if (item.price_mode === "quote") return <span className="rp-price rp-price-quote">{priceModeLabels.quote}</span>
  return <span className="rp-price rp-num">{formatAmount(item.amount)}<small>{item.currency_code}</small></span>
}

export function CatalogTabs({ active, pilot }: { active: "products" | "services" | "bundles"; pilot: boolean }) {
  const preview = usePreviewState()
  const marker = useIndicator<HTMLElement>('[aria-current="page"]', active)
  return (
    <nav ref={marker} className="rp-tabs" aria-label="أقسام الكتالوج">
      {tabs.map(tab => (
        <Link key={tab.id} href={"/admin/catalog?tab=" + tab.id} aria-current={active === tab.id ? "page" : undefined}>
          {kindLabels[tab.kind]}
          {!pilot && <b className="rp-num">{preview[tab.kind].items.length}</b>}
        </Link>
      ))}
    </nav>
  )
}

export function CatalogWorkspace({ kind, pilot, newItem = false, openItem }: { kind: CatalogKind; pilot: boolean; newItem?: boolean; openItem?: string }) {
  return pilot ? <PilotCatalog key={kind} kind={kind} newItem={newItem} /> : <CatalogPanel key={kind} kind={kind} newItem={newItem} openItem={openItem} remote={false} canEdit requiresPassword={false} />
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

function PilotCatalog({ kind, newItem }: { kind: CatalogKind; newItem: boolean }) {
  const session = useIdentitySession(true)
  if (session.state === "loading") return <CatalogSkeleton />
  if (session.state === "guest") {
    return <PanelEmpty icon={<Lock size={28} />} title="سجّل الدخول إلى التجربة المحلية" description="تحتاج جلسة مخوّلة بإدارة الكتالوج لعرض العناصر." action={<Link className="rp-btn rp-btn-primary" href="/identity">تسجيل الدخول</Link>} />
  }
  if (session.state === "error") {
    return <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={session.retry}>إعادة المحاولة</PanelButton>}>{session.message ?? "تعذر التحقق من الجلسة."}</PanelNote>
  }
  const profile = session.profile
  if (!profile || profile.must_change_password || !profile.permissions.includes("catalog.read")) {
    return <PanelEmpty icon={<Lock size={28} />} title="لا تملك صلاحية إدارة الكتالوج" description="يلزم حساب مخول بإدارة الكتالوج. غيّر كلمة المرور المؤقتة أولاً إن وجدت." action={<Link className="rp-btn rp-btn-ghost" href="/identity">إدارة الحساب</Link>} />
  }
  return <CatalogPanel key={profile.id + ":" + kind} kind={kind} newItem={newItem} remote canEdit={profile.permissions.includes("catalog.manage")} requiresPassword={profile.is_owner} />
}

function CatalogPanel({ kind, newItem, openItem, remote, canEdit, requiresPassword }: { kind: CatalogKind; newItem: boolean; openItem?: string; remote: boolean; canEdit: boolean; requiresPassword: boolean }) {
  const { toast } = usePanel()
  const access = useAccess("catalog")
  const settings = useSettings(remote)
  const preview = usePreviewSlice(kind)
  const [filters, setFilters] = useState<CatalogFilters>(defaultFilters)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState<Remote | null>(null)
  const [viewChoice, setViewChoice] = useState<"table" | "cards" | null>(null)
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false)
  const view = viewChoice ?? (narrow ? "cards" : "table")
  // A link from the record search names the item to open; the drawer opens as soon as the stored data holds it.
  const [editorState, setEditor] = useState<Editor | null>(() => newItem ? { kind: "item" } : null)
  const [openedId, setOpenedId] = useState<string | null>(openItem ?? null)
  const [editorSession, setEditorSession] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const [mediaState, setMediaState] = useState<MediaState | null>(null)
  const [mediaReload, setMediaReload] = useState(0)
  const [mediaReset, setMediaReset] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  // The panel beside the list can be widened to the whole width; a form always takes it.
  const [wide, setWide] = useState(false)
  // Inside the panel of the categories: which category is being edited, or "new", or none (the list).
  const [categoryEdit, setCategoryEdit] = useState<Category | "new" | null>(null)
  const viewMarker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', view)
  const source = useCategories(kind, remote, refresh)
  const categories = source.categories
  const editable = remote ? canEdit : canEdit && access === "edit"

  const requestKey = JSON.stringify([kind, page, filters, refresh])
  useEffect(() => {
    if (!remote) return
    const controller = new AbortController()
    getIdentity<CatalogItem[]>("catalog/" + kind + "/items", page, controller.signal, filters).then(items => {
      if (controller.signal.aborted) return
      if (!Array.isArray(items.data) || !items.meta || typeof items.meta.currency_code !== "string" || !/^[A-Z]{3}$/.test(items.meta.currency_code)) throw new IdentityError(502)
      setResult({ key: requestKey, data: { items: items.data, page: items.meta.page, lastPage: items.meta.last_page, total: items.meta.total, currency: items.meta.currency_code } })
    }).catch(error => { if (!controller.signal.aborted) setResult({ key: requestKey, error: messageFor(error) }) })
    return () => controller.abort()
  }, [remote, kind, page, filters, requestKey])

  const pendingItem = openedId && !editorState && !remote ? preview.items.find(item => item.id === openedId) : undefined
  const editor: Editor | null = editorState ?? (pendingItem ? { kind: "details", item: pendingItem } : null)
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

  const categoryNames = useMemo(() => Object.fromEntries(categories.map(category => [category.id, category.name])), [categories])
  const matched = remote ? [] : filterItems(preview.items, filters, categoryNames)
  // What each sortable column compares: the name as text, a fixed price as a number (an item «حسب الطلب» has no
  // price, so it stays at the bottom), and the status by its place in the owner's status list. The stored order is
  // the newest first, so clearing the sort returns to it; items carry no creation date to sort by.
  const catalogValue = useCallback((item: CatalogItem, key: string) => key === "item" ? item.name : key === "price" ? (item.price_mode === "fixed" && item.amount ? Number(item.amount) : null) : key === "status" ? settings.statuses.findIndex(status => status.key === item.status) : "", [settings.statuses])
  const catalogView = useTableView(matched, catalogValue, kind + ":" + JSON.stringify(filters))
  const loaded: Loaded | undefined = remote
    ? (result?.key === requestKey ? result.data : undefined)
    : { items: catalogView.rows, page: catalogView.page, lastPage: catalogView.lastPage, total: catalogView.total, currency: settings.company.currency }
  const error = remote && result?.key === requestKey ? result.error : undefined
  // Loading is derived from the last resolved response, so no state is set synchronously inside the effect.
  const loadedMedia = mediaState && mediaState.itemId === editingItemId && mediaState.token === mediaReload ? mediaState : null
  // The list is always shown in the owner's order, so a swap of two positions shows at once in the panel too.
  const media: CatalogMedia[] = !editingItemId ? [] : byOrder(remote ? (loadedMedia ? loadedMedia.list : []) : (preview.media[editingItemId] ?? []))
  const mediaLoading = remote && !!editingItemId && !loadedMedia
  const mediaError = loadedMedia?.error
  const mediaCount = (item: CatalogItem) => remote ? item.media_count : (preview.media[item.id]?.length ?? 0)
  const coverOf = (item: CatalogItem) => remote ? undefined : preview.media[item.id]?.find(entry => entry.media_kind === "image")?.url
  const confirm = (password: string) => requiresPassword ? { current_password: password } : {}
  const patch = (update: (slice: PreviewSlice) => PreviewSlice) => { if (!remote) updatePreview(kind, update) }

  function close() { setEditor(null); setOpenedId(null); setCategoryEdit(null) }
  function update() { setRefresh(value => value + 1) }
  function open(next: Editor) { setNotice(null); setEditor(next); setEditorSession(value => value + 1) }
  function success(message: string) { setEditor(null); setNotice(null); update(); toast("success", message) }
  function currentMedia(itemId: string) { return byOrder(remote ? (mediaState && mediaState.itemId === itemId ? mediaState.list : []) : (preview.media[itemId] ?? [])) }
  function commitMedia(itemId: string, next: CatalogMedia[]) {
    if (remote) setMediaState(old => old && old.itemId === itemId ? { ...old, list: next, error: undefined } : old)
    else patch(slice => ({ ...slice, media: { ...slice.media, [itemId]: next } }))
  }
  function requirePassword(password: string) {
    if (requiresPassword && !password) { setNotice({ tone: "error", message: "أدخل كلمة مرور المالك لتأكيد العملية." }); return false }
    return true
  }
  async function performUpload(itemId: string, files: File[], password: string) {
    let next = currentMedia(itemId)
    if (next.length + files.length > MEDIA_PER_ITEM) throw new Error("الحد الأقصى " + MEDIA_PER_ITEM + " وسائط لكل عنصر.")
    for (const file of files) {
      const issue = mediaFileIssue(file)
      if (issue) throw new Error(issue)
      // A large photo is made smaller first, so the size limit is checked on the file that is really stored.
      const prepared = await prepareMediaFile(file)
      const sized = mediaFileIssue(prepared.file)
      if (sized) throw new Error(sized)
      if (remote) {
        const form = new FormData()
        form.set("media_kind", mediaKindFor(prepared.file.type) ?? "")
        form.set("file", prepared.file)
        if (requiresPassword) form.set("current_password", password)
        const { data } = await uploadIdentity<CatalogMedia>("catalog/" + kind + "/items/" + itemId + "/media", form)
        if (!data || typeof data.id !== "string" || typeof data.url !== "string") throw new IdentityError(502)
        next = [...next, data]
      } else {
        next = [...next, await mediaFromFile(prepared, itemId, next.length + 1)]
      }
      commitMedia(itemId, next)
    }
  }
  async function saveItem(draft: CatalogDraft, password: string, existing: CatalogItem | undefined, files: File[], display: ItemDisplay) {
    if (busy || !loaded) return
    setBusy(true); setNotice(null)
    try {
      const category = categories.find(entry => entry.id === draft.type_id)
      if (!category) throw new Error("اختر تصنيفاً لهذا العنصر.")
      const issue = validateDraft(draft, categoryType(category))
      if (issue) throw new Error(issue)
      let itemId = existing?.id
      if (remote) {
        const { data } = await mutateIdentity<CatalogItem>("catalog/" + kind + "/items" + (existing ? "/" + existing.id : ""), existing ? "PATCH" : "POST", { ...draft, ...(existing ? { revision: existing.revision } : {}), ...confirm(password) })
        if (!existing) {
          if (!data || typeof data.id !== "string") throw new IdentityError(502)
          itemId = data.id
        }
      } else {
        if (preview.items.some(row => row.code.toUpperCase() === draft.code.toUpperCase() && row.id !== existing?.id)) throw new Error("تعذر توليد مرجع فريد. أعد فتح النموذج وحاول مرة أخرى.")
        const item: CatalogItem = { ...draft, id: existing?.id ?? crypto.randomUUID(), revision: (existing?.revision ?? 0) + 1, currency_code: existing?.currency_code ?? loaded.currency, published_at: draft.status === "published" ? (existing?.published_at ?? new Date().toISOString()) : null, published_by: null, media_count: existing?.media_count ?? 0, show_images: display.images, show_videos: display.videos }
        itemId = item.id
        patch(slice => ({ ...slice, items: [item, ...slice.items.filter(row => row.id !== item.id)] }))
      }
      if (files.length && itemId) await performUpload(itemId, files, password)
      if (!remote) recordActivity("catalog", (existing ? "تعديل " : "إضافة ") + kindSingular[kind], draft.name + " — " + statusSetting(settings, draft.status).label)
      success(remote ? "تم حفظ ال" + kindSingular[kind] + " في قاعدة التجربة." : "تم حفظ ال" + kindSingular[kind] + " في المعاينة (هذا المتصفح).")
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  async function uploadMedia(itemId: string, files: File[], password: string) {
    if (busy || !requirePassword(password)) return
    setBusy(true); setNotice(null)
    try {
      await performUpload(itemId, files, password)
      if (!remote) recordActivity("catalog", "رفع وسائط", (preview.items.find(row => row.id === itemId)?.name ?? "") + " — " + files.length + " ملف")
      setNotice({ tone: "success", message: remote ? "تم رفع الوسائط وحفظها." : "أضيفت الوسائط إلى المعاينة (هذا المتصفح)." })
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
      if (next.length >= MEDIA_PER_ITEM) throw new Error("الحد الأقصى " + MEDIA_PER_ITEM + " وسائط لكل عنصر.")
      let added: CatalogMedia
      if (remote) {
        const { data } = await mutateIdentity<CatalogMedia>("catalog/" + kind + "/items/" + itemId + "/media/links", "POST", { media_kind: mediaKind, url, title: title || null, ...confirm(password) })
        if (!data || typeof data.id !== "string" || typeof data.url !== "string") throw new IdentityError(502)
        added = data
      } else {
        added = { id: crypto.randomUUID(), item_id: itemId, media_kind: mediaKind, source: "external", url, mime_type: null, size_bytes: null, title: title || null, title_en: null, sort_order: next.length + 1 }
      }
      commitMedia(itemId, [...next, added])
      if (!remote) recordActivity("catalog", "إضافة رابط وسيط", (preview.items.find(row => row.id === itemId)?.name ?? "") + " — " + (title || url))
      setMediaReset(value => value + 1)
      setNotice({ tone: "success", message: remote ? "تم حفظ الرابط الخارجي." : "أضيف الرابط إلى المعاينة (هذا المتصفح)." })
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
  // Dragging the cards: the whole list is renumbered, and only the entries that really changed are sent to the server.
  async function reorderMedia(itemId: string, ids: string[], password: string) {
    if (busy || !requirePassword(password)) return
    const list = currentMedia(itemId)
    const byId = new Map(list.map(entry => [entry.id, entry]))
    const ordered = ids.map(id => byId.get(id)).filter((entry): entry is CatalogMedia => !!entry)
    if (ordered.length !== list.length) return
    const next = ordered.map((entry, index) => ({ ...entry, sort_order: index + 1 }))
    const changed = next.filter((entry, index) => entry.id !== list[index].id)
    if (changed.length === 0) return
    setBusy(true); setNotice(null)
    try {
      if (remote) {
        for (const entry of changed) await mutateIdentity("catalog/" + kind + "/items/" + itemId + "/media/" + entry.id, "PATCH", { title: entry.title, title_en: entry.title_en, sort_order: entry.sort_order, ...confirm(password) })
      }
      commitMedia(itemId, next)
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  // The description of a picture for visitors who cannot see it. The pilot server has no field for it yet.
  function describeMedia(itemId: string, entry: CatalogMedia, alt: string) {
    if (remote || busy) return
    commitMedia(itemId, currentMedia(itemId).map(item => item.id === entry.id ? { ...item, alt: alt || null } : item))
  }
  async function removeMedia(itemId: string, entry: CatalogMedia, password: string) {
    if (busy || !requirePassword(password)) return
    setBusy(true); setNotice(null)
    try {
      if (remote) await deleteIdentity("catalog/" + kind + "/items/" + itemId + "/media/" + entry.id, requiresPassword ? { current_password: password } : undefined)
      else if (entry.source === "upload" && entry.url.startsWith("blob:")) URL.revokeObjectURL(entry.url)
      commitMedia(itemId, currentMedia(itemId).filter(item => item.id !== entry.id))
      if (!remote) recordActivity("catalog", "حذف وسيط", (preview.items.find(row => row.id === itemId)?.name ?? "") + " — " + (entry.title || mediaLabels[entry.media_kind]))
      setNotice({ tone: "success", message: remote ? "تم حذف الوسيط." : "حُذف الوسيط من المعاينة (هذا المتصفح)." })
      update()
    } catch (error) { setNotice({ tone: "error", message: failure(error) }) }
    finally { setBusy(false) }
  }
  function filter(next: CatalogFilters) { setFilters(next); setPage(1); setSelected([]); setConfirmBulkDelete(false); close() }
  function start() { open(categories.length ? { kind: "item" } : { kind: "categories" }) }
  function toggleSelected(id: string) { setSelected(current => current.includes(id) ? current.filter(entry => entry !== id) : [...current, id]) }
  function bulkStatus(status: CatalogStatus) {
    if (remote || selected.length === 0) return
    const ids = new Set(selected)
    const now = new Date().toISOString()
    patch(slice => ({ ...slice, items: slice.items.map(item => ids.has(item.id) ? { ...item, status, published_at: status === "published" ? item.published_at ?? now : null, revision: item.revision + 1 } : item) }))
    recordActivity("catalog", status === "published" ? "نشر جماعي" : "أرشفة جماعية", selected.length + " " + kindSingular[kind])
    toast("success", "تم تحديث حالة " + selected.length + " عنصر إلى «" + statusSetting(settings, status).label + "».")
    setSelected([])
  }
  function bulkDelete() {
    if (remote || selected.length === 0) return
    const ids = new Set(selected)
    patch(slice => {
      const media = { ...slice.media }
      for (const id of ids) delete media[id]
      return { items: slice.items.filter(item => !ids.has(item.id)), media }
    })
    recordActivity("catalog", "حذف جماعي", selected.length + " " + kindSingular[kind])
    toast("info", "تم حذف " + selected.length + " عنصر.")
    setSelected([])
    setConfirmBulkDelete(false)
  }
  function duplicate(item: CatalogItem) {
    if (remote) return
    const copy: CatalogItem = { ...item, id: crypto.randomUUID(), code: nextItemCode(kind, preview.items), name: (item.name + " (نسخة)").slice(0, 160), status: "draft", published_at: null, published_by: null, revision: 1, media_count: 0 }
    patch(slice => ({ ...slice, items: [copy, ...slice.items] }))
    recordActivity("catalog", "نسخ " + kindSingular[kind], item.name + " ← " + copy.name)
    toast("success", "تم إنشاء «" + copy.name + "» كمسودة.")
  }
  function exportCsv() {
    const rows = remote ? loaded?.items ?? [] : preview.items
    downloadCsv(datedName("catalog-" + kind, "csv"), ["المرجع", "الاسم", "الاسم الإنجليزي", "التصنيف", "الحالة", "السعر", "العملة", "الوصف"], rows.map(item => [
      item.code, item.name, item.name_en ?? "", categoryNames[item.type_id] ?? "", statusSetting(settings, item.status).label,
      item.price_mode === "fixed" ? formatAmount(item.amount) : priceModeLabels.quote, item.currency_code, item.description ?? "",
    ]))
    recordActivity("catalog", "تصدير CSV", kindLabels[kind] + " — " + rows.length + " عنصر")
    toast("success", "تم تجهيز ملف CSV لعدد " + rows.length + " عنصر.")
  }

  const actions: EditorActions = { close, saveItem, upload: uploadMedia, link: linkMedia, move: moveMedia, reorder: reorderMedia, describe: describeMedia, remove: removeMedia, reloadMedia: () => setMediaReload(value => value + 1) }
  const hasFilters = Boolean(filters.q || filters.status || filters.category)
  const publishedHere = loaded?.items.filter(item => item.status === "published").length ?? 0
  const editorItem = editor && "item" in editor ? editor.item : undefined
  const editorTitle = editor?.kind === "categories" ? (categoryEdit === "new" ? "تصنيف جديد" : categoryEdit ? "تعديل التصنيف" : "تصنيفات " + kindLabels[kind]) : editor?.kind === "details" ? "تفاصيل ال" + kindSingular[kind] : editorItem ? "تعديل ال" + kindSingular[kind] : "إضافة " + kindSingular[kind]
  const isForm = editor?.kind === "item" || editor?.kind === "categories"
  // The item the panel shows, among the items on the page: the previous and next buttons walk through them.
  const openIndex = editor?.kind === "details" && loaded ? loaded.items.findIndex(item => item.id === editor.item.id) : -1
  const position = openIndex >= 0 ? { index: openIndex, total: loaded?.items.length ?? 0 } : undefined
  function step(direction: -1 | 1) {
    const next = loaded?.items[openIndex + direction]
    if (next) open({ kind: "details", item: next })
  }
  const tableColumns: PanelColumn<CatalogItem>[] = [
    {
      key: "item", label: "العنصر", sortable: true, priority: 1, card: "title", locked: true,
      render: item => {
        const cover = coverOf(item)
        const highlights = categoryOf(item)?.fields.filter(field => field.showInList && valueLabel(item.attributes[field.key], field) !== "—") ?? []
        return (
          <div className="rp-cell-main">
            <span className="rp-thumb">
              {cover
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={cover} alt="" loading="lazy" />
                : <Package size={20} aria-hidden="true" />}
            </span>
            <div>
              <strong>{item.name}</strong>
              {highlights.length > 0 && <div className="rp-tags">{highlights.map(field => <span key={field.key} className="rp-tag">{valueLabel(item.attributes[field.key], field)}</span>)}</div>}
            </div>
          </div>
        )
      },
    },
    { key: "category", label: "التصنيف", priority: 2, card: "meta", render: item => categoryOf(item)?.name ?? "—" },
    { key: "price", label: "السعر", numeric: true, sortable: true, priority: 1, card: "meta", render: item => <Price item={item} /> },
    { key: "media", label: "الصور", numeric: true, priority: 3, card: "meta", render: item => <span className="rp-num">{mediaCount(item)}</span> },
    { key: "status", label: "الحالة", sortable: true, priority: 1, card: "badge", render: item => <PanelBadge tone={statusSetting(settings, item.status).tone}>{statusSetting(settings, item.status).label}</PanelBadge> },
  ]
  const columns = useColumns("catalog-" + kind, tableColumns)
  const counts = useMemo(() => Object.fromEntries(categories.map(category => [category.id, preview.items.filter(item => item.type_id === category.id).length])), [categories, preview.items])
  const statusOptions = settings.statuses.filter(status => status.available)
  const categoryOf = (item: CatalogItem) => categories.find(category => category.id === item.type_id)

  return (
    <>
      {remote
        ? <PanelNote tone="info">البيانات محفوظة على الخادم. الحالة «{statusSetting(settings, "published").label}» تجعل العنصر متاحاً في الكتالوج العام.</PanelNote>
        : (
          <PanelNote
            tone="gold"
            title="معاينة تفاعلية"
            action={previewIsEmpty()
              ? <PanelButton size="sm" variant="soft" onClick={loadPreviewDemo}>تحميل بيانات تجريبية</PanelButton>
              : <PanelButton size="sm" variant="ghost" onClick={clearPreviewDemo}><Trash2 size={15} />مسح بيانات المعاينة</PanelButton>}
          >
            أضف تصنيفات وعناصر وجرّب النماذج والصور. البيانات محفوظة في هذا المتصفح فقط، ولا تُرسل إلى أي خادم. احتفظ بنسخة احتياطية من «الإعدادات ← البيانات».
          </PanelNote>
        )}
      {kind === "bundle" && <PanelNote tone="info">الباقة عنصر مستقل بسعره وخصائصه. ربط الخدمات المكوّنة لها وكمياتها سيأتي مع قواعد الباقات؛ لا بيع أو حجز حالياً.</PanelNote>}
      <div className="rp-minis">
        <div className="rp-card rp-mini"><span><Package size={20} /></span><div><small>{"إجمالي " + kindLabels[kind]}</small><strong>{loaded ? <PanelCount value={loaded.total} /> : <span className="rp-num">—</span>}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-success-soft)", "--rp-mini-ink": "var(--rp-success)" } as CSSProperties}><span><CheckCircle2 size={20} /></span><div><small>{statusSetting(settings, "published").label}{remote ? " (الصفحة الحالية)" : ""}</small><strong>{loaded ? <PanelCount value={publishedHere} delay={60} /> : <span className="rp-num">—</span>}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-warn-soft)", "--rp-mini-ink": "var(--rp-warn)" } as CSSProperties}><span><Layers size={20} /></span><div><small>غير منشور{remote ? " (الصفحة الحالية)" : ""}</small><strong>{loaded ? <PanelCount value={loaded.items.length - publishedHere} delay={120} /> : <span className="rp-num">—</span>}</strong></div></div>
        <div className="rp-card rp-mini" style={{ "--rp-mini-soft": "var(--rp-info-soft)", "--rp-mini-ink": "var(--rp-info)" } as CSSProperties}><span><FolderTree size={20} /></span><div><small>التصنيفات</small><strong>{source.loading ? <span className="rp-num">…</span> : <PanelCount value={categories.length} delay={180} />}</strong></div></div>
      </div>
      <PanelSplit
        open={!!editor && !!loaded}
        wide={isForm || wide}
        side={(
          <PanelSide
            open={!!editor && !!loaded}
            title={editorTitle}
            subtitle={"كتالوج " + kindLabels[kind]}
            onClose={close}
            wide={isForm || wide}
            onToggleWide={isForm ? undefined : () => setWide(current => !current)}
            position={position}
            onPrevious={() => step(-1)}
            onNext={() => step(1)}
            contentKey={editor ? editor.kind + ":" + ((editor.kind === "details" && editor.item.id) || (editorItem?.id ?? "new")) + ":" + (editor.kind === "categories" ? (categoryEdit === "new" ? "new" : categoryEdit?.id ?? "list") : "") : "closed"}
            footer={editor && (
              <>
                <span className="rp-spacer" />
                {editor.kind === "categories" && categoryEdit
                  ? (
                    <>
                      <PanelButton variant="ghost" disabled={busy} onClick={() => setCategoryEdit(null)}>العودة إلى التصنيفات</PanelButton>
                      <PanelButton type="submit" form="category-editor-form">حفظ التصنيف</PanelButton>
                    </>
                  )
                  : (
                    <>
                      <PanelButton variant="ghost" disabled={busy} onClick={close}>{editor.kind === "details" || editor.kind === "categories" ? "إغلاق" : "إلغاء"}</PanelButton>
                      {editor.kind === "item" && <PanelButton type="submit" form="catalog-item-form" disabled={busy}>{busy ? "جاري الحفظ…" : editorItem ? "حفظ التعديلات" : "حفظ ال" + kindSingular[kind]}</PanelButton>}
                    </>
                  )}
              </>
            )}
          >
            {editor && loaded && (
              editor.kind === "categories"
                ? categoryEdit
                  ? (
                    <CategoryEditorForm
                      key={categoryEdit === "new" ? "new" : categoryEdit.id}
                      formId="category-editor-form"
                      kind={kind}
                      category={categoryEdit === "new" ? undefined : categoryEdit}
                      remote={remote}
                      requiresPassword={requiresPassword}
                      existing={categories}
                      onSaved={(category, saved) => {
                        setCategoryEdit(null)
                        if (remote) update()
                        const message = saved ? "تم حفظ التصنيف «" + category.name + "»." : "تم حفظ التصنيف «" + category.name + "» لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم."
                        toast("success", message)
                        if (!remote) recordActivity("catalog", "تعديل تصنيفات " + kindLabels[kind], message)
                      }}
                    />
                  )
                  : remote ? <section className="rp-section">
                      <div className="rp-card-head"><div><h2>التصنيفات المسجلة</h2><p>تعريفات فعلية من الخادم. التعديل والحذف غير متاحين لهذا الإصدار.</p></div>{editable && <PanelButton onClick={() => setCategoryEdit("new")}>تصنيف جديد</PanelButton>}</div>
                      {source.error ? <PanelNote tone="danger" action={<PanelButton onClick={update}>إعادة المحاولة</PanelButton>}>{source.error}</PanelNote> : source.loading ? <p role="status">جارٍ تحميل التصنيفات…</p> : categories.length ? <ul className="rp-cat-list">{categories.map(category => <li key={category.id}><strong>{category.name}</strong><small>عدد الخصائص: {category.fields.length}</small></li>)}</ul> : <p>لا توجد تصنيفات مسجلة بعد.</p>}
                    </section> : <CategoryManager kind={kind} canEdit={editable} counts={remote ? {} : counts} onChanged={message => { toast("success", message); if (!remote) recordActivity("catalog", "تعديل تصنيفات " + kindLabels[kind], message) }} editing={null} onEdit={next => setCategoryEdit(next ? next.category ?? "new" : null)} />
                : (
                  <CatalogEditor
                    key={editor.kind + (editorItem?.id ?? "new") + ":" + editorSession}
                    editor={editor}
                    kind={kind}
                    categories={categories}
                    settings={settings}
                    currency={loaded.currency}
                    statusOptions={statusOptions}
                    suggestedCode={nextItemCode(kind, loaded.items)}
                    busy={busy}
                    remote={remote}
                    canEdit={editable}
                    requiresPassword={requiresPassword}
                    media={media}
                    mediaLoading={mediaLoading}
                    mediaError={mediaError}
                    mediaReset={mediaReset}
                    notice={notice}
                    onDismiss={() => setNotice(null)}
                    actions={actions}
                  />
                )
            )}
          </PanelSide>
        )}
      >
      <section className={"rp-card" + (view === "table" ? " rp-table-card" : " rp-card-pad rp-section")}>
        <div className={view === "table" ? "rp-table-toolbar" : "rp-toolbar"}>
          <div className="rp-card-head">
            <div><h2>{kindLabels[kind]}</h2><p>{"أضف " + kindSingular[kind] + " ضمن تصنيفه، وحدد سعره وصوره وحالة نشره."}</p></div>
            {editable && loaded && (
              <div className="rp-page-actions">
                <PanelButton variant="ghost" disabled={busy} onClick={() => open({ kind: "categories" })}><FolderTree size={16} />التصنيفات</PanelButton>
                <PanelButton disabled={busy} onClick={start}><Plus size={16} />{"إضافة " + kindSingular[kind]}</PanelButton>
              </div>
            )}
          </div>
          {loaded && loaded.total > 0 && (
            <div className="rp-toolbar-end">
              <span className="rp-muted">{"تصدير " + kindLabels[kind] + " إلى ملف يفتح في Excel."}</span>
              <PanelButton size="sm" variant="ghost" onClick={exportCsv}><Download size={15} />تصدير CSV</PanelButton>
            </div>
          )}
        </div>
        <form className={view === "table" ? "rp-table-toolbar" : "rp-toolbar"} onSubmit={event => { event.preventDefault(); filter({ ...filters, q: search }) }}>
          <label className="rp-search">
            <Search size={17} aria-hidden="true" />
            <input value={search} maxLength={100} onChange={event => { setSearch(event.target.value); filter({ ...filters, q: event.target.value }) }} placeholder={"ابحث في " + kindLabels[kind]} aria-label={"البحث في " + kindLabels[kind]} />
          </label>
          <select className="rp-select" aria-label="تصفية بالتصنيف" value={filters.category} disabled={busy} onChange={event => filter({ ...filters, category: event.target.value })}>
            <option value="">كل التصنيفات</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <select className="rp-select" aria-label="تصفية بالحالة" value={filters.status} disabled={busy} onChange={event => filter({ ...filters, status: event.target.value as CatalogFilters["status"] })}>
            <option value="">كل الحالات</option>
            {settings.statuses.map(status => <option key={status.key} value={status.key}>{status.label}</option>)}
          </select>
          <select className="rp-select" aria-label="الترتيب" value={filters.sort} disabled={busy} onChange={event => filter({ ...filters, sort: event.target.value as CatalogFilters["sort"] })}>
            <option value="newest">الأحدث إضافة</option>
            <option value="name">الاسم</option>
          </select>
          <div ref={viewMarker} className="rp-seg" role="group" aria-label="طريقة العرض">
            <button type="button" aria-pressed={view === "table"} onClick={() => setViewChoice("table")}><List size={16} />جدول</button>
            <button type="button" aria-pressed={view === "cards"} onClick={() => setViewChoice("cards")}><LayoutGrid size={16} />بطاقات</button>
          </div>
          {hasFilters && <PanelButton variant="ghost" disabled={busy} onClick={() => { setSearch(""); filter(defaultFilters) }}>مسح</PanelButton>}
          {remote && <PanelButton variant="ghost" icon disabled={busy} aria-label="تحديث القائمة" onClick={() => { close(); update() }}><RefreshCw size={16} /></PanelButton>}
          <div className="rp-toolbar-end">
            {view === "table" && <PanelColumnMenu table={"catalog-" + kind} columns={tableColumns} />}
          </div>
        </form>
        {!remote && selected.length > 0 && (
          <div className="rp-bulk" role="group" aria-label="إجراءات على العناصر المحددة">
            <strong>{selected.length + " محدد"}</strong>
            <PanelButton size="sm" disabled={busy} onClick={() => bulkStatus("published")}>نشر</PanelButton>
            <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => bulkStatus("archived")}>أرشفة</PanelButton>
            <PanelButton size="sm" variant="danger" disabled={busy} onClick={() => setConfirmBulkDelete(true)}>حذف</PanelButton>
            <PanelButton size="sm" variant="ghost" onClick={() => { setSelected([]); setConfirmBulkDelete(false) }}>إلغاء التحديد</PanelButton>
          </div>
        )}
        {error
          ? <div className="rp-card-pad"><PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={update}>إعادة المحاولة</PanelButton>}>{error}</PanelNote></div>
          : source.error
            ? <div className="rp-card-pad"><PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={update}>إعادة المحاولة</PanelButton>}>{source.error}</PanelNote></div>
            : !loaded || source.loading
              ? <p role="status" className="rp-muted rp-card-pad">جاري تحميل الكتالوج…</p>
              : categories.length === 0
                ? (
                  <PanelEmpty
                    icon={<FolderTree size={30} />}
                    title="أضف تصنيفاً أولاً"
                    description={"التصنيف يحدد الخصائص التي تظهر عند إضافة " + kindSingular[kind] + ". مثال: " + (kind === "product" ? "مبيدات منزلية" : kind === "service" ? "مكافحة الصراصير" : "عقود سنوية") + "."}
                    action={editable ? <PanelButton onClick={() => open({ kind: "categories" })} disabled={busy}><Plus size={16} />إضافة تصنيف</PanelButton> : undefined}
                  />
                )
                : loaded.items.length === 0
                  ? (
                    <PanelEmpty
                      icon={<Package size={30} />}
                      title={hasFilters ? "لا توجد عناصر مطابقة" : "لا توجد " + kindLabels[kind] + " بعد"}
                      description={hasFilters ? "جرّب تعديل عبارة البحث أو إزالة التصفية." : "ابدأ بإضافة أول " + kindSingular[kind] + " ضمن أحد التصنيفات."}
                      action={hasFilters
                        ? <PanelButton variant="ghost" onClick={() => { setSearch(""); filter(defaultFilters) }}>مسح التصفية</PanelButton>
                        : editable ? <PanelButton onClick={start} disabled={busy}><Plus size={16} />{"إضافة " + kindSingular[kind]}</PanelButton> : undefined}
                    />
                  )
                  : view === "table"
                    ? (
                      <PanelTable
                        caption={kindLabels[kind]}
                        rows={loaded.items}
                        columns={columns.visible}
                        rowKey={item => item.id}
                        rowLabel={item => item.name}
                        sort={remote ? undefined : catalogView.sort}
                        onToggleSort={remote ? undefined : catalogView.toggle}
                        activeKey={editor?.kind === "details" ? editor.item.id : undefined}
                        onOpen={item => open({ kind: "details", item })}
                        selection={remote ? undefined : { selected, onToggle: toggleSelected, onToggleAll: checked => setSelected(checked ? loaded.items.map(item => item.id) : []) }}
                        actions={item => (
                          <>
                            <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => open({ kind: "details", item })}>عرض</PanelButton>
                            {editable && <PanelButton size="sm" variant="soft" disabled={busy} onClick={() => open({ kind: "item", item })}>تعديل</PanelButton>}
                            {editable && !remote && <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => duplicate(item)}>نسخ</PanelButton>}
                          </>
                        )}
                      />
                    )
                    : (
                      <div className="rp-grid">
                        {loaded.items.map(item => {
                          const cover = coverOf(item)
                          const count = mediaCount(item)
                          const category = categoryOf(item)
                          return (
                            <article key={item.id} className="rp-card rp-record" data-active={editor?.kind === "details" && editor.item.id === item.id ? true : undefined}>
                              <div className="rp-record-cover">
                                {cover
                                  // eslint-disable-next-line @next/next/no-img-element
                                  ? <img src={cover} alt="" loading="lazy" />
                                  : <Package size={34} aria-hidden="true" />}
                                <PanelBadge tone={statusSetting(settings, item.status).tone}>{statusSetting(settings, item.status).label}</PanelBadge>
                                {count > 0 && <span className="rp-media-count rp-num"><ImageIcon size={13} aria-hidden="true" />{count}</span>}
                                {!remote && <label className="rp-pick-card"><input type="checkbox" aria-label={"تحديد " + item.name} checked={selected.includes(item.id)} onChange={() => toggleSelected(item.id)} /></label>}
                              </div>
                              <div className="rp-record-body">
                                <small className="rp-record-cat">{category?.name ?? "بدون تصنيف"}</small>
                                <h3>{item.name}</h3>
                                <p>{item.description ?? "بدون وصف"}</p>
                                <div className="rp-record-foot">
                                  <Price item={item} />
                                  <div className="rp-row-actions">
                                    <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => open({ kind: "details", item })}>التفاصيل</PanelButton>
                                    {editable && <PanelButton size="sm" variant="soft" disabled={busy} onClick={() => open({ kind: "item", item })}>تعديل</PanelButton>}
                                    {editable && !remote && <PanelButton size="sm" variant="ghost" disabled={busy} onClick={() => duplicate(item)}>نسخ</PanelButton>}
                                  </div>
                                </div>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    )}
        {loaded && loaded.items.length > 0 && (remote
          ? (
            <div className="rp-pager">
              <span>الصفحة {loaded.page} من {loaded.lastPage} · {loaded.total} {kindSingular[kind]}</span>
              <div className="rp-pager-buttons">
                <PanelButton size="sm" variant="ghost" disabled={page <= 1 || busy} onClick={() => { close(); setSelected([]); setPage(value => value - 1) }}>السابق</PanelButton>
                <PanelButton size="sm" variant="ghost" disabled={page >= loaded.lastPage || page >= 10000 || busy} onClick={() => { close(); setSelected([]); setPage(value => value + 1) }}>التالي</PanelButton>
              </div>
            </div>
          )
          // The preview list is paged here, so the page size (10/25/50) applies; the pilot server pages its own
          // list and takes no page size, so its pager stays server-driven.
          : <PanelPager view={catalogView} onPage={next => { close(); setSelected([]); catalogView.setPage(next) }} onSize={size => { close(); setSelected([]); catalogView.setSize(size) }} />
        )}
      </section>
      </PanelSplit>
      <PanelModal
        open={confirmBulkDelete && selected.length > 0}
        size="sm"
        title="حذف العناصر المحددة"
        onClose={() => setConfirmBulkDelete(false)}
        footer={(
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setConfirmBulkDelete(false)}>إلغاء</PanelButton>
            <PanelButton variant="danger" onClick={bulkDelete}>تأكيد الحذف</PanelButton>
          </>
        )}
      >
        <p>هل تريد حذف {selected.length} عنصر؟ لا يمكن التراجع عن الحذف.</p>
      </PanelModal>
    </>
  )
}

function CatalogEditor({ editor, kind, categories, settings, currency, statusOptions, suggestedCode, busy, remote, canEdit, requiresPassword, media, mediaLoading, mediaError, mediaReset, notice, onDismiss, actions }: {
  editor: Editor; kind: CatalogKind; categories: Category[]; settings: PanelSettings; currency: string; statusOptions: PanelSettings["statuses"]; suggestedCode: string
  busy: boolean; remote: boolean; canEdit: boolean; requiresPassword: boolean
  media: CatalogMedia[]; mediaLoading: boolean; mediaError?: string; mediaReset: number; notice: Notice | null; onDismiss: () => void; actions: EditorActions
}) {
  // One owner confirmation per open editor; it is discarded when the editor closes.
  const [password, setPassword] = useState("")
  const item = editor.kind === "item" ? editor.item : undefined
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
      onReorder={ids => { if (item) actions.reorder(item.id, ids, password) }}
      onDescribe={(entry, alt) => { if (item) actions.describe(item.id, entry, alt) }}
      onRemove={entry => { if (item) actions.remove(item.id, entry, password) }}
      onReload={actions.reloadMedia}
      altText={!remote}
    />
  )
  return (
    <>
      {remote && requiresPassword && <PanelField label="كلمة مرور المالك الحالية" hint="تؤكد بها كل حفظ أو تعديل وسائط في هذا النموذج." type="password" value={password} maxLength={72} autoComplete="current-password" onChange={event => setPassword(event.target.value)} />}
      {remote && !requiresPassword && canEdit && <PanelNote tone="info">تدير الكتالوج بصلاحية مفوضة؛ لا يلزم تأكيد كلمة المرور.</PanelNote>}
      {remote && <PanelNote tone="info">وصف الصور ومفاتيح إظهار الوسائط للزائر تُحفظ في المعاينة فقط؛ خادم التجربة لا يدعمها بعد.</PanelNote>}
      {notice && <PanelNote tone={notice.tone === "error" ? "danger" : notice.tone === "success" ? "success" : "info"} action={<PanelButton size="sm" variant="ghost" onClick={onDismiss}>إخفاء</PanelButton>}>{notice.message}</PanelNote>}
      {editor.kind === "details"
        ? <><ItemDetails item={editor.item} category={categories.find(category => category.id === editor.item.type_id)} settings={settings} />{manager}</>
        : <><ItemEditor formId="catalog-item-form" kind={kind} item={item} remote={remote} categories={categories} settings={settings} busy={busy} currency={currency} statusOptions={statusOptions} suggestedCode={suggestedCode} onSave={(draft, files, display) => actions.saveItem(draft, password, item, files, display)} onChange={onDismiss} />{item ? manager : null}</>}
    </>
  )
}

function PropertyInput({ field, value, onChange }: { field: CatalogField; value: AttributeValue | undefined; onChange: (value: AttributeValue) => void }) {
  const label = field.label
  if (field.kind === "boolean") {
    return (
      <PanelSelect label={label} required={field.required} value={value == null ? "" : String(value)} onChange={event => onChange(event.target.value === "" ? null : event.target.value === "true")}>
        <option value="">غير محدد</option>
        <option value="true">نعم</option>
        <option value="false">لا</option>
      </PanelSelect>
    )
  }
  if (field.kind === "select") {
    return (
      <PanelSelect label={label} required={field.required} value={typeof value === "string" ? value : ""} onChange={event => onChange(event.target.value || null)}>
        <option value="">اختر</option>
        {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </PanelSelect>
    )
  }
  return (
    <PanelField
      label={label}
      required={field.required}
      type={field.kind === "integer" ? "number" : "text"}
      min={field.kind === "integer" ? -2147483648 : undefined}
      max={field.kind === "integer" ? 2147483647 : undefined}
      step={field.kind === "integer" ? 1 : undefined}
      maxLength={field.kind === "text" ? 1000 : undefined}
      value={value == null ? "" : String(value)}
      onChange={event => onChange(field.kind === "integer" ? (event.target.value === "" ? null : event.target.valueAsNumber) : event.target.value)}
    />
  )
}

function ItemEditor({ formId, kind, item, remote, categories, settings, busy, currency, statusOptions, suggestedCode, onSave, onChange }: {
  formId: string; kind: CatalogKind; item?: CatalogItem; remote: boolean; categories: Category[]; settings: PanelSettings; busy: boolean; currency: string
  statusOptions: PanelSettings["statuses"]; suggestedCode: string; onSave: (draft: CatalogDraft, files: File[], display: ItemDisplay) => Promise<void>; onChange: () => void
}) {
  const [categoryId, setCategoryId] = useState(item?.type_id ?? (categories.length === 1 ? categories[0].id : ""))
  const [mode, setMode] = useState<"fixed" | "quote">(item?.price_mode ?? (kind === "service" ? "quote" : "fixed"))
  const [status, setStatus] = useState<CatalogStatus>(item?.status ?? settings.defaultStatus)
  const [attrs, setAttrs] = useState<Record<string, AttributeValue>>(item?.attributes ?? {})
  const [files, setFiles] = useState<File[]>([])
  const [creating, setCreating] = useState(false)
  const [display, setDisplay] = useState<ItemDisplay>({ images: item?.show_images !== false, videos: item?.show_videos !== false })
  // The editor only renders after the user opens it in the browser, so the document is always available here. The
  // sheet is portalled into the panel root to keep its colours and to stay outside the item form.
  const portal = typeof document === "undefined" ? null : (document.querySelector(".rp") ?? document.body)
  const category = categories.find(entry => entry.id === categoryId)
  function change(key: string, value: AttributeValue) { setAttrs(current => ({ ...current, [key]: value })); onChange() }
  function pickFiles(list: FileList | null) {
    const picked = Array.from(list ?? [])
    if (picked.length) setFiles(current => [...current, ...picked].slice(0, MEDIA_PER_ITEM))
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (event.target !== event.currentTarget) return
    const form = event.currentTarget, data = new FormData(form), text = (key: string) => String(data.get(key) ?? "").trim()
    await onSave({ type_id: categoryId, code: item?.code ?? suggestedCode, name: text("name"), name_en: text("name_en") || null, category: remote ? category?.name.slice(0, 120) ?? null : null, description: text("description") || null, description_en: text("description_en") || null, price_mode: mode, amount: mode === "fixed" ? text("amount") : null, status, attributes: attrs }, files, display)
  }
  const statuses = statusOptions.some(option => option.key === status) ? statusOptions : [...statusOptions, statusSetting(settings, status)]
  return (
    <>
    <PanelForm id={formId} className="rp-form-stack" onSubmit={submit}>
      <fieldset disabled={busy} className="rp-fieldset">
        <section className="rp-section">
          <h3>التصنيف</h3>
          <div className="rp-inline">
            <PanelSelect label="اختر التصنيف" value={categoryId} disabled={!!item} required data-autofocus onChange={event => { setCategoryId(event.target.value); setAttrs({}); onChange() }}>
              <option value="">اختر التصنيف</option>
              {categories.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </PanelSelect>
            {!item && !remote && <PanelButton variant="ghost" onClick={() => setCreating(true)}><Plus size={16} />تصنيف جديد</PanelButton>}
          </div>
          {item && <p className="rp-muted">لا يتغير التصنيف بعد الحفظ. إذا لزم تصنيف آخر، أضف {kindSingular[kind]} جديداً.</p>}
        </section>
        {category && category.fields.length > 0 && (
          <section className="rp-section">
            <h3>{"خصائص «" + category.name + "»"}</h3>
            <div className="rp-form-grid">
              {category.fields.map(field => <PropertyInput key={field.key} field={field} value={attrs[field.key]} onChange={value => change(field.key, value)} />)}
            </div>
          </section>
        )}
        <section className="rp-section">
          <h3>الاسم والوصف</h3>
          <div className="rp-form-grid">
            <PanelField label="الاسم" name="name" defaultValue={item?.name ?? ""} required maxLength={160} />
            <PanelField label="الاسم الإنجليزي (اختياري)" name="name_en" defaultValue={item?.name_en ?? ""} maxLength={160} dir="ltr" />
          </div>
          <PanelTextarea label="الوصف" name="description" defaultValue={item?.description ?? ""} maxLength={5000} />
          <PanelTextarea label="الوصف الإنجليزي (اختياري)" name="description_en" dir="ltr" defaultValue={item?.description_en ?? ""} maxLength={5000} />
        </section>
        <section className="rp-section">
          <h3>السعر</h3>
          <div className="rp-field">
            <span>طريقة التسعير</span>
            <div className="rp-seg" role="group" aria-label="طريقة التسعير">
              <button type="button" aria-pressed={mode === "fixed"} onClick={() => setMode("fixed")}>{priceModeLabels.fixed}</button>
              <button type="button" aria-pressed={mode === "quote"} onClick={() => setMode("quote")}>{priceModeLabels.quote}</button>
            </div>
          </div>
          {mode === "fixed"
            ? <PanelField label={"السعر (" + (item?.currency_code ?? currency) + ")"} name="amount" defaultValue={item?.amount ?? ""} required inputMode="decimal" pattern="(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?" dir="ltr" hint="أرقام فقط، حتى خانتين عشريتين." />
            : <p className="rp-muted">يظهر للعميل زر طلب عرض سعر بدل السعر.</p>}
        </section>
        <section className="rp-section">
          <h3>الحالة</h3>
          <PanelSelect label="حالة العنصر" value={status} onChange={event => setStatus(event.target.value as CatalogStatus)}>
            {statuses.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
          </PanelSelect>
          {status === "published" && <PanelNote tone="gold">النشر يسجل العنصر كمنشور باسمك وتاريخه، ويظهر للزوار عند إطلاق الموقع العام. لتعديله لاحقاً أعده إلى حالة أخرى.</PanelNote>}
        </section>
        {item && !remote && (
          <section className="rp-section">
            <h3>ما يظهر للزائر</h3>
            <div className="rp-switches">
              <PanelSwitch label="إظهار صور هذا العنصر" hint="في صفحته وفي بطاقات القوائم. لا يظهر شيء إن لم ترفع صورة." checked={display.images} disabled={busy} onChange={next => setDisplay(current => ({ ...current, images: next }))} />
              <PanelSwitch label="إظهار فيديوهات هذا العنصر" hint="في صفحته فقط." checked={display.videos} disabled={busy} onChange={next => setDisplay(current => ({ ...current, videos: next }))} />
            </div>
          </section>
        )}
        {!item && (
          <section className="rp-section">
            <h3>الصور والملفات</h3>
            <label className="rp-drop">
              <UploadCloud size={28} aria-hidden="true" />
              <strong>اختر صوراً أو ملفات</strong>
              <small>صور حتى 5 م.ب · فيديو حتى 20 م.ب · PDF حتى 10 م.ب</small>
              <input type="file" multiple accept={mediaAccept} onChange={event => { pickFiles(event.target.files); event.target.value = "" }} />
            </label>
            {files.length > 0 && (
              <ul className="rp-files">
                {files.map((file, index) => (
                  <li key={file.name + index}>
                    <span>{file.name}</span>
                    <small>{formatBytes(file.size)}</small>
                    <PanelButton size="sm" variant="ghost" icon aria-label={"إزالة " + file.name} onClick={() => setFiles(current => current.filter((_, position) => position !== index))}><Trash2 size={15} /></PanelButton>
                  </li>
                ))}
              </ul>
            )}
            <p className="rp-muted">تُرفع الملفات عند حفظ ال{kindSingular[kind]}. بعد الحفظ يمكنك إضافة روابط فيديو خارجية وإعادة الترتيب.</p>
          </section>
        )}
      </fieldset>
    </PanelForm>
    {/* The new-category sheet is portalled next to the item form, so its form is not nested inside the item form. */}
    {!item && !remote && portal && createPortal(
        <PanelSide
          open={creating}
          modal
          title="تصنيف جديد"
          subtitle={kindLabels[kind]}
          onClose={() => setCreating(false)}
          wide
          contentKey="new-category"
          footer={(
            <>
              <span className="rp-spacer" />
              <PanelButton variant="ghost" onClick={() => setCreating(false)}>إلغاء</PanelButton>
              <PanelButton type="submit" form="new-category-form">حفظ التصنيف</PanelButton>
            </>
          )}
        >
          {creating && <CategoryEditorForm formId="new-category-form" kind={kind} onSaved={created => { setCreating(false); setCategoryId(created.id); setAttrs({}); onChange() }} />}
        </PanelSide>,
        portal,
      )}
    </>
  )
}

function ItemDetails({ item, category, settings }: { item: CatalogItem; category?: Category; settings: PanelSettings }) {
  const rows: [string, string][] = [
    ["التصنيف", category?.name ?? "—"],
    ["السعر", item.price_mode === "quote" ? priceModeLabels.quote : formatAmount(item.amount) + " " + item.currency_code],
    ["النشر", publishedLabel(item)],
    ["المرجع", item.code],
    ...(category?.fields.map(field => [field.label, valueLabel(item.attributes[field.key], field)] as [string, string]) ?? []),
  ]
  return (
    <section className="rp-section">
      <div className="rp-card-head">
        <div><h3>{item.name}</h3><p>{item.description ?? "لا يوجد وصف"}</p></div>
        <PanelBadge tone={statusSetting(settings, item.status).tone}>{statusSetting(settings, item.status).label}</PanelBadge>
      </div>
      {item.description_en && <p className="rp-muted rp-en"><span>الوصف الإنجليزي</span><span dir="ltr" lang="en">{item.description_en}</span></p>}
      <dl className="rp-dl">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className={label === "المرجع" ? "rp-num" : undefined}>{value}</dd></div>)}
      </dl>
    </section>
  )
}
