"use client"

// Keeps the preview catalog and sales data in this browser (IndexedDB) so what the owner enters survives a reload
// until the server owns it. Nothing is sent anywhere; the data stays on this device and can be exported or removed
// from the panel.
import { useEffect, useSyncExternalStore } from "react"
import { readLocal, removeLocal, writeLocal } from "@/lib/local-db"
import { previewIsEmpty, previewSnapshot, replacePreview, sanitizePreviewState, subscribePreview } from "@/features/catalog/preview-store"
import { businessSnapshot, replaceBusiness, sanitizeBusinessState, subscribeBusiness } from "@/features/business/preview-store"
import { businessIsEmpty } from "@/features/business/model"

const CATALOG_KEY = "catalog-v1"
const BUSINESS_KEY = "business-v1"
const PROBE_KEY = "probe"

export type SaveState = "loading" | "saved" | "saving" | "failed"
let saveState: SaveState = "loading"
const listeners = new Set<() => void>()

function setSaveState(next: SaveState) {
  if (saveState === next) return
  saveState = next
  for (const listener of listeners) listener()
}

function subscribeSave(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Whether what the owner enters is being stored in this browser. */
export function usePreviewSaveState(): SaveState {
  return useSyncExternalStore(subscribeSave, () => saveState, () => "loading" as SaveState)
}

let ready = false

function setReady() {
  if (ready) return
  ready = true
  for (const listener of listeners) listener()
}

/** True once what was stored in this browser has been loaded, so a screen can start from it. */
export function usePreviewReady(): boolean {
  return useSyncExternalStore(subscribeSave, () => ready, () => false)
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()

function schedule(key: string, value: unknown) {
  setSaveState("saving")
  const pending = timers.get(key)
  if (pending) clearTimeout(pending)
  timers.set(key, setTimeout(() => {
    timers.delete(key)
    void writeLocal(key, value).then(saved => setSaveState(saved ? "saved" : "failed"))
  }, 400))
}

let started = false
// True while the stored copy is put into the store; that is not a new entry, so it is not stored again.
let applying = false

async function start() {
  // A screen that waits for the stored data is released after four seconds even if the browser never answers.
  setTimeout(setReady, 4000)
  // Changes are watched from the first moment, so what is entered before the stored copy was read is stored too.
  let lastCatalog = previewSnapshot()
  let lastBusiness = businessSnapshot()
  subscribePreview(() => {
    const next = previewSnapshot()
    if (applying || next === lastCatalog) return
    lastCatalog = next
    schedule(CATALOG_KEY, next)
  })
  subscribeBusiness(() => {
    const next = businessSnapshot()
    if (applying || next === lastBusiness) return
    lastBusiness = next
    schedule(BUSINESS_KEY, next)
  })
  const [catalog, business] = await Promise.all([readLocal<unknown>(CATALOG_KEY), readLocal<unknown>(BUSINESS_KEY)])
  // An empty tab takes what was stored; a tab that already has data keeps it and overwrites the store.
  applying = true
  try {
    if (catalog !== null && previewIsEmpty()) {
      const clean = sanitizePreviewState(catalog)
      if (clean) replacePreview(clean)
    }
    if (business !== null && businessIsEmpty(businessSnapshot())) {
      const clean = sanitizeBusinessState(business)
      if (clean) replaceBusiness(clean)
    }
  } finally {
    applying = false
    lastCatalog = previewSnapshot()
    lastBusiness = businessSnapshot()
  }
  // A browser that refuses storage (private mode, blocked storage) is reported before anything is entered.
  const available = await writeLocal(PROBE_KEY, Date.now())
  if (available) await removeLocal(PROBE_KEY)
  setSaveState(available ? "saved" : "failed")
  setReady()
}

/** Loads what was stored in this browser once and stores every later change. Mounted once per page. */
export function usePreviewPersistence(enabled = true) {
  useEffect(() => {
    if (!enabled || started) return
    started = true
    void start()
  }, [enabled])
}
