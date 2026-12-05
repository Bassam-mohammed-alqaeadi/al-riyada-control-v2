"use client"

// The pictures of one item: a strip that can be swiped, with arrows and thumbnails, and the full-screen viewer when
// a picture is pressed. With one picture there are no arrows and no thumbnails; with none the caller shows its own
// placeholder instead.
import { useEffect, useState, type ReactNode } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { mediaAlt, mediaSrc, mediaThumb, type CatalogMedia } from "@/features/catalog/model"
import { useReducedMotion } from "../use-reduced-motion"
import { MediaLightbox } from "./media-lightbox"

export function ItemGallery({ images, name, fallback }: { images: CatalogMedia[]; name: string; fallback: ReactNode }) {
  const [viewport, embla] = useEmblaCarousel({ direction: "rtl", align: "start", containScroll: false })
  const [selected, setSelected] = useState(0)
  const [viewer, setViewer] = useState<number | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!embla) return
    const update = () => setSelected(embla.selectedScrollSnap())
    update()
    embla.on("select", update).on("reInit", update)
    return () => { embla.off("select", update).off("reInit", update) }
  }, [embla])
  // With less motion requested the strip changes picture at once instead of sliding.
  const jump = reduced ? true : undefined
  const single = images.length === 1
  return (
    <>
    <div className="st-gallery-main">
      {images.length === 0 ? fallback : (
        <>
          <div className="st-gallery-viewport" ref={viewport}>
            <div className="st-gallery-track">
              {images.map((image, index) => (
                <button key={image.id} type="button" className="st-gallery-slide" aria-label={"تكبير الصورة " + (index + 1) + " من " + images.length} onClick={() => setViewer(index)}>
                  {/* Owner-uploaded files and external links are served as they are; no image optimizer applies. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaSrc(image)} alt={mediaAlt(image, name)} />
                </button>
              ))}
            </div>
          </div>
          {!single && (
            <>
              <button type="button" className="st-gallery-arrow st-gallery-arrow--prev" aria-label="الصورة السابقة" onClick={() => embla?.scrollPrev(jump)}><ChevronRight size={20} aria-hidden="true" /></button>
              <button type="button" className="st-gallery-arrow st-gallery-arrow--next" aria-label="الصورة التالية" onClick={() => embla?.scrollNext(jump)}><ChevronLeft size={20} aria-hidden="true" /></button>
              <span className="st-gallery-count st-num" aria-hidden="true">{selected + 1} / {images.length}</span>
            </>
          )}
        </>
      )}
    </div>
    {!single && (
      <div className="st-gallery-thumbs">
        {images.map((image, index) => (
          <button key={image.id} type="button" aria-label={"الصورة " + (index + 1)} aria-pressed={index === selected} onClick={() => embla?.scrollTo(index, jump)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaThumb(image)} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    )}
    <MediaLightbox
        open={viewer !== null}
        index={viewer ?? 0}
        slides={images.map(image => ({ src: mediaSrc(image), alt: mediaAlt(image, name), title: image.title ?? undefined }))}
        onClose={() => setViewer(null)}
      />
    </>
  )
}
