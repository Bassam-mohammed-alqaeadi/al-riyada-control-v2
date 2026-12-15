"use client"

// The picture or video the owner put behind the home hero. A video starts by itself without sound and can be
// paused; when the visitor asked for less motion it stays on its first frame until it is started.
import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { mediaAlt, mediaSrc, videoPoster, type CatalogMedia } from "@/features/catalog/model"

export function HeroMedia({ media, label }: { media: CatalogMedia; label: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const element = video.current
    if (!element) return
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => { if (query.matches) { element.pause(); setPaused(true) } }
    apply()
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [])
  if (media.media_kind !== "video") {
    // The owner's description is the alternative text; without one the picture is decoration behind the text.
    return (
      <div className="st-hero-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaSrc(media)} alt={mediaAlt(media, "")} fetchPriority="high" decoding="async" />
      </div>
    )
  }
  return (
    <div className="st-hero-media">
      <video ref={video} src={mediaSrc(media)} poster={videoPoster(media) ?? undefined} autoPlay muted loop playsInline preload="metadata" aria-label={mediaAlt(media, label)} />
      <button
        type="button"
        className="st-hero-pause"
        aria-label={paused ? "تشغيل فيديو الواجهة" : "إيقاف فيديو الواجهة مؤقتاً"}
        onClick={() => {
          const element = video.current
          if (!element) return
          if (element.paused) { void element.play(); setPaused(false) } else { element.pause(); setPaused(true) }
        }}
      >
        {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
