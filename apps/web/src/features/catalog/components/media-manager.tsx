"use client"

import { useState } from "react"
import { useDropzone } from "react-dropzone"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowDown, ArrowUp, FileText, GripVertical, Link2, Trash2, UploadCloud } from "lucide-react"
import { PanelButton, PanelField, PanelNote, PanelSelect } from "@/features/panel/ui"
import { MEDIA_PER_ITEM, formatBytes, mediaLabels, mediaLimits, mediaSrc, videoEmbedUrl, videoPoster, type CatalogMedia, type MediaKind } from "../model"

type MediaManagerProps = {
  media: CatalogMedia[]
  loading: boolean
  error?: string
  canEdit: boolean
  busy: boolean
  resetToken: number
  /** How many files the place holds; the hero holds one, a before/after case two, an item up to twenty. */
  limit?: number
  /** What the place accepts; all three kinds by default. */
  kinds?: MediaKind[]
  /** Whether the owner can write a description of each picture. The pilot server has no field for it yet. */
  altText?: boolean
  /** The heading of the list; the item editor keeps the general one. */
  title?: string
  onUpload: (files: File[]) => void
  onLink: (url: string, mediaKind: MediaKind, title: string) => void
  onMove: (index: number, direction: -1 | 1) => void
  onReorder: (ids: string[]) => void
  onDescribe: (media: CatalogMedia, alt: string) => void
  onRemove: (media: CatalogMedia) => void
  onReload: () => void
}

const ALL_KINDS: MediaKind[] = ["image", "video", "document"]
const acceptFor = (kinds: MediaKind[]) => Object.fromEntries(kinds.flatMap(kind => mediaLimits[kind].accept.split(",").map(type => [type, []])))
const sizeHint = (kinds: MediaKind[]) => kinds.map(kind => mediaLabels[kind] + " حتى " + mediaLimits[kind].megabytes + " م.ب").join(" · ")

function MediaPreview({ media }: { media: CatalogMedia }) {
  const src = mediaSrc(media)
  if (media.media_kind === "image") {
    // User-supplied files are served from the API storage proxy or an external origin; no image optimizer applies.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={media.title ?? "صورة السجل"} loading="lazy" />
  }
  if (media.media_kind === "video") {
    const embed = videoEmbedUrl(media.url)
    return embed
      ? <iframe src={embed} title={media.title ?? "فيديو السجل"} loading="lazy" allowFullScreen referrerPolicy="no-referrer" />
      : <video src={src} controls preload="metadata" poster={videoPoster(media) ?? undefined} />
  }
  return <a className="rp-media-file" href={src} target="_blank" rel="noreferrer noopener"><FileText size={18} aria-hidden="true" />فتح الملف</a>
}

// The description of a picture for people who cannot see it. It is saved when the field is left, not on every key.
function AltField({ media, disabled, onDescribe }: { media: CatalogMedia; disabled: boolean; onDescribe: (media: CatalogMedia, alt: string) => void }) {
  const [value, setValue] = useState(media.alt ?? "")
  const commit = () => { const alt = value.trim(); if (alt !== (media.alt ?? "")) onDescribe(media, alt) }
  return (
    <PanelField
      label="وصف الصورة للزائر"
      value={value}
      maxLength={200}
      disabled={disabled}
      placeholder="مثال: عبوة مبيد 500 مل"
      onChange={event => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur() } }}
    />
  )
}

type CardProps = { entry: CatalogMedia; index: number; total: number; canEdit: boolean; busy: boolean; altText: boolean; onMove: (index: number, direction: -1 | 1) => void; onDescribe: (media: CatalogMedia, alt: string) => void; onRemove: (media: CatalogMedia) => void }

function MediaCard({ entry, index, total, canEdit, busy, altText, onMove, onDescribe, onRemove }: CardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id, disabled: !canEdit || busy })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={"rp-media" + (isDragging ? " rp-media--dragging" : "")}>
      <div className="rp-media-preview"><MediaPreview media={entry} /><span className="rp-media-order rp-num" aria-hidden="true">{index + 1}</span></div>
      <div className="rp-media-body">
        <strong>{entry.title ?? mediaLabels[entry.media_kind]}</strong>
        <small>{mediaLabels[entry.media_kind]} · {entry.source === "external" ? "رابط خارجي" : formatBytes(entry.size_bytes) || "ملف مرفوع"}</small>
        {canEdit && altText && entry.media_kind !== "document" && <AltField key={entry.id + ":" + (entry.alt ?? "")} media={entry} disabled={busy} onDescribe={onDescribe} />}
        {canEdit && (
          <div className="rp-media-actions">
            {total > 1 && (
              <button type="button" className="rp-btn rp-btn-ghost rp-btn-sm rp-btn-icon rp-media-grip" disabled={busy} aria-label={"تحريك «" + (entry.title ?? mediaLabels[entry.media_kind]) + "»: اسحب بالفأرة أو اضغط مسافة ثم الأسهم"} ref={setActivatorNodeRef} {...attributes} {...listeners}>
                <GripVertical size={15} aria-hidden="true" />
              </button>
            )}
            <PanelButton size="sm" variant="ghost" icon disabled={busy || index === 0} aria-label="تقديم" onClick={() => onMove(index, -1)}><ArrowUp size={15} /></PanelButton>
            <PanelButton size="sm" variant="ghost" icon disabled={busy || index === total - 1} aria-label="تأخير" onClick={() => onMove(index, 1)}><ArrowDown size={15} /></PanelButton>
            <PanelButton size="sm" variant="danger" icon disabled={busy} aria-label="حذف" onClick={() => onRemove(entry)}><Trash2 size={15} /></PanelButton>
          </div>
        )}
      </div>
    </li>
  )
}

// Remounted by resetToken after a successful link so the inputs start empty without an effect.
function MediaLinkForm({ disabled, kinds, onLink }: { disabled: boolean; kinds: MediaKind[]; onLink: (url: string, mediaKind: MediaKind, title: string) => void }) {
  const [url, setUrl] = useState("")
  const [linkKind, setLinkKind] = useState<MediaKind>(kinds[0])
  const [title, setTitle] = useState("")
  return (
    <div className="rp-form-grid">
      <PanelField className="rp-span-2" label="أو رابط خارجي (https)" value={url} maxLength={500} dir="ltr" placeholder="https://" disabled={disabled} onChange={event => setUrl(event.target.value)} />
      <PanelSelect label="نوع الرابط" value={linkKind} disabled={disabled} onChange={event => setLinkKind(event.target.value as MediaKind)}>
        {kinds.map(kind => <option key={kind} value={kind}>{mediaLabels[kind]}</option>)}
      </PanelSelect>
      <PanelField label="عنوان اختياري" value={title} maxLength={160} disabled={disabled} onChange={event => setTitle(event.target.value)} />
      <div className="rp-span-2">
        <PanelButton variant="soft" size="sm" disabled={disabled || !url.trim()} onClick={() => onLink(url.trim(), linkKind, title.trim())}><Link2 size={16} />إضافة رابط</PanelButton>
      </div>
    </div>
  )
}

export function MediaManager({ media, loading, error, canEdit, busy, resetToken, limit = MEDIA_PER_ITEM, kinds = ALL_KINDS, altText = true, title = "الصور والفيديو والملفات", onUpload, onLink, onMove, onReorder, onDescribe, onRemove, onReload }: MediaManagerProps) {
  const [rejected, setRejected] = useState<string[]>([])
  const full = media.length >= limit
  // A place for one file stays open: the next file takes the place of the current one.
  const locked = busy || (full && limit > 1)
  const ids = media.map(entry => entry.id)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    disabled: locked,
    accept: acceptFor(kinds),
    multiple: limit > 1,
    maxFiles: limit > 1 ? Math.max(1, limit - media.length) : 1,
    onDrop: (accepted, rejections) => {
      setRejected(rejections.map(rejection => rejection.file.name))
      if (accepted.length) onUpload(accepted)
    },
  })
  function dragged(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id)), to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(ids, from, to))
  }
  return (
    <section className="rp-section" aria-label="وسائط السجل">
      <h3>{title} <span className="rp-badge rp-badge-plain rp-num">{media.length} / {limit}</span></h3>
      {loading ? <p role="status" className="rp-muted">جاري تحميل الوسائط…</p>
        : error ? <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={onReload}>إعادة المحاولة</PanelButton>}>{error}</PanelNote>
        : media.length === 0 ? <p className="rp-muted">لا توجد وسائط بعد.</p>
        : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragged}>
            <SortableContext items={ids} strategy={rectSortingStrategy}>
              <ul className="rp-media-list">
                {media.map((entry, index) => (
                  <MediaCard key={entry.id} entry={entry} index={index} total={media.length} canEdit={canEdit} busy={busy} altText={altText} onMove={onMove} onDescribe={onDescribe} onRemove={onRemove} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      {canEdit && (
        <>
          <div {...getRootProps({ className: "rp-drop", "data-drag": isDragActive, role: "button", "aria-label": "رفع ملفات: اضغط هنا أو أفلت الملفات" })}>
            <UploadCloud size={28} aria-hidden="true" />
            <strong>{locked ? "بلغت الحد الأقصى للوسائط" : full ? "ارفع ملفاً ليحل محل الملف الحالي" : "ارفع ملفات أو أفلتها هنا"}</strong>
            <small>{sizeHint(kinds)}</small>
            <input {...getInputProps({ "aria-hidden": true })} />
          </div>
          {rejected.length > 0 && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setRejected([])}>إخفاء</PanelButton>}>لم تُقبل هذه الملفات: {rejected.join("، ")}. اختر {kinds.length === 1 ? mediaLabels[kinds[0]] + " فقط" : "الأنواع المسموحة"} ضمن الحد المسموح.</PanelNote>}
          <MediaLinkForm key={resetToken + ":" + kinds.join(",")} disabled={locked} kinds={kinds} onLink={onLink} />
          <p className="rp-muted">حتى {limit} {limit === 1 ? "ملف" : "وسائط"} هنا. اسحب البطاقات أو استخدم أزرار التقديم والتأخير لتغيير الترتيب. للفيديوهات الكبيرة أضف رابطاً خارجياً.</p>
        </>
      )}
    </section>
  )
}
