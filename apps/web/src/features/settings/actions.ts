"use client"

// Category changes that keep the preview catalog consistent with the settings: items follow their category and lose
// values that no longer fit a changed property. The backend will own the same rules once the contract is revised.
import { attributeMatches, type CatalogField, type CatalogItem, type CatalogKind } from "@/features/catalog/model"
import { updatePreview } from "@/features/catalog/preview-store"
import { MAX_CATEGORIES, nextCategoryKey, validateCategory, type Category } from "./model"
import { getSettings, mutateSettings } from "./store"

export type CategoryInput = { id?: string; name: string; description: string; fields: CatalogField[] }
export type CategoryResult = { category: Category; saved: boolean } | { error: string }

function fitAttributes(fields: CatalogField[], attributes: CatalogItem["attributes"]): CatalogItem["attributes"] {
  const next: CatalogItem["attributes"] = {}
  for (const field of fields) {
    const value = attributes[field.key]
    next[field.key] = attributeMatches(field, value) ? value ?? null : null
  }
  return next
}

export function saveCategory(kind: CatalogKind, input: CategoryInput): CategoryResult {
  const existing = getSettings().categories[kind]
  const issue = validateCategory(input, input.id ? existing.filter(category => category.id !== input.id) : existing)
  if (issue) return { error: issue }
  if (!input.id && existing.length >= MAX_CATEGORIES) return { error: "بلغت الحد الأقصى للتصنيفات (" + MAX_CATEGORIES + ")." }
  const previous = input.id ? existing.find(category => category.id === input.id) : undefined
  const category: Category = {
    id: previous?.id ?? crypto.randomUUID(),
    key: previous?.key ?? nextCategoryKey(kind, existing),
    name: input.name.trim(),
    description: input.description.trim(),
    fields: input.fields,
    demo: previous?.demo ?? false,
  }
  const saved = mutateSettings(settings => ({ ...settings, categories: { ...settings.categories, [kind]: previous ? settings.categories[kind].map(entry => entry.id === category.id ? category : entry) : [...settings.categories[kind], category] } }))
  if (previous) updatePreview(kind, slice => ({ ...slice, items: slice.items.map(item => item.type_id === category.id ? { ...item, attributes: fitAttributes(category.fields, item.attributes) } : item) }))
  return { category, saved }
}

export function deleteCategory(kind: CatalogKind, id: string, moveTo?: string): string | null {
  const existing = getSettings().categories[kind]
  const target = moveTo ? existing.find(category => category.id === moveTo) : undefined
  if (moveTo && !target) return "اختر تصنيفاً صحيحاً لنقل العناصر إليه."
  const saved = mutateSettings(settings => ({ ...settings, categories: { ...settings.categories, [kind]: settings.categories[kind].filter(category => category.id !== id) } }))
  if (!saved) return "تعذر حفظ الإعدادات في هذا المتصفح."
  updatePreview(kind, slice => ({ ...slice, items: slice.items.map(item => item.type_id !== id ? item : target ? { ...item, type_id: target.id, attributes: fitAttributes(target.fields, item.attributes) } : item) }))
  return null
}
