"use client"

import { useState } from "react"
import { ArrowDown,ArrowUp,FileText,Link2,Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { ResultNotice } from "@/components/shared/result-notice"
import { MEDIA_PER_ITEM,formatBytes,mediaAccept,mediaLabels,mediaSrc,videoEmbedUrl,type CatalogMedia,type MediaKind } from "../model"
import "./catalog-workspace.css"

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
    return <img className="catalog-media-image" src={src} alt={media.title ?? "صورة السجل"} loading="lazy" />
  }
  if (media.media_kind === "video") {
    const embed = videoEmbedUrl(media.url)
    return embed
      ? <iframe className="catalog-media-frame" src={embed} title={media.title ?? "فيديو السجل"} loading="lazy" allowFullScreen referrerPolicy="no-referrer" />
      : <video className="catalog-media-video" src={src} controls preload="metadata" />
  }
  return <a className="catalog-media-file" href={src} target="_blank" rel="noreferrer noopener"><FileText size={18} aria-hidden="true" />فتح الملف</a>
}

// Remounted by resetToken after a successful link so the inputs start empty without an effect.
function MediaLinkForm({ disabled, onLink }: { disabled: boolean; onLink: (url: string, mediaKind: MediaKind, title: string) => void }) {
  const [url, setUrl] = useState("")
  const [linkKind, setLinkKind] = useState<MediaKind>("image")
  const [title, setTitle] = useState("")
  return <div className="catalog-form-grid">
    <Field label="أو رابط خارجي (https)" value={url} maxLength={500} dir="ltr" placeholder="https://" disabled={disabled} onChange={event => setUrl(event.target.value)} />
    <label className="ui-field">نوع الرابط
      <select value={linkKind} disabled={disabled} onChange={event => setLinkKind(event.target.value as MediaKind)}>
        {(Object.keys(mediaLabels) as MediaKind[]).map(kind => <option key={kind} value={kind}>{mediaLabels[kind]}</option>)}
      </select>
    </label>
    <Field label="عنوان اختياري" value={title} maxLength={160} disabled={disabled} onChange={event => setTitle(event.target.value)} />
    <div className="catalog-actions">
      <Button type="button" variant="outline" disabled={disabled || !url.trim()} onClick={() => onLink(url.trim(), linkKind, title.trim())}><Link2 size={16} />إضافة رابط</Button>
    </div>
  </div>
}

export function MediaManager({ media, loading, error, canEdit, busy, resetToken, onUpload, onLink, onMove, onRemove, onReload }: MediaManagerProps) {
  const remaining = MEDIA_PER_ITEM - media.length
  const locked = busy || remaining <= 0
  return <section className="catalog-media arc-stack" aria-label="وسائط السجل">
    <h3>الصور والفيديو والملفات</h3>
    {loading ? <p role="status">جاري تحميل الوسائط…</p>
      : error ? <div className="arc-stack"><ResultNotice tone="error" message={error} /><Button type="button" variant="outline" onClick={onReload}>إعادة المحاولة</Button></div>
      : media.length === 0 ? <p className="catalog-muted">لا توجد وسائط بعد.</p>
      : <ul className="catalog-media-list">{media.map((entry, index) => <li key={entry.id} className="catalog-media-row">
        <MediaPreview media={entry} />
        <div className="catalog-media-meta">
          <strong>{entry.title ?? mediaLabels[entry.media_kind]}</strong>
          <small>{mediaLabels[entry.media_kind]} · {entry.source === "external" ? "رابط خارجي" : formatBytes(entry.size_bytes)}</small>
        </div>
        {canEdit && <div className="catalog-actions">
          <Button type="button" size="icon" variant="outline" disabled={busy || index === 0} aria-label="تقديم" onClick={() => onMove(index, -1)}><ArrowUp size={15} /></Button>
          <Button type="button" size="icon" variant="outline" disabled={busy || index === media.length - 1} aria-label="تأخير" onClick={() => onMove(index, 1)}><ArrowDown size={15} /></Button>
          <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => onRemove(entry)}><Trash2 size={15} />حذف</Button>
        </div>}
      </li>)}</ul>}
    {canEdit && <div className="catalog-media-add arc-stack">
      <label className="ui-field">رفع ملفات (صور حتى 5 م.ب، فيديو حتى 20 م.ب، PDF حتى 10 م.ب)
        <input type="file" multiple accept={mediaAccept} disabled={locked} onChange={event => { const files = Array.from(event.target.files ?? []); event.target.value = ""; if (files.length) onUpload(files) }} />
      </label>
      <MediaLinkForm key={resetToken} disabled={locked} onLink={onLink} />
      <p className="catalog-muted">حتى {MEDIA_PER_ITEM} وسائط لكل سجل. للفيديوهات الكبيرة أضف رابطاً خارجياً. يتحقق الخادم من نوع كل ملف وحجمه.</p>
    </div>}
  </section>
}
