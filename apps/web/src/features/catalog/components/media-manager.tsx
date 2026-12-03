"use client"

import { useState } from "react"
import { ArrowDown, ArrowUp, FileText, Link2, Trash2, UploadCloud } from "lucide-react"
import { PanelButton, PanelField, PanelNote, PanelSelect } from "@/features/panel/ui"
import { MEDIA_PER_ITEM, formatBytes, mediaAccept, mediaLabels, mediaSrc, videoEmbedUrl, type CatalogMedia, type MediaKind } from "../model"

type MediaManagerProps = {
  media: CatalogMedia[]
  loading: boolean
  error?: string
  canEdit: boolean
  busy: boolean
  resetToken: number
  onUpload: (files: File[]) => void
  onLink: (url: string, mediaKind: MediaKind, title: string) => void
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (media: CatalogMedia) => void
  onReload: () => void
}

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
      : <video src={src} controls preload="metadata" />
  }
  return <a className="rp-media-file" href={src} target="_blank" rel="noreferrer noopener"><FileText size={18} aria-hidden="true" />فتح الملف</a>
}

// Remounted by resetToken after a successful link so the inputs start empty without an effect.
function MediaLinkForm({ disabled, onLink }: { disabled: boolean; onLink: (url: string, mediaKind: MediaKind, title: string) => void }) {
  const [url, setUrl] = useState("")
  const [linkKind, setLinkKind] = useState<MediaKind>("image")
  const [title, setTitle] = useState("")
  return (
    <div className="rp-form-grid">
      <PanelField className="rp-span-2" label="أو رابط خارجي (https)" value={url} maxLength={500} dir="ltr" placeholder="https://" disabled={disabled} onChange={event => setUrl(event.target.value)} />
      <PanelSelect label="نوع الرابط" value={linkKind} disabled={disabled} onChange={event => setLinkKind(event.target.value as MediaKind)}>
        {(Object.keys(mediaLabels) as MediaKind[]).map(kind => <option key={kind} value={kind}>{mediaLabels[kind]}</option>)}
      </PanelSelect>
      <PanelField label="عنوان اختياري" value={title} maxLength={160} disabled={disabled} onChange={event => setTitle(event.target.value)} />
      <div className="rp-span-2">
        <PanelButton variant="soft" size="sm" disabled={disabled || !url.trim()} onClick={() => onLink(url.trim(), linkKind, title.trim())}><Link2 size={16} />إضافة رابط</PanelButton>
      </div>
    </div>
  )
}

export function MediaManager({ media, loading, error, canEdit, busy, resetToken, onUpload, onLink, onMove, onRemove, onReload }: MediaManagerProps) {
  const remaining = MEDIA_PER_ITEM - media.length
  const locked = busy || remaining <= 0
  const [dragging, setDragging] = useState(false)
  return (
    <section className="rp-section" aria-label="وسائط السجل">
      <h3>الصور والفيديو والملفات <span className="rp-badge rp-badge-plain rp-num">{media.length} / {MEDIA_PER_ITEM}</span></h3>
      {loading ? <p role="status" className="rp-muted">جاري تحميل الوسائط…</p>
        : error ? <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={onReload}>إعادة المحاولة</PanelButton>}>{error}</PanelNote>
        : media.length === 0 ? <p className="rp-muted">لا توجد وسائط بعد.</p>
        : (
          <ul className="rp-media-list">
            {media.map((entry, index) => (
              <li key={entry.id} className="rp-media">
                <div className="rp-media-preview"><MediaPreview media={entry} /><span className="rp-media-order rp-num" aria-hidden="true">{index + 1}</span></div>
                <div className="rp-media-body">
                  <strong>{entry.title ?? mediaLabels[entry.media_kind]}</strong>
                  <small>{mediaLabels[entry.media_kind]} · {entry.source === "external" ? "رابط خارجي" : formatBytes(entry.size_bytes) || "ملف مرفوع"}</small>
                  {canEdit && (
                    <div className="rp-media-actions">
                      <PanelButton size="sm" variant="ghost" icon disabled={busy || index === 0} aria-label="تقديم" onClick={() => onMove(index, -1)}><ArrowUp size={15} /></PanelButton>
                      <PanelButton size="sm" variant="ghost" icon disabled={busy || index === media.length - 1} aria-label="تأخير" onClick={() => onMove(index, 1)}><ArrowDown size={15} /></PanelButton>
                      <PanelButton size="sm" variant="danger" icon disabled={busy} aria-label="حذف" onClick={() => onRemove(entry)}><Trash2 size={15} /></PanelButton>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      {canEdit && (
        <>
          <label
            className="rp-drop"
            data-drag={dragging}
            onDragOver={event => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); const files = Array.from(event.dataTransfer.files); if (files.length && !locked) onUpload(files) }}
          >
            <UploadCloud size={28} aria-hidden="true" />
            <strong>{locked ? "بلغت الحد الأقصى للوسائط" : "ارفع ملفات أو أفلتها هنا"}</strong>
            <small>صور حتى 5 م.ب · فيديو حتى 20 م.ب · PDF حتى 10 م.ب</small>
            <input type="file" multiple accept={mediaAccept} disabled={locked} onChange={event => { const files = Array.from(event.target.files ?? []); event.target.value = ""; if (files.length) onUpload(files) }} />
          </label>
          <MediaLinkForm key={resetToken} disabled={locked} onLink={onLink} />
          <p className="rp-muted">حتى {MEDIA_PER_ITEM} وسائط لكل سجل. للفيديوهات الكبيرة أضف رابطاً خارجياً. يتحقق الخادم من نوع كل ملف وحجمه.</p>
        </>
      )}
    </section>
  )
}
