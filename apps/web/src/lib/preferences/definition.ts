// Local preview preferences only; never authority for business settings or permissions.
export const PREFERENCES_VERSION = 1
export const PREFERENCES_KEY = "riyada-preview-preferences-v1"
export type Preferences = {
 theme: "light" | "dark" | "system"
 density: "compact" | "comfortable"
 motion: "system" | "reduced"
 sidebarCollapsed: boolean
 searchHistory: boolean
 searchSuggestions: boolean
}
export const defaults: Readonly<Preferences> = Object.freeze({theme:"light",density:"compact",motion:"system",sidebarCollapsed:false,searchHistory:true,searchSuggestions:true})
export function normalizePreferences(value: unknown): Preferences {
 const v = value && typeof value==="object" ? value as Record<string,unknown> : {}
 return {
 theme:v.theme==="light"||v.theme==="dark"||v.theme==="system"?v.theme:defaults.theme,
 density:v.density==="compact"||v.density==="comfortable"?v.density:defaults.density,
 motion:v.motion==="system"||v.motion==="reduced"?v.motion:defaults.motion,
 sidebarCollapsed:typeof v.sidebarCollapsed==="boolean"?v.sidebarCollapsed:defaults.sidebarCollapsed,
 searchHistory:typeof v.searchHistory==="boolean"?v.searchHistory:defaults.searchHistory,
 searchSuggestions:typeof v.searchSuggestions==="boolean"?v.searchSuggestions:defaults.searchSuggestions
 }
}
export function decodePreferences(raw: string|null): Preferences|null {
 if(!raw)return null
 try {const data=JSON.parse(raw);return data?.version===PREFERENCES_VERSION?normalizePreferences(data.values):null}catch{return null}
}
