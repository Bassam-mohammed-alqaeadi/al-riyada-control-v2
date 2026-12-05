"use client"

// Categories for a catalog kind. In the design preview they come from the panel settings; in the local pilot they are
// the definitions stored in the pilot database, which the settings screen shows read-only until the contract is revised.
import { useEffect, useState } from "react"
import { getIdentity, messageFor } from "@/features/identity/api"
import type { Category } from "@/features/settings/model"
import { useSettings } from "@/features/settings/store"
import type { CatalogKind, CatalogType } from "./model"

export type CategorySource = { categories: Category[]; loading: boolean; error?: string }

function usePilotCategories(kind: CatalogKind, refresh: number, enabled: boolean): CategorySource {
  const [result, setResult] = useState<{ key: string; categories?: Category[]; error?: string } | null>(null)
  const key = kind + ":" + refresh
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getIdentity<CatalogType[]>("catalog/" + kind + "/types", undefined, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!Array.isArray(data)) { setResult({ key, error: "استجابة غير متوقعة من الخادم." }); return }
      setResult({ key, categories: data.map(type => ({ id: type.id, key: type.key, name: type.name, description: "", fields: type.fields, demo: false })) })
    }).catch(error => { if (!controller.signal.aborted) setResult({ key, error: messageFor(error) }) })
    return () => controller.abort()
  }, [kind, key, enabled])
  // Loading is derived from the last resolved response, so no state is set synchronously inside the effect.
  const resolved = result?.key === key ? result : null
  return { categories: resolved?.categories ?? [], loading: enabled && !resolved, error: resolved?.error }
}

export function useCategories(kind: CatalogKind, pilot: boolean, refresh = 0): CategorySource {
  const settings = useSettings()
  const remote = usePilotCategories(kind, refresh, pilot)
  if (!pilot) return { categories: settings.categories[kind], loading: false }
  return remote
}
