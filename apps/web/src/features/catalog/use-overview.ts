"use client"

// Figures for the home page. In preview mode they come from the in-memory store; in the pilot they come from the
// first page of each catalog, and the result says whether every item is included.
import { useEffect, useState } from "react"
import { getIdentity, IdentityError, messageFor } from "@/features/identity/api"
import type { CatalogItem, CatalogKind } from "./model"
import { usePreviewState } from "./use-preview"

export type KindSummary = { total: number; items: CatalogItem[]; media: number; cover: (item: CatalogItem) => string | undefined }
export type CatalogOverview = { product: KindSummary; service: KindSummary; bundle: KindSummary; complete: boolean }
export type OverviewState = { state: "idle" | "loading" | "ready" | "error"; data?: CatalogOverview; error?: string; reload: () => void }
const KINDS: CatalogKind[] = ["product", "service", "bundle"]

function usePreviewOverview(): CatalogOverview {
  const state = usePreviewState()
  const summary = (kind: CatalogKind): KindSummary => ({
    total: state[kind].items.length,
    items: state[kind].items,
    media: Object.values(state[kind].media).reduce((sum, list) => sum + list.length, 0),
    cover: item => state[kind].media[item.id]?.find(entry => entry.media_kind === "image")?.url,
  })
  return { product: summary("product"), service: summary("service"), bundle: summary("bundle"), complete: true }
}

function useRemoteOverview(enabled: boolean) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: number; data?: CatalogOverview; error?: string } | null>(null)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    Promise.all(KINDS.map(async kind => {
      const items = await getIdentity<CatalogItem[]>("catalog/" + kind + "/items", 1, controller.signal, { sort: "newest" })
      if (!Array.isArray(items.data) || !items.meta || typeof items.meta.total !== "number" || typeof items.meta.currency_code !== "string") throw new IdentityError(502)
      const rows = items.data
      const summary: KindSummary = { total: items.meta.total, items: rows, media: rows.reduce((sum, row) => sum + (typeof row.media_count === "number" ? row.media_count : 0), 0), cover: () => undefined }
      return [kind, summary] as const
    })).then(entries => {
      if (controller.signal.aborted) return
      const data = Object.fromEntries(entries) as Record<CatalogKind, KindSummary>
      setResult({ key: attempt, data: { ...data, complete: KINDS.every(kind => data[kind].items.length === data[kind].total) } })
    }).catch(error => { if (!controller.signal.aborted) setResult({ key: attempt, error: messageFor(error) }) })
    return () => controller.abort()
  }, [enabled, attempt])
  // Loading is derived from the last resolved response, so no state is set synchronously inside the effect.
  const resolved = result?.key === attempt ? result : null
  return { data: resolved?.data, error: resolved?.error, loading: enabled && !resolved, reload: () => setAttempt(value => value + 1) }
}

export function useCatalogOverview(pilot: boolean, allowed: boolean): OverviewState {
  const preview = usePreviewOverview()
  const remote = useRemoteOverview(pilot && allowed)
  if (!pilot) return { state: "ready", data: preview, reload: () => {} }
  if (!allowed) return { state: "idle", reload: () => {} }
  if (remote.error) return { state: "error", error: remote.error, reload: remote.reload }
  if (remote.data) return { state: "ready", data: remote.data, reload: remote.reload }
  return { state: "loading", reload: remote.reload }
}
