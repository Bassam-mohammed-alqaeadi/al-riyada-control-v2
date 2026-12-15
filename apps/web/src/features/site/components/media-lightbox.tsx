"use client"

// The full-screen picture viewer of the website: the item gallery and the before/after cases open it. The pictures
// are the owner's own files or links, so they are passed to the viewer as they are.
import Lightbox from "yet-another-react-lightbox"
import Captions from "yet-another-react-lightbox/plugins/captions"
import Counter from "yet-another-react-lightbox/plugins/counter"
import Zoom from "yet-another-react-lightbox/plugins/zoom"
import "yet-another-react-lightbox/styles.css"
import "yet-another-react-lightbox/plugins/captions.css"
import "yet-another-react-lightbox/plugins/counter.css"

export type LightboxSlide = { src: string; alt: string; title?: string }

export function MediaLightbox({ open, index, slides, onClose }: { open: boolean; index: number; slides: LightboxSlide[]; onClose: () => void }) {
  // Nothing is rendered while it is closed, so the viewer never weighs on a page that does not use it.
  if (!open || slides.length === 0) return null
  return (
    <Lightbox
      open={open}
      index={Math.min(index, slides.length - 1)}
      close={onClose}
      slides={slides}
      plugins={[Counter, Captions, Zoom]}
      carousel={{ finite: slides.length <= 1 }}
      labels={{ Previous: "الصورة السابقة", Next: "الصورة التالية", Close: "إغلاق", "Zoom in": "تكبير", "Zoom out": "تصغير" }}
      styles={{ container: { backgroundColor: "rgba(8, 10, 34, .94)" } }}
    />
  )
}
