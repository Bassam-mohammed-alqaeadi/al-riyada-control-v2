"use client"

import { useSyncExternalStore } from "react"
import { previewServerSnapshot, previewSnapshot, subscribePreview, type PreviewKind, type PreviewSlice, type PreviewState } from "./preview-store"

export function usePreviewSlice(kind: PreviewKind): PreviewSlice {
  return useSyncExternalStore(subscribePreview, () => previewSnapshot()[kind], () => previewServerSnapshot()[kind])
}

export function usePreviewState(): PreviewState {
  return useSyncExternalStore(subscribePreview, previewSnapshot, previewServerSnapshot)
}
