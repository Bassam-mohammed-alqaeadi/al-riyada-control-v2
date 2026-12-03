// Development-only navigation history. Store allowlisted route IDs, never arbitrary queries or business data.
export const RECENT_SEARCH_KEY = "riyada-preview-recent-routes-v1"
export const RECENT_SEARCH_LIMIT = 8
export function sanitizeRecentRoutes(value: unknown, allowed: readonly string[]): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === "string" && allowed.includes(item)))].slice(0, RECENT_SEARCH_LIMIT)
}
export function rememberRoute(history: readonly string[], route: string, allowed: readonly string[]) {
  return sanitizeRecentRoutes([route, ...history], allowed)
}
