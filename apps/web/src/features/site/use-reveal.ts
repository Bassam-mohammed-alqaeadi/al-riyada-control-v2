"use client"

// Sections below the first screen rise into place once, when they come into view. The page arrives from the server
// with every section visible; this hook hides the sections that are still below the fold and shows each one as it
// enters the screen, so nothing depends on JavaScript to be read. With less motion it does nothing at all.
import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useReducedMotion } from "./use-reduced-motion"

export function useReveal() {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  useEffect(() => {
    const main = document.getElementById("site-main")
    if (!main || reduced || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute("data-in", "true")
        observer.unobserve(entry.target)
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 })
    // A section that is already on the first screen is left as it is: it must not flash before it moves.
    const limit = window.innerHeight * 0.92
    const watch = (section: HTMLElement) => {
      if (section.hasAttribute("data-reveal") || section.hasAttribute("data-in")) return
      if (section.getBoundingClientRect().top < limit) return
      section.setAttribute("data-reveal", "")
      observer.observe(section)
    }
    const scan = (root: HTMLElement) => {
      if (root.matches(".st-section")) watch(root)
      root.querySelectorAll<HTMLElement>(".st-section").forEach(watch)
    }
    scan(main)
    // The page fills with the owner's data after it opens (the preview reads its catalog from the browser), so the
    // sections that arrive later are picked up too.
    const mutations = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node instanceof HTMLElement) scan(node)
    })
    mutations.observe(main, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutations.disconnect()
      main.querySelectorAll("[data-reveal], [data-in]").forEach(section => { section.removeAttribute("data-reveal"); section.removeAttribute("data-in") })
    }
  }, [pathname, reduced])
}
