"use client"

// Media of the website itself: the picture or video of the home hero, and the two pictures of every before/after
// case. Each place has a reserved identifier and is kept with the service media, so it is stored, backed up and
// restored with the catalog and never shows up as an item. This module is the only place that writes these slots.
import { SITE_HERO_SLOT, siteCaseSlot } from "@/features/site/model"
import { validExternalUrl, videoEmbedUrl, type CatalogMedia, type MediaKind } from "./model"
import { mediaFileIssue, mediaFromFile, prepareMediaFile } from "./media-tools"
import { previewSnapshot, updatePreview } from "./preview-store"

export { SITE_HERO_SLOT, siteCaseSlot }

/** What a place accepts: the hero holds one picture or one video, a case holds the «before» and the «after» picture. */
export function slotRules(slot: string): { max: number; kinds: MediaKind[] } {
  return slot === SITE_HERO_SLOT ? { max: 1, kinds: ["image", "video"] } : { max: 2, kinds: ["image"] }
}

export function slotList(slot: string): CatalogMedia[] {
  return [...(previewSnapshot().service.media[slot] ?? [])].sort((first, second) => first.sort_order - second.sort_order)
}

function commit(slot: string, list: CatalogMedia[]) {
  updatePreview("service", slice => {
    const media = { ...slice.media }
    if (list.length) media[slot] = list
    else delete media[slot]
    return { ...slice, media }
  })
}

const renumbered = (list: CatalogMedia[]) => list.map((entry, index) => ({ ...entry, sort_order: index + 1 }))

// A place that holds one file takes the new file in place of the old one; a place with room left keeps what it has.
const roomFor = (slot: string, files: number) => {
  const rules = slotRules(slot)
  const current = slotList(slot)
  if (rules.max === 1) return { rules, base: [] as CatalogMedia[] }
  if (current.length + files > rules.max) throw new Error("الحد الأقصى " + rules.max + " صور لكل حالة.")
  return { rules, base: current }
}

export async function uploadSlotMedia(slot: string, files: File[]): Promise<void> {
  const { rules, base } = roomFor(slot, files.length)
  const next = [...base]
  for (const file of files) {
    const issue = mediaFileIssue(file, rules.kinds)
    if (issue) throw new Error(issue)
    const prepared = await prepareMediaFile(file)
    const sized = mediaFileIssue(prepared.file, rules.kinds)
    if (sized) throw new Error(sized)
    next.push(await mediaFromFile(prepared, slot, next.length + 1))
  }
  commit(slot, renumbered(next))
}

export function linkSlotMedia(slot: string, url: string, mediaKind: MediaKind, title: string) {
  const { rules, base } = roomFor(slot, 1)
  if (!validExternalUrl(url)) throw new Error("أدخل رابطاً خارجياً صحيحاً يبدأ بـ https:// دون اسم مستخدم أو كلمة مرور.")
  if (!rules.kinds.includes(mediaKind)) throw new Error("هذا المكان لا يقبل " + (mediaKind === "document" ? "ملفات PDF." : "الفيديو."))
  // A video service cannot play quietly behind the hero, and it cannot be paused from there.
  if (slot === SITE_HERO_SLOT && mediaKind === "video" && videoEmbedUrl(url)) throw new Error("الواجهة لا تعرض روابط يوتيوب أو فيميو في الخلفية. ارفع ملف فيديو، أو أضف رابطاً مباشراً لملف الفيديو.")
  const added: CatalogMedia = { id: crypto.randomUUID(), item_id: slot, media_kind: mediaKind, source: "external", url, mime_type: null, size_bytes: null, title: title || null, title_en: null, sort_order: base.length + 1, alt: null, thumb_url: null, poster_url: null }
  commit(slot, renumbered([...base, added]))
}

export function reorderSlotMedia(slot: string, ids: string[]) {
  const current = slotList(slot)
  const byId = new Map(current.map(entry => [entry.id, entry]))
  const ordered = ids.map(id => byId.get(id)).filter((entry): entry is CatalogMedia => !!entry)
  // A list that lost or gained an entry while it was being dragged is not applied.
  if (ordered.length !== current.length) return
  commit(slot, renumbered(ordered))
}

export function describeSlotMedia(slot: string, id: string, alt: string) {
  commit(slot, slotList(slot).map(entry => entry.id === id ? { ...entry, alt: alt || null } : entry))
}

export function removeSlotMedia(slot: string, id: string) {
  commit(slot, renumbered(slotList(slot).filter(entry => entry.id !== id)))
}

export function clearSlotMedia(slot: string) {
  commit(slot, [])
}
