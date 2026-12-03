"use client"

import { useSyncExternalStore } from "react"
import type { BusinessState } from "./model"
import { businessServerSnapshot, businessSnapshot, subscribeBusiness } from "./preview-store"

export function useBusiness(): BusinessState {
  return useSyncExternalStore(subscribeBusiness, businessSnapshot, businessServerSnapshot)
}
