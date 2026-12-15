"use client"

// Whether an element has come close to the viewport. It is false on the server and until the browser answers, so
// the first paint never depends on it; components use it to hold back heavy parts that sit below the fold.
import { useCallback, useRef, useSyncExternalStore } from "react"

// What the browser has already seen; an element stays «near» once it has been, so the observer can stop.
const seen = new WeakMap<Element, boolean>()

export function useNearViewport<T extends HTMLElement>(margin = "240px") {
  const ref = useRef<T>(null)
  const subscribe = useCallback((onChange: () => void) => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === "undefined") return () => {}
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      seen.set(node, true)
      observer.disconnect()
      onChange()
    }, { rootMargin: margin })
    observer.observe(node)
    return () => observer.disconnect()
  }, [margin])
  const near = useSyncExternalStore(subscribe, () => ref.current ? seen.get(ref.current) ?? false : false, () => false)
  return [ref, near] as const
}
