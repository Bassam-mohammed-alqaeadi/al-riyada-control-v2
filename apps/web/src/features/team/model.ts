// Team and permissions as the owner thinks about them: people, and what each person may do in each section.
// The owner always has full access. In the design preview this is local data; the backend will enforce it later.
import type { SectionId } from "@/features/settings/model"

export const TEAM_VERSION = 1
export const TEAM_KEY = "riyada-panel-team-v1"

export type AccessLevel = "none" | "view" | "edit"
export type PermissionSection = "sales" | "customers" | "catalog" | "website" | "team" | "operations" | "settings"
export type TeamMember = { id: string; name: string; title: string; phone: string; email: string; active: boolean; access: Record<PermissionSection, AccessLevel> }
export type TeamState = { version: typeof TEAM_VERSION; members: TeamMember[]; viewer: string | null }

export const PERMISSION_SECTIONS: PermissionSection[] = ["sales", "customers", "catalog", "website", "team", "operations", "settings"]
export const ACCESS_LEVELS: AccessLevel[] = ["none", "view", "edit"]
export const permissionLabels: Record<PermissionSection, string> = { sales: "المبيعات", customers: "العملاء", catalog: "الكتالوج", website: "الموقع الإلكتروني", team: "الفريق", operations: "العمليات", settings: "الإعدادات" }
export const accessLabels: Record<AccessLevel, string> = { none: "بدون صلاحية", view: "عرض فقط", edit: "عرض وتعديل" }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max ? value : ""

export function defaultTeam(): TeamState {
  return { version: TEAM_VERSION, members: [], viewer: null }
}

export function normalizeTeam(value: unknown): TeamState {
  if (!isRecord(value) || value.version !== TEAM_VERSION || !Array.isArray(value.members) || value.members.length > 200) return defaultTeam()
  const members: TeamMember[] = []
  const seen = new Set<string>()
  for (const entry of value.members) {
    if (!isRecord(entry) || typeof entry.id !== "string" || !entry.id || entry.id.length > 80 || seen.has(entry.id)) continue
    if (typeof entry.name !== "string" || !entry.name.trim() || entry.name.length > 120) continue
    seen.add(entry.id)
    const access = isRecord(entry.access) ? entry.access : {}
    members.push({
      id: entry.id,
      name: entry.name,
      title: text(entry.title, 120),
      phone: text(entry.phone, 30),
      email: text(entry.email, 160),
      active: entry.active !== false,
      access: Object.fromEntries(PERMISSION_SECTIONS.map(section => [section, ACCESS_LEVELS.includes(access[section] as AccessLevel) ? access[section] as AccessLevel : "none"])) as Record<PermissionSection, AccessLevel>,
    })
  }
  const viewer = typeof value.viewer === "string" && members.some(member => member.id === value.viewer && member.active) ? value.viewer : null
  return { version: TEAM_VERSION, members, viewer }
}

export function decodeTeam(raw: string | null): TeamState | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== TEAM_VERSION) return null
    return normalizeTeam(parsed)
  } catch { return null }
}

export function validateMember(input: { name: string; title: string; phone: string; email: string }, members: TeamMember[], currentId?: string): string | null {
  const name = input.name.trim()
  if (!name || name.length > 120) return "أدخل اسم العضو بما لا يتجاوز 120 حرفاً."
  if (members.some(member => member.id !== currentId && member.name.trim() === name)) return "يوجد عضو بهذا الاسم."
  if (input.title.length > 120) return "المسمى الوظيفي لا يتجاوز 120 حرفاً."
  if (input.phone && !/^[0-9+\-\s()]{6,30}$/.test(input.phone)) return "أدخل رقم هاتف صحيحاً (أرقام فقط، مع رمز الدولة عند الحاجة)."
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return "أدخل بريداً إلكترونياً صحيحاً."
  if (input.phone && input.phone.replace(/\D/g, "").length < 6) return "أدخل رقم هاتف صحيحاً."
  return null
}

/** What the current viewer may do in a section: the owner edits everything, a staff member only what was granted. */
export function accessFor(team: TeamState, section: SectionId): AccessLevel {
  if (!team.viewer) return "edit"
  const member = team.members.find(entry => entry.id === team.viewer && entry.active)
  if (!member) return "none"
  if (section === "home") return "view"
  // The activity log shows what everyone did, so it follows the permission of the team section.
  if (section === "activity") return member.access.team
  // The figures are made of the data of other sections, so a member sees them only for the sections he may open.
  if (section === "analytics") return (["sales", "customers"] as PermissionSection[]).some(id => member.access[id] !== "none") ? "view" : "none"
  return member.access[section]
}

export function viewerName(team: TeamState): string | null {
  if (!team.viewer) return null
  return team.members.find(member => member.id === team.viewer)?.name ?? null
}
