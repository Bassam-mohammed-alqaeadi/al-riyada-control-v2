// Local preview preferences only; never authority for business settings or permissions.
// `home` and `tables` hold how the owner arranged what he sees: which cards of the home page and which columns of each
// table are shown and in what order. They are stored as plain identifiers so a new card or column never breaks an old
// arrangement; the screens add whatever they know that the stored list does not mention.
export const PREFERENCES_VERSION = 1
export const PREFERENCES_KEY = "riyada-preview-preferences-v1"
export type Arrangement = { order: string[]; hidden: string[] }
export type Preferences = {
 theme: "light" | "dark" | "system"
 density: "compact" | "comfortable"
 motion: "system" | "reduced"
 sidebarCollapsed: boolean
 searchHistory: boolean
 searchSuggestions: boolean
 home: Arrangement
 tables: Record<string, Arrangement>
 sideWidth: number
}
export const SIDE_WIDTH_MIN = 360
export const SIDE_WIDTH_MAX = 760
export const SIDE_WIDTH_DEFAULT = 480
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/
const MAX_ENTRIES = 24
export const defaults: Readonly<Preferences> = Object.freeze({theme:"light",density:"compact",motion:"system",sidebarCollapsed:false,searchHistory:true,searchSuggestions:true,home:Object.freeze({order:[],hidden:[]}),tables:Object.freeze({}),sideWidth:SIDE_WIDTH_DEFAULT})
function idList(value: unknown): string[] {
 if(!Array.isArray(value))return []
 const seen=new Set<string>()
 for(const entry of value){if(typeof entry==="string"&&ID.test(entry))seen.add(entry);if(seen.size>=MAX_ENTRIES)break}
 return [...seen]
}
export function normalizeArrangement(value: unknown): Arrangement {
 const v=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{}
 return {order:idList(v.order),hidden:idList(v.hidden)}
}
function normalizeTables(value: unknown): Record<string, Arrangement> {
 const result: Record<string, Arrangement> = {}
 if(!value||typeof value!=="object"||Array.isArray(value))return result
 for(const [key,entry] of Object.entries(value as Record<string,unknown>)){
  if(!ID.test(key)||Object.keys(result).length>=MAX_ENTRIES)continue
  const arrangement=normalizeArrangement(entry)
  if(arrangement.order.length||arrangement.hidden.length)result[key]=arrangement
 }
 return result
}
export function normalizeSideWidth(value: unknown): number {
 return typeof value==="number"&&Number.isFinite(value)?Math.min(SIDE_WIDTH_MAX,Math.max(SIDE_WIDTH_MIN,Math.round(value))):SIDE_WIDTH_DEFAULT
}
export function normalizePreferences(value: unknown): Preferences {
 const v = value && typeof value==="object" ? value as Record<string,unknown> : {}
 return {
 theme:v.theme==="light"||v.theme==="dark"||v.theme==="system"?v.theme:defaults.theme,
 density:v.density==="compact"||v.density==="comfortable"?v.density:defaults.density,
 motion:v.motion==="system"||v.motion==="reduced"?v.motion:defaults.motion,
 sidebarCollapsed:typeof v.sidebarCollapsed==="boolean"?v.sidebarCollapsed:defaults.sidebarCollapsed,
 searchHistory:typeof v.searchHistory==="boolean"?v.searchHistory:defaults.searchHistory,
 searchSuggestions:typeof v.searchSuggestions==="boolean"?v.searchSuggestions:defaults.searchSuggestions,
 home:normalizeArrangement(v.home),
 tables:normalizeTables(v.tables),
 sideWidth:normalizeSideWidth(v.sideWidth)
 }
}
export function decodePreferences(raw: string|null): Preferences|null {
 if(!raw)return null
 try {const data=JSON.parse(raw);return data?.version===PREFERENCES_VERSION?normalizePreferences(data.values):null}catch{return null}
}
