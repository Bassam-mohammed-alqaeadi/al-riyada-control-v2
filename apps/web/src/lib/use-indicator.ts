"use client"

// A marker that slides to the active item of a navigation list, a segmented control or a tab bar. The hook measures
// the active element and moves one element behind the items with CSS variables; it keeps nothing in React state, so
// moving the marker never re-renders the list. The first placement happens without a transition, so the marker does
// not fly in from the corner when a page opens.
//
// The marker is created by the hook, so a control only has to give it its element and the value that selects the
// active item:  const ref = useIndicator<HTMLDivElement>('[aria-pressed="true"]', value)
// The panel's three controls keep their own marker classes; the public website passes its own class and variable
// prefix:  useIndicator<HTMLElement>('[aria-current="page"]', current, { marker: "st-nav-indicator", prefix: "st" })
import { useEffect, useRef, type RefObject } from "react"

const PANEL_MARKERS: Record<string, string> = { "rp-nav": "rp-nav-indicator", "rp-tabs": "rp-tabs-indicator", "rp-seg": "rp-seg-indicator" }
const PANEL_PREFIX = "rp"

export type IndicatorOptions = { marker?: string; prefix?: string }

export function useIndicator<T extends HTMLElement>(activeSelector: string, key: string, options?: IndicatorOptions): RefObject<T | null> {
  const ref = useRef<T>(null)
  const markerClass = options?.marker
  const prefix = options?.prefix ?? PANEL_PREFIX
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let frame = 0
    let first = true
    let observer: ResizeObserver | null = null
    let disposed = false
    const className = markerClass ?? PANEL_MARKERS[Object.keys(PANEL_MARKERS).find(name => root.classList.contains(name)) ?? ""] ?? "rp-seg-indicator"
    let marker = root.querySelector<HTMLElement>(":scope > ." + className)
    if (!marker) {
      marker = document.createElement("span")
      marker.setAttribute("aria-hidden", "true")
      marker.className = className
      root.prepend(marker)
    }
    const place = () => {
      if (disposed) return
      const target = root.querySelector<HTMLElement>(activeSelector)
      observer?.disconnect()
      if (!target || target.offsetParent === null) { root.removeAttribute("data-ready"); return }
      root.style.setProperty("--" + prefix + "-ind-x", target.offsetLeft + "px")
      root.style.setProperty("--" + prefix + "-ind-y", target.offsetTop + "px")
      root.style.setProperty("--" + prefix + "-ind-w", target.offsetWidth + "px")
      root.style.setProperty("--" + prefix + "-ind-h", target.offsetHeight + "px")
      if (first) { first = false; root.setAttribute("data-instant", "true") }
      root.setAttribute("data-ready", "true")
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute("data-instant")))
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(place)
        observer.observe(root)
        observer.observe(target)
      }
    }
    place()
    // The locally hosted font changes the size of the items once it is in; the marker follows.
    void document.fonts?.ready.then(place)
    window.addEventListener("resize", place)
    return () => { disposed = true; observer?.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("resize", place) }
  }, [activeSelector, key, markerClass, prefix])
  return ref
}
