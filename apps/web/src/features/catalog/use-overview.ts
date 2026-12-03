"use client"

// Dashboard figures for the catalog. In preview mode they come from the in-memory store; in the pilot they come from the first page of each catalog.
import { useEffect, useState } from "react"
import { getIdentity, IdentityError, messageFor } from "@/features/identity/api"
import type { CatalogItem, CatalogType } from "./model"
import { usePreviewState } from "./use-preview"

export type KindSummary = { total: number; types: number; items: CatalogItem[]; media: number; cover: (item: CatalogItem) => string | undefined }
export type CatalogOverview = { product: KindSummary; service: KindSummary; complete: boolean }
export type OverviewState = { state: "idle" | "loading" | "ready" | "error"; data?: CatalogOverview; error?: string; reload: () => void }

function usePreviewOverview(): CatalogOverview {
  const state = usePreviewState()
  const summary = (kind: "product" | "service"): KindSummary => ({
    total: state[kind].items.length,
    types: state[kind].types.length,
    items: state[kind].items,
    media: Object.values(state[kind].media).reduce((sum, list) => sum + list.length, 0),
    cover: item => state[kind].media[item.id]?.find(entry => entry.media_kind === "image")?.url,
  })
  return { product: summary("product"), service: summary("service"), complete: true }
}

function useRemoteOverview(enabled: boolean) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: number; data?: CatalogOverview; error?: string } | null>(null)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const kinds = ["product", "service"] as const
    Promise.all(kinds.map(async kind => {
      const [types, items] = await Promise.all([
        getIdentity<CatalogType[]>("catalog/" + kind + "/types", undefined, controller.signal),
        getIdentity<CatalogItem[]>("catalog/" + kind + "/items", 1, controller.signal, { sort: "newest" }),
      ])
      if (!Array.isArray(types.data) || !Array.isArray(items.data) || !items.meta || typeof items.meta.total !== "number" || typeof items.meta.currency_code !== "string") throw new IdentityError(502)
      const rows = items.data
      const summary: KindSummary = { total: items.meta.total, types: types.data.length, items: rows, media: rows.reduce((sum, row) => sum + (typeof row.media_count === "number" ? row.media_count : 0), 0), cover: () => undefined }
      return [kind, summary] as const
    })).then(entries => {
      if (controller.signal.aborted) return
      const data = Object.fromEntries(entries) as Record<"product" | "service", KindSummary>
      setResult({ key: attempt, data: { ...data, complete: data.product.items.length === data.product.total && data.service.items.length === data.service.total } })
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
