"use client"

// A marker that slides to the active item of the navigation list, a segmented control or a tab bar. The hook measures
// the active element and moves one element behind the items with CSS variables; it keeps nothing in React state, so
// moving the marker never re-renders the list. The first placement happens without a transition, so the marker does
// not fly in from the corner when a page opens.
//
// The marker is created by the hook, so a control only has to give it its element and the value that selects the
// active item:  const ref = useIndicator<HTMLDivElement>('[aria-pressed="true"]', value)
import { useEffect, useRef, type RefObject } from "react"

const MARKERS = [".rp-nav-indicator", ".rp-seg-indicator", ".rp-tabs-indicator"]

export function useIndicator<T extends HTMLElement>(activeSelector: string, key: string): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let frame = 0
    let first = true
    let observer: ResizeObserver | null = null
    let disposed = false
    let marker = MARKERS.map(selector => root.querySelector<HTMLElement>(":scope > " + selector)).find(Boolean)
    if (!marker) {
      marker = document.createElement("span")
      marker.setAttribute("aria-hidden", "true")
      marker.className = root.classList.contains("rp-nav") ? "rp-nav-indicator" : root.classList.contains("rp-tabs") ? "rp-tabs-indicator" : "rp-seg-indicator"
      root.prepend(marker)
    }
    const place = () => {
      if (disposed) return
      const target = root.querySelector<HTMLElement>(activeSelector)
      observer?.disconnect()
      if (!target || target.offsetParent === null) { root.removeAttribute("data-ready"); return }
      root.style.setProperty("--rp-ind-x", target.offsetLeft + "px")
      root.style.setProperty("--rp-ind-y", target.offsetTop + "px")
      root.style.setProperty("--rp-ind-w", target.offsetWidth + "px")
      root.style.setProperty("--rp-ind-h", target.offsetHeight + "px")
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
  }, [activeSelector, key])
  return ref
}
