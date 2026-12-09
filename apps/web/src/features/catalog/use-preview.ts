"use client"

import { useSyncExternalStore } from "react"
import type { CatalogKind } from "./model"
import { previewServerSnapshot, previewSnapshot, subscribePreview, type PreviewSlice, type PreviewState } from "./preview-store"

export function usePreviewSlice(kind: CatalogKind): PreviewSlice {
  return useSyncExternalStore(subscribePreview, () => previewSnapshot()[kind], () => previewServerSnapshot()[kind])
}

export function usePreviewState(): PreviewState {
  return useSyncExternalStore(subscribePreview, previewSnapshot, previewServerSnapshot)
}
