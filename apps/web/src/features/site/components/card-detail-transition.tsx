"use client"

// The detail half of the card -> detail transition: when the visitor arrived from a card through the View
// Transitions API, the detail page's picture and title carry the same transition names as the card, so the
// picture and the title visibly carry over. On any other arrival (a fresh load, a link without a card, a
// browser without the API) there are no names and the page simply arrives with its own 300ms fade and rise.
import { useEffect, useState } from "react"
import { DETAIL_TRANSITION_KEY, itemTransitionName } from "../use-reveal"

/** The transition names of the detail page, or null when this visit did not start on a card. */
export function useDetailTransition(itemId: string): { image: string; title: string } | null {
  const [names] = useState(() => {
    try {
      return sessionStorage.getItem(DETAIL_TRANSITION_KEY) === itemId
        ? { image: itemTransitionName(itemId, "image"), title: itemTransitionName(itemId, "title") }
        : null
    } catch {
      return null
    }
  })
  useEffect(() => () => {
    try {
      if (sessionStorage.getItem(DETAIL_TRANSITION_KEY) === itemId) sessionStorage.removeItem(DETAIL_TRANSITION_KEY)
    } catch { /* private mode: the key simply stays until the next transition clears it */ }
  }, [itemId])
  return names
}
