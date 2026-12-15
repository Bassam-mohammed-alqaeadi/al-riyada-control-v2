"use client"

// The owner's reviews as a slider: one review at a time, with arrows, dots and a pause button. It moves by itself
// only when the visitor allows motion, and it stops while the pointer or the keyboard focus is inside it.
import { useEffect, useState } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react"
import type { WebsiteReview } from "@/features/settings/model"
import { useReducedMotion } from "../use-reduced-motion"

const INTERVAL = 7000

export function ReviewsCarousel({ reviews }: { reviews: WebsiteReview[] }) {
  const reduced = useReducedMotion()
  const [emblaRef, embla] = useEmblaCarousel({ direction: "rtl", loop: true, align: "center", containScroll: false })
  const [selected, setSelected] = useState(0)
  const [snaps, setSnaps] = useState<number[]>([])
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (!embla) return
    const sync = () => { setSnaps(embla.scrollSnapList()); setSelected(embla.selectedScrollSnap()) }
    sync()
    embla.on("select", sync).on("reInit", sync)
    return () => { embla.off("select", sync).off("reInit", sync) }
  }, [embla])
  useEffect(() => {
    if (!embla || reduced || !playing || held) return
    const timer = setInterval(() => embla.scrollNext(), INTERVAL)
    return () => clearInterval(timer)
  }, [embla, reduced, playing, held])
  const step = (next: number) => { if (reduced) embla?.scrollTo(next, true); else embla?.scrollTo(next) }
  return (
    <div
      className="st-revs"
      role="region"
      aria-roledescription="carousel"
      aria-label="تقييمات العملاء"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") { event.preventDefault(); embla?.scrollNext() }
        if (event.key === "ArrowRight") { event.preventDefault(); embla?.scrollPrev() }
      }}
    >
      <div className="st-revs-viewport" ref={emblaRef}>
        <div className="st-revs-track">
          {reviews.map((review, index) => (
            <div key={review.id} className="st-revs-slide" role="group" aria-roledescription="slide" aria-label={"تقييم " + (index + 1) + " من " + reviews.length}>
              <article className="st-card st-review">
                <div className="st-stars" aria-label={"تقييم " + review.rating + " من 5"}>{[1, 2, 3, 4, 5].map(value => <Star key={value} size={17} aria-hidden="true" data-on={value <= review.rating ? "true" : "false"} />)}</div>
                <p>«{review.text}»</p>
                <footer><strong>{review.name}</strong>{review.area && <small>{review.area}</small>}</footer>
              </article>
            </div>
          ))}
        </div>
      </div>
      <div className="st-revs-controls">
        <button type="button" className="st-revs-arrow" aria-label="التقييم السابق" onClick={() => embla?.scrollPrev()}><ChevronRight size={20} aria-hidden="true" /></button>
        <div className="st-revs-dots">
          {snaps.map((_, index) => (
            <button key={index} type="button" aria-label={"الانتقال إلى التقييم " + (index + 1)} aria-current={selected === index ? "true" : undefined} onClick={() => step(index)} />
          ))}
        </div>
        <button type="button" className="st-revs-arrow" aria-label="التقييم التالي" onClick={() => embla?.scrollNext()}><ChevronLeft size={20} aria-hidden="true" /></button>
        {!reduced && (
          <button type="button" className="st-revs-arrow st-revs-pause" aria-label={playing ? "إيقاف العرض التلقائي" : "تشغيل العرض التلقائي"} aria-pressed={!playing} onClick={() => setPlaying(current => !current)}>
            {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  )
}
