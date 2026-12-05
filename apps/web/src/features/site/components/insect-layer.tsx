"use client"

// The insects that move slowly in the background of the hero and of the page heads the owner chose. They are
// simple drawn silhouettes on curved paths (CSS offset-path, no library). They never take a click or a key press,
// they pause while their section is off the screen, and they are not drawn at all when the visitor asked for
// less motion or when the owner switched them off.
//
// Every insect is a small element of its own that carries one small drawing, and the browser moves the element
// along the path. Each one is its own layer (see site.css), so the section behind them is not redrawn while they
// move: drawn inside one large SVG, or without a layer of their own, they made the page stall for seconds.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import type { InsectMode } from "@/features/settings/model"
import { useReducedMotion } from "../use-reduced-motion"

// Every silhouette is drawn from above, facing right, around its own centre, so the browser can turn it along the path.
const SHAPES: Record<string, ReactNode> = {
  ant: (
    <>
      <path className="st-insect-legs" d="M5 -2 L9 -10 L14 -13 M1 -2 L-1 -11 L-6 -14 M-3 -2 L-9 -8 L-15 -8 M5 2 L9 10 L14 13 M1 2 L-1 11 L-6 14 M-3 2 L-9 8 L-15 8 M14 -2 L19 -7 L21 -12 M14 2 L19 7 L21 12" />
      <ellipse cx="12" cy="0" rx="3.6" ry="3.4" />
      <ellipse cx="4" cy="0" rx="4.8" ry="2.8" />
      <ellipse cx="-8" cy="0" rx="7.4" ry="4.8" />
    </>
  ),
  fly: (
    <>
      <path className="st-insect-legs" d="M6 -3 L10 -9 L14 -10 M2 -4 L1 -11 L-3 -13 M-2 -4 L-8 -9 L-12 -8 M6 3 L10 9 L14 10 M2 4 L1 11 L-3 13 M-2 4 L-8 9 L-12 8" />
      <ellipse className="st-insect-wing" cx="-6" cy="-8" rx="9" ry="3.6" transform="rotate(-24 -6 -8)" />
      <ellipse className="st-insect-wing" cx="-6" cy="8" rx="9" ry="3.6" transform="rotate(24 -6 8)" />
      <ellipse cx="9" cy="0" rx="3" ry="3.2" />
      <ellipse cx="1" cy="0" rx="6.2" ry="4.2" />
    </>
  ),
  roach: (
    <>
      <path className="st-insect-legs" d="M8 -5 L13 -13 L19 -14 M2 -6 L1 -15 L-4 -18 M-5 -6 L-12 -12 L-18 -11 M8 5 L13 13 L19 14 M2 6 L1 15 L-4 18 M-5 6 L-12 12 L-18 11 M15 -2 C19 -6 21 -11 20 -17 M15 2 C19 6 21 11 20 17" />
      <ellipse cx="-3" cy="0" rx="13" ry="7" />
      <ellipse cx="9" cy="0" rx="5" ry="6" />
      <ellipse cx="14.5" cy="0" rx="2.4" ry="3.2" />
    </>
  ),
  mosquito: (
    <>
      <path className="st-insect-legs" d="M6 0 L11 -12 L18 -17 M2 0 L2 -14 L-3 -19 M-2 0 L-8 -11 L-15 -13 M6 0 L11 12 L18 17 M2 0 L2 14 L-3 19 M-2 0 L-8 11 L-15 13 M13 0 L22 0" />
      <ellipse className="st-insect-wing" cx="-8" cy="-6" rx="10" ry="2.6" transform="rotate(-16 -8 -6)" />
      <ellipse className="st-insect-wing" cx="-8" cy="6" rx="10" ry="2.6" transform="rotate(16 -8 6)" />
      <circle cx="10.5" cy="0" r="2.3" />
      <ellipse cx="-2" cy="0" rx="11" ry="1.9" />
    </>
  ),
  moth: (
    <>
      <path className="st-insect-legs" d="M9 -0.8 L15 -5 M9 0.8 L15 5" />
      <path d="M6 -1 C4 -12 -6 -17 -13 -13 C-15 -9 -9 -3 6 -1 Z" />
      <path d="M6 1 C4 12 -6 17 -13 13 C-15 9 -9 3 6 1 Z" />
      <path d="M0 -1 C-4 -6 -12 -8 -15 -4 C-14 -1 -7 0 0 -1 Z" />
      <path d="M0 1 C-4 6 -12 8 -15 4 C-14 1 -7 0 0 1 Z" />
      <ellipse cx="0" cy="0" rx="10" ry="2.2" />
    </>
  ),
}

// Curved paths in the 1440 × 600 plane of the section. Closed loops keep the insect on the page; open paths begin
// and end outside it, so the insect leaves and comes back instead of jumping. The plane is scaled to cover its
// section, the way a picture that fills it is scaled, so the paths keep their shape on every screen.
const PATHS = {
  trail: "M -60 520 C 180 430, 420 560, 640 470 S 980 330, 1220 430 S 1500 560, 1560 500",
  loop: "M 1050 150 C 1180 60, 1340 120, 1300 230 C 1260 340, 1080 330, 1000 250 C 940 190, 960 120, 1050 150 Z",
  crawl: "M -80 565 C 200 595, 500 545, 800 575 S 1300 600, 1540 555",
  wave: "M 1500 260 C 1250 180, 1100 340, 880 250 S 520 150, 300 260 S 60 360, -80 300",
  ring: "M 200 120 C 500 20, 950 40, 1240 140 C 1400 260, 1320 430, 1040 460 C 700 500, 380 470, 160 380 C 20 300, 40 170, 200 120 Z",
  climb: "M -60 80 C 200 60, 380 200, 620 180 S 1000 60, 1520 120",
  curl: "M 300 300 C 380 230, 500 260, 520 340 C 540 420, 420 470, 330 420 C 250 380, 240 350, 300 300 Z",
  back: "M 1520 420 C 1300 380, 1150 460, 900 420 S 500 480, -80 440",
  drop: "M 700 -60 C 640 80, 780 180, 700 300 S 620 480, 720 660",
} as const

type Flight = { id: string; shape: keyof typeof SHAPES; path: keyof typeof PATHS; seconds: number; delay: number; scale: number; opacity: number }

// Calm: five insects, one of each kind, slow. Active: the same five a little faster and four more.
const CALM: Flight[] = [
  { id: "ant", shape: "ant", path: "trail", seconds: 48, delay: -14, scale: 0.8, opacity: 0.26 },
  { id: "fly", shape: "fly", path: "loop", seconds: 34, delay: -6, scale: 0.75, opacity: 0.22 },
  { id: "roach", shape: "roach", path: "crawl", seconds: 62, delay: -30, scale: 1, opacity: 0.2 },
  { id: "mosquito", shape: "mosquito", path: "wave", seconds: 40, delay: -22, scale: 0.9, opacity: 0.22 },
  { id: "moth", shape: "moth", path: "ring", seconds: 56, delay: -9, scale: 1, opacity: 0.24 },
]
const ACTIVE: Flight[] = [
  ...CALM.map(flight => ({ ...flight, seconds: Math.round(flight.seconds * 0.6) })),
  { id: "ant-2", shape: "ant", path: "climb", seconds: 26, delay: -5, scale: 0.7, opacity: 0.26 },
  { id: "fly-2", shape: "fly", path: "curl", seconds: 20, delay: -11, scale: 0.7, opacity: 0.24 },
  { id: "roach-2", shape: "roach", path: "back", seconds: 32, delay: -17, scale: 0.9, opacity: 0.2 },
  { id: "mosquito-2", shape: "mosquito", path: "drop", seconds: 18, delay: -3, scale: 0.8, opacity: 0.24 },
]

const PLANE = { width: 1440, height: 600 } as const
const noopSubscribe = () => () => {}

/** Whether this browser can move an element along a path; it is false on the server, so nothing is drawn there. */
function useMotionPath(): boolean {
  return useSyncExternalStore(noopSubscribe, () => CSS.supports("offset-path", 'path("M 0 0 L 1 1")'), () => false)
}

export function InsectLayer({ mode }: { mode: InsectMode }) {
  const reduced = useReducedMotion()
  const supported = useMotionPath()
  const holder = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [cover, setCover] = useState(1)
  useEffect(() => {
    const node = holder.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(entries => { for (const entry of entries) setInView(entry.isIntersecting) })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  // The size of the section decides how much the plane is scaled; the observer reports it once it is laid out.
  useEffect(() => {
    const node = holder.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      const { width, height } = node.getBoundingClientRect()
      if (width > 0 && height > 0) setCover(Math.max(width / PLANE.width, height / PLANE.height))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const on = mode !== "off" && !reduced && supported
  const flights = mode === "active" ? ACTIVE : CALM
  return (
    <div ref={holder} className={"st-insects" + (inView ? "" : " st-insects--away")} data-mode={on ? mode : "off"} aria-hidden="true">
      {on && (
        <div className="st-insects-plane" style={{ transform: `translate(-50%, -50%) scale(${cover})` }}>
          {flights.map(flight => (
            <span
              key={flight.id}
              className="st-insect-flight"
              data-insect={flight.shape}
              style={{ offsetPath: `path("${PATHS[flight.path]}")`, animationDuration: flight.seconds + "s", animationDelay: flight.delay + "s", opacity: flight.opacity }}
            >
              <svg viewBox="-24 -24 48 48" width={48 * flight.scale} height={48 * flight.scale} focusable="false">{SHAPES[flight.shape]}</svg>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
