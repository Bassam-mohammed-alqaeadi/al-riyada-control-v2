// Only capabilities backed by real API routes are exposed in the connected panel.
import type { IdentityProfile } from "@/features/identity/api"

export function liveAdminAccess(profile: IdentityProfile, section: string): boolean {
  if (profile.must_change_password) return false
  if (section === "home") return true
  if (section === "catalog") return profile.permissions.includes("catalog.read")
  if (section === "sales") return profile.permissions.includes("requests.read")
  return false
}

export function liveAdminSections(profile: IdentityProfile): string[] {
  return ["catalog", "sales"].filter(section => liveAdminAccess(profile, section))
}
