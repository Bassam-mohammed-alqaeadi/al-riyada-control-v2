"use client"

// Sections below the first screen rise into place once, when they come into view. The page arrives from the server
// with every section visible; this hook hides the sections that are still below the fold and shows each one as it
// enters the screen, so nothing depends on JavaScript to be read. With less motion it does nothing at all.
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useReducedMotion } from "./use-reduced-motion"

export function useReveal() {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  useCardDetailTransition()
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

// ---------- UI-ROUND motion (Track 2): card -> detail ----------
// The names a card's picture and title carry into the detail page. One item owns one pair of names, so the
// picture and the title of the tapped card are the ones that morph, and nothing else on the page moves.
export const DETAIL_TRANSITION_KEY = "st-vt-item"

/** The view-transition name for one item's picture or title. Pure: unit-tested in tests/foundation.test.mjs. */
export function itemTransitionName(itemId: string, part: "image" | "title"): string {
  return "item-" + part + "-" + itemId
}

/** Motion is off when the device asks for less motion or the panel setting says reduced. Pure: unit-tested. */
export function motionReduced(input: { deviceReduced: boolean; setting: "system" | "reduced" }): boolean {
  return input.deviceReduced || input.setting === "reduced"
}

/** A card -> detail transition runs only where the API exists and motion is on. Pure: unit-tested. */
export function viewTransitionAllowed(input: { supported: boolean; reducedMotion: boolean }): boolean {
  return input.supported && !input.reducedMotion
}

/**
 * Carries a tapped service/item card into its detail page. When the visitor taps a card (a grid card or a list
 * row), the card's picture and title keep their transition names and the navigation runs inside
 * document.startViewTransition, so the picture and the title visibly carry into the detail page, which names
 * its own picture and title the same way (see card-detail-transition.tsx). Anything else — no API, less
 * motion, a link that is not a card, a modified click — navigates exactly as before, and the detail page
 * still arrives with its own 300ms fade and rise. Navigation is never blocked: a failure inside the
 * transition falls back to a normal client navigation, and a failure there to a full load of the address.
 */
export function useCardDetailTransition() {
  const router = useRouter()
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!viewTransitionAllowed({ supported: typeof document.startViewTransition === "function", reducedMotion: reduced })) return
    const onClick = (event: MouseEvent) => {
      // A modified click opens elsewhere; it is not this transition's to carry.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (!(event.target instanceof Element)) return
      const link = event.target.closest("a[href^=\"/item/\"]")
      if (!(link instanceof HTMLAnchorElement)) return
      // Only a card carries a picture: a bare name in a category list navigates as before.
      const card = link.closest("article.st-item, article.st-row")
      if (!card) return
      const href = link.getAttribute("href") ?? ""
      const id = href.slice("/item/".length)
      if (!id || id.includes("/") || id.includes("?") || id.includes("#")) return
      const media = card.querySelector<HTMLElement>(".st-item-media, .st-row-media")
      const title = card.querySelector<HTMLElement>("h3 a")
      if (!media || !title) return
      // Link stops here (it returns early on a prevented click), so this push is the only navigation.
      event.preventDefault()
      const root = document.documentElement
      media.style.viewTransitionName = itemTransitionName(id, "image")
      title.style.viewTransitionName = itemTransitionName(id, "title")
      try { sessionStorage.setItem(DETAIL_TRANSITION_KEY, id) } catch { /* private mode: the detail page falls back to its fade */ }
      root.setAttribute("data-vt", "true")
      const clear = () => {
        root.removeAttribute("data-vt")
        // The page that arrived through the transition keeps its entrance off, so it never fades in twice.
        document.getElementById("site-main")?.setAttribute("data-vt-done", "true")
        media.style.viewTransitionName = ""
        title.style.viewTransitionName = ""
        try { sessionStorage.removeItem(DETAIL_TRANSITION_KEY) } catch { /* the key simply stays until the next transition clears it */ }
      }
      try {
        const transition = document.startViewTransition(() => { router.push(href) })
        transition.finished.then(clear, clear)
      } catch {
        clear()
        try { router.push(href) } catch { window.location.assign(href) }
      }
    }
    // Capture runs before the link's own handler, so the prevented click is the only navigation.
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [router, reduced])
}
