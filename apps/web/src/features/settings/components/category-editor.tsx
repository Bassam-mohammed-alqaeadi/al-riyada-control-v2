"use client"

// Category editor: a category is a business name plus the properties the owner wants to fill in for every item in it.
// Identifiers are generated here; the owner only writes names.
import { useRef, useState, type FormEvent } from "react"
import { ArrowDown, ArrowUp, FolderPlus, Plus, Trash2 } from "lucide-react"
import { PanelButton, PanelEmpty, PanelField, PanelForm, PanelNote, PanelSelect, PanelTextarea } from "@/features/panel/ui"
import { PanelSide, PanelSplit } from "@/features/panel/side"
import { fieldKindLabels, kindLabels, kindSingular, type CatalogField, type CatalogKind, type CatalogType } from "@/features/catalog/model"
import { MAX_OPTIONS, MAX_PROPERTIES, nextPropertyKey, validateCategory, type Category } from "../model"
import { saveCategory, deleteCategory } from "../actions"
import { mutateIdentity, messageFor } from "@/features/identity/api"
import { useSettings } from "../store"

type FieldDraft = CatalogField & { rowId: string; optionText: string }
const toDraft = (field: CatalogField): FieldDraft => ({ ...field, rowId: field.key, optionText: field.options?.map(option => option.label).join("\n") ?? "" })

// Option values stay attached to their label while the owner edits a list, so saved items keep pointing at the same choice.
function toField(draft: FieldDraft): CatalogField {
  const field: CatalogField = { key: draft.key, label: draft.label.trim(), kind: draft.kind, required: draft.required }
  if (draft.showInList) field.showInList = true
  if (draft.kind === "select") {
    const previous = new Map(draft.options?.map(option => [option.label, option.value]) ?? [])
    const used = new Set<string>()
    const labels = draft.optionText.split("\n").map(label => label.trim()).filter(Boolean)
    field.options = labels.map(label => {
      const value = previous.get(label)
      if (value && !used.has(value)) { used.add(value); return { value, label } }
      let index = 1
      while (used.has("option_" + index)) index++
      used.add("option_" + index)
      return { value: "option_" + index, label }
    })
  }
  return field
}

export function CategoryEditorForm({ formId, kind, category, onSaved, remote, requiresPassword = false, existing = [] }: { formId: string; kind: CatalogKind; category?: Category; onSaved: (category: Category, saved: boolean) => void; remote?: boolean; requiresPassword?: boolean; existing?: Category[] }) {
  const [name, setName] = useState(category?.name ?? "")
  const [description, setDescription] = useState(category?.description ?? "")
  const [fields, setFields] = useState<FieldDraft[]>(() => category?.fields.map(toDraft) ?? [])
  const [error, setError] = useState<string | null>(null)
  const [password, setPassword] = useState("")
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const remoteKey = useRef<string | null>(null)
  function edit(rowId: string, patch: Partial<FieldDraft>) { setFields(current => current.map(field => field.rowId === rowId ? { ...field, ...patch } : field)) }
  function move(rowId: string, direction: -1 | 1) {
    setFields(current => {
      const index = current.findIndex(field => field.rowId === rowId)
      const target = index + direction
      if (index < 0 || target < 0 || target >= current.length) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return next
    })
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (event.target !== event.currentTarget || pending.current) return
    for (const draft of fields) {
      if (draft.kind !== "select") continue
      const labels = draft.optionText.split("\n").map(label => label.trim()).filter(Boolean)
      if (new Set(labels).size !== labels.length) { setError("توجد خيارات مكررة في القائمة «" + (draft.label || "بدون اسم") + "»."); return }
    }
    if (remote) {
      const payload = { name: name.trim(), description: "", fields: fields.map(toField) }
      const issue = validateCategory(payload, existing)
      if (issue) { setError(issue); return }
      if (payload.name.length > 120) { setError("اسم التصنيف لا يتجاوز 120 حرفاً في الكتالوج المنشور."); return }
      if (category) { setError("تعديل تعريف التصنيف المنشور غير متاح حالياً."); return }
      if (requiresPassword && !password) { setError("أدخل كلمة المرور الحالية لتأكيد الحفظ."); return }
      pending.current = true; setSaving(true); setError(null)
      remoteKey.current ??= "type_" + crypto.randomUUID().replaceAll("-", "")
      try {
        const { data } = await mutateIdentity<CatalogType>("catalog/" + kind + "/types", "POST", {
          key: remoteKey.current,
          name: payload.name,
          fields: payload.fields.map(({ key, label, kind, required, options }) => ({ key, label, kind, required, ...(kind === "select" ? { options } : {}) })),
          ...(requiresPassword ? { current_password: password } : {}),
        })
        if (!data || typeof data.id !== "string" || !Array.isArray(data.fields)) throw new Error("Invalid response")
        onSaved({ id: data.id, key: data.key, name: data.name, description: "", fields: data.fields, demo: false }, true)
      } catch (caught) { setError(messageFor(caught) + " حدّث قائمة التصنيفات للتحقق من نتيجة الحفظ قبل تكراره.") }
      finally { pending.current = false; setSaving(false); setPassword("") }
      return
    }
    const result = saveCategory(kind, { id: category?.id, name, description, fields: fields.map(toField) })
    if ("error" in result) { setError(result.error); return }
    onSaved(result.category, result.saved)
  }
  return (
    <PanelForm id={formId} className="rp-form-stack" onSubmit={submit}>
      <fieldset disabled={saving} className="rp-fieldset">
      <section className="rp-section">
        <h3>بيانات التصنيف</h3>
        <PanelField label="اسم التصنيف" value={name} required maxLength={remote ? 120 : 160} data-autofocus placeholder={kind === "product" ? "مثال: مبيدات منزلية" : kind === "service" ? "مثال: مكافحة الصراصير" : "مثال: عقود سنوية"} onChange={event => setName(event.target.value)} />
        {!remote && <PanelTextarea label="وصف مختصر (اختياري)" value={description} maxLength={500} onChange={event => setDescription(event.target.value)} />}
      </section>
      <section className="rp-section">
        <h3>خصائص التصنيف</h3>
        <p className="rp-muted">الخصائص التي تظهر لك عند إضافة {kindSingular[kind]} ضمن هذا التصنيف. اتركها فارغة إذا لم تكن تحتاج خصائص إضافية.</p>
        {fields.map((field, index) => (
          <div key={field.rowId} className="rp-type">
            <div className="rp-card-head">
              <strong>الخاصية {index + 1}</strong>
              <div className="rp-row-actions">
                <PanelButton size="sm" variant="ghost" icon disabled={index === 0} aria-label="تحريك لأعلى" onClick={() => move(field.rowId, -1)}><ArrowUp size={15} /></PanelButton>
                <PanelButton size="sm" variant="ghost" icon disabled={index === fields.length - 1} aria-label="تحريك لأسفل" onClick={() => move(field.rowId, 1)}><ArrowDown size={15} /></PanelButton>
                <PanelButton size="sm" variant="danger" icon aria-label="حذف الخاصية" onClick={() => setFields(current => current.filter(entry => entry.rowId !== field.rowId))}><Trash2 size={15} /></PanelButton>
              </div>
            </div>
            <div className="rp-form-grid">
              <PanelField label="اسم الخاصية" value={field.label} required maxLength={160} placeholder="مثال: السعة" onChange={event => edit(field.rowId, { label: event.target.value })} />
              <PanelSelect label="نوع القيمة" value={field.kind} onChange={event => edit(field.rowId, { kind: event.target.value as CatalogField["kind"] })}>
                {(Object.keys(fieldKindLabels) as CatalogField["kind"][]).map(kindOption => <option key={kindOption} value={kindOption}>{fieldKindLabels[kindOption]}</option>)}
              </PanelSelect>
            </div>
            <div className="rp-checks">
              <label className="rp-check"><input type="checkbox" checked={field.required} onChange={event => edit(field.rowId, { required: event.target.checked })} />مطلوبة</label>
              {!remote && <label className="rp-check"><input type="checkbox" checked={!!field.showInList} onChange={event => edit(field.rowId, { showInList: event.target.checked })} />تظهر في قائمة العناصر</label>}
            </div>
            {field.kind === "select" && <PanelTextarea label="الخيارات (خيار في كل سطر)" value={field.optionText} required maxLength={4800} placeholder={"تحلية\nرواسب\nكربون"} onChange={event => edit(field.rowId, { optionText: event.target.value })} />}
          </div>
        ))}
        <div>
          <PanelButton variant="ghost" size="sm" disabled={fields.length >= MAX_PROPERTIES} onClick={() => setFields(current => [...current, { rowId: crypto.randomUUID(), key: nextPropertyKey(current), label: "", kind: "text", required: false, showInList: true, optionText: "" }])}><Plus size={16} />إضافة خاصية</PanelButton>
        </div>
        {fields.length >= MAX_PROPERTIES && <p className="rp-muted">الحد الأقصى {MAX_PROPERTIES} خاصية لكل تصنيف.</p>}
      </section>
      {remote && requiresPassword && <PanelField type="password" label="كلمة مرور المالك الحالية" value={password} required maxLength={72} autoComplete="current-password" onChange={event => setPassword(event.target.value)} />}
      </fieldset>
      {saving && <p role="status">جارٍ حفظ التصنيف على الخادم…</p>}
      {error && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setError(null)}>إخفاء</PanelButton>}>{error}</PanelNote>}
      <PanelNote tone="info">الحد الأقصى للقوائم {MAX_OPTIONS} خياراً. {remote ? "تعريف التصنيف المحفوظ ثابت في هذا الإصدار." : "تغيير خصائص تصنيف يحتوي على عناصر يحتفظ بالقيم المتوافقة فقط."}</PanelNote>
    </PanelForm>
  )
}

export function CategoryManager({ kind, canEdit, counts = {}, onChanged, editing: controlled, onEdit }: {
  kind: CatalogKind; canEdit: boolean; counts?: Record<string, number>; onChanged?: (message: string) => void
  /** The category being edited, when the parent shows the editor in its own side panel instead of here. */
  editing?: { category?: Category } | null
  onEdit?: (next: { category?: Category } | null) => void
}) {
  const settings = useSettings()
  const categories = settings.categories[kind]
  const [own, setOwn] = useState<{ category?: Category } | null>(null)
  const editing = onEdit ? controlled ?? null : own
  const setEditing = (next: { category?: Category } | null) => { if (onEdit) onEdit(next); else setOwn(next) }
  const [removing, setRemoving] = useState<string | null>(null)
  const [moveTo, setMoveTo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const removingCategory = categories.find(category => category.id === removing)
  const alternatives = categories.filter(category => category.id !== removing)
  function remove(category: Category) {
    const count = counts[category.id] ?? 0
    if (count > 0 && !moveTo) { setError("اختر تصنيفاً لنقل العناصر إليه قبل الحذف."); return }
    const issue = deleteCategory(kind, category.id, count > 0 ? moveTo : undefined)
    if (issue) { setError(issue); return }
    setRemoving(null); setMoveTo(""); setError(null)
    onChanged?.("تم حذف التصنيف «" + category.name + "».")
  }
  const list = (
    <>
      <div className="rp-card-head">
        <div><h2>تصنيفات {kindLabels[kind]}</h2><p>كل تصنيف يحدد الخصائص التي تظهر عند إضافة {kindSingular[kind]}.</p></div>
        {canEdit && <PanelButton size="sm" onClick={() => { setError(null); setEditing({}) }}><FolderPlus size={16} />تصنيف جديد</PanelButton>}
      </div>
      {error && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setError(null)}>إخفاء</PanelButton>}>{error}</PanelNote>}
      {categories.length === 0
        ? <PanelEmpty icon={<FolderPlus size={30} />} title={"لا توجد تصنيفات بعد"} description={"أضف أول تصنيف لتبدأ بإضافة " + kindSingular[kind] + "، مثل: " + (kind === "product" ? "مبيدات منزلية" : kind === "service" ? "مكافحة الصراصير" : "عقود سنوية") + "."} action={canEdit ? <PanelButton onClick={() => setEditing({})}><Plus size={16} />إضافة تصنيف</PanelButton> : undefined} />
        : (
          <ul className="rp-cat-list">
            {categories.map(category => {
              const count = counts[category.id] ?? 0
              return (
                <li key={category.id} className="rp-cat">
                  <div className="rp-cat-main">
                    <strong>{category.name}</strong>
                    <small>{count} {kindSingular[kind]} · {category.fields.length === 0 ? "بدون خصائص" : category.fields.length + " خصائص"}</small>
                    {category.description && <p>{category.description}</p>}
                    {category.fields.length > 0 && (
                      <div className="rp-tags">
                        {category.fields.map(field => <span key={field.key} className="rp-tag">{field.label} · {fieldKindLabels[field.kind]}{field.required ? " · مطلوبة" : ""}</span>)}
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <div className="rp-row-actions">
                      <PanelButton size="sm" variant="ghost" onClick={() => { setError(null); setEditing({ category }) }}>تعديل</PanelButton>
                      <PanelButton size="sm" variant="danger" onClick={() => { setError(null); setRemoving(removing === category.id ? null : category.id); setMoveTo("") }}>حذف</PanelButton>
                    </div>
                  )}
                  {removingCategory?.id === category.id && (
                    <div className="rp-cat-confirm">
                      <p>{count > 0 ? "يحتوي هذا التصنيف على " + count + " " + kindSingular[kind] + ". اختر تصنيفاً آخر لنقلها إليه، ثم احذف." : "هل تريد حذف التصنيف «" + category.name + "»؟"}</p>
                      {count > 0 && (
                        <PanelSelect label="انقل العناصر إلى" value={moveTo} onChange={event => setMoveTo(event.target.value)}>
                          <option value="">اختر تصنيفاً</option>
                          {alternatives.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
                        </PanelSelect>
                      )}
                      <div className="rp-row-actions">
                        <PanelButton size="sm" variant="ghost" onClick={() => setRemoving(null)}>إلغاء</PanelButton>
                        <PanelButton size="sm" variant="danger" onClick={() => remove(category)}>{count > 0 ? "نقل وحذف" : "حذف التصنيف"}</PanelButton>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
    </>
  )
  // Inside another panel (the catalog) the parent shows the editor in that panel; here the list and the editor stand side by side.
  if (onEdit) return list
  return (
    <PanelSplit
      open={!!editing}
      wide={!!editing}
      side={(
        <PanelSide
          open={!!editing}
          title={editing?.category ? "تعديل التصنيف" : "تصنيف جديد"}
          subtitle={kindLabels[kind]}
          onClose={() => setEditing(null)}
          contentKey={editing?.category?.id ?? "new"}
          footer={(
            <>
              <span className="rp-spacer" />
              <PanelButton variant="ghost" onClick={() => setEditing(null)}>إلغاء</PanelButton>
              <PanelButton type="submit" form="category-editor-form">حفظ التصنيف</PanelButton>
            </>
          )}
        >
          {editing && (
            <CategoryEditorForm
              key={editing.category?.id ?? "new"}
              formId="category-editor-form"
              kind={kind}
              category={editing.category}
              onSaved={(category, saved) => { setEditing(null); onChanged?.(saved ? "تم حفظ التصنيف «" + category.name + "»." : "تم حفظ التصنيف «" + category.name + "» لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.") }}
            />
          )}
        </PanelSide>
      )}
    >
      <section className="rp-card rp-card-pad rp-section">{list}</section>
    </PanelSplit>
  )
}
