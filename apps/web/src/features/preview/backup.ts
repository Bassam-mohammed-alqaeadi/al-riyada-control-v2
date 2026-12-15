"use client"

// A backup of everything the owner entered in the design preview: settings, team, catalog, sales and the activity
// log, in one JSON file. Restoring replaces what is in this browser; the file is validated before anything is applied.
import { datedName, downloadFile } from "@/lib/download"
import { getSettings, mutateSettings } from "@/features/settings/store"
import { normalizeSettings, type PanelSettings } from "@/features/settings/model"
import { mutateTeam, teamSnapshot } from "@/features/team/store"
import { normalizeTeam, type TeamState } from "@/features/team/model"
import { previewSnapshot, replacePreview, sanitizePreviewState, type PreviewState } from "@/features/catalog/preview-store"
import { businessSnapshot, replaceBusiness, sanitizeBusinessState } from "@/features/business/preview-store"
import type { BusinessState } from "@/features/business/model"
import { activitySnapshot, replaceActivity } from "@/features/activity/store"
import { normalizeActivity, type ActivityState } from "@/features/activity/model"

export const BACKUP_FORMAT = "riyada-preview-backup"
export const BACKUP_VERSION = 1
export const MAX_BACKUP_BYTES = 80 * 1024 * 1024

export type Backup = {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exported_at: string
  settings: PanelSettings
  team: TeamState
  catalog: PreviewState
  business: BusinessState
  activity: ActivityState
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

export function buildBackup(): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: new Date().toISOString(),
    settings: getSettings(),
    team: teamSnapshot(),
    catalog: previewSnapshot(),
    business: businessSnapshot(),
    activity: activitySnapshot(),
  }
}

export function exportBackup() {
  downloadFile(datedName("riyada-backup", "json"), JSON.stringify(buildBackup()), "application/json;charset=utf-8")
}

/** A valid backup, or null when the text is not a backup this version can read. Invalid records inside are dropped. */
export function parseBackup(text: string): Backup | null {
  let parsed: unknown
  try { parsed = JSON.parse(text) } catch { return null }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION) return null
  if (!isRecord(parsed.settings) || !isRecord(parsed.team)) return null
  const catalog = sanitizePreviewState(parsed.catalog)
  const business = sanitizeBusinessState(parsed.business)
  if (!catalog || !business) return null
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: typeof parsed.exported_at === "string" ? parsed.exported_at : "",
    settings: normalizeSettings(parsed.settings),
    team: normalizeTeam(parsed.team),
    catalog,
    business,
    activity: normalizeActivity(parsed.activity),
  }
}

export async function readBackupFile(file: File): Promise<Backup | null> {
  if (file.size > MAX_BACKUP_BYTES) return null
  try { return parseBackup(await file.text()) } catch { return null }
}

/** Replaces everything in this browser with the backup. */
export function applyBackup(backup: Backup) {
  mutateSettings(() => backup.settings)
  mutateTeam(() => backup.team)
  replacePreview(backup.catalog)
  replaceBusiness(backup.business)
  replaceActivity(backup.activity)
}

export function backupCounts(backup: Backup) {
  const kinds = Object.values(backup.catalog)
  return {
    items: kinds.reduce((sum, slice) => sum + slice.items.length, 0),
    media: kinds.reduce((sum, slice) => sum + Object.values(slice.media).reduce((inner, list) => inner + list.length, 0), 0),
    customers: backup.business.customers.length,
    requests: backup.business.requests.length,
    quotes: backup.business.quotes.length,
    members: backup.team.members.length,
    activity: backup.activity.entries.length,
  }
}
