"use client"

// What happens to a file the owner picked before it is stored. A large photo is made smaller so pages stay fast,
// and a small preview picture is made for cards and thumbnail strips; a video gets a still picture to show before
// it plays. Nothing here can fail an upload: a file that cannot be prepared is stored exactly as it was picked.
import { fileToDataUrl } from "@/lib/file"
import { mediaKindFor, mediaLimits, type CatalogMedia, type MediaKind } from "./model"

// Only photographs are recompressed. GIF stays as it is (animation), and SVG is not an accepted upload type.
const COMPRESSIBLE = new Set(["image/jpeg", "image/png", "image/webp"])
export const THUMBNAIL_SIZE = 480
const POSTER_SIZE = 960

/** Why a file cannot be stored, or null when it can. `kinds` limits what the place accepts (the hero takes no PDF). */
export function mediaFileIssue(file: File, kinds?: MediaKind[]): string | null {
  const kind = mediaKindFor(file.type)
  if (!kind || (kinds && !kinds.includes(kind))) return "نوع الملف غير مدعوم: " + file.name
  if (file.size > mediaLimits[kind].megabytes * 1024 * 1024) return "حجم " + file.name + " يتجاوز " + mediaLimits[kind].megabytes + " م.ب."
  return null
}

export type PreparedMedia = { file: File; thumb: string | null; poster: string | null }

/** The file to store, with its preview picture and video poster when they could be made. */
export async function prepareMediaFile(file: File): Promise<PreparedMedia> {
  const kind = mediaKindFor(file.type)
  if (kind === "image") {
    const compressed = await compressImage(file)
    return { file: compressed, thumb: await thumbnailDataUrl(compressed), poster: null }
  }
  if (kind === "video") return { file, thumb: null, poster: await videoPosterDataUrl(file) }
  return { file, thumb: null, poster: null }
}

/** The media record of a prepared file that is kept in the browser preview; `order` starts at 1. */
export async function mediaFromFile(prepared: PreparedMedia, ownerId: string, order: number): Promise<CatalogMedia> {
  const { file } = prepared
  return {
    id: crypto.randomUUID(), item_id: ownerId, media_kind: mediaKindFor(file.type) ?? "document", source: "upload",
    url: await fileToDataUrl(file), mime_type: file.type, size_bytes: file.size, title: null, title_en: null, sort_order: order,
    alt: null, thumb_url: prepared.thumb, poster_url: prepared.poster,
  }
}

// The compression library is loaded only when a photo is picked, so it never weighs on the panel's first paint.
async function compressImage(file: File): Promise<File> {
  if (!COMPRESSIBLE.has(file.type) || typeof window === "undefined") return file
  try {
    const { default: imageCompression } = await import("browser-image-compression")
    const compressed = await imageCompression(file, { maxSizeMB: 1.2, maxWidthOrHeight: 1920, useWebWorker: true, initialQuality: 0.82 })
    // A copy that is not smaller is no use; the owner's original is kept.
    return compressed.size < file.size ? compressed : file
  } catch {
    return file
  }
}

function thumbnailDataUrl(file: File): Promise<string | null> {
  if (!COMPRESSIBLE.has(file.type) || typeof document === "undefined") return Promise.resolve(null)
  return new Promise(resolve => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, THUMBNAIL_SIZE / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext("2d")
      if (!context) { resolve(null); return }
      // A transparent PNG becomes a JPEG preview, so it gets a white background instead of black.
      context.fillStyle = "#fff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL("image/jpeg", 0.8))
    }
    image.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    image.src = url
  })
}

// One frame near the start of the video, drawn in the browser. A format the browser cannot decode gives no poster.
function videoPosterDataUrl(file: File): Promise<string | null> {
  if (typeof document === "undefined") return Promise.resolve(null)
  return new Promise(resolve => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    let settled = false
    const finish = (value: string | null) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      URL.revokeObjectURL(url)
      video.removeAttribute("src")
      resolve(value)
    }
    const timer = window.setTimeout(() => finish(null), 8000)
    video.muted = true
    video.playsInline = true
    video.preload = "auto"
    video.onloadeddata = () => { video.currentTime = Math.min(0.5, (Number.isFinite(video.duration) ? video.duration : 0) / 2) }
    video.onseeked = () => {
      const scale = Math.min(1, POSTER_SIZE / Math.max(video.videoWidth, video.videoHeight))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      const context = canvas.getContext("2d")
      if (!context || canvas.width < 1 || canvas.height < 1) { finish(null); return }
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      finish(canvas.toDataURL("image/jpeg", 0.8))
    }
    video.onerror = () => finish(null)
    video.src = url
  })
}
