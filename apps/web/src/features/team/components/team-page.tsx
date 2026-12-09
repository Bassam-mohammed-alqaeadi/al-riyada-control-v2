"use client"

// Team: the owner plus staff, and what each staff member may do in each section.
import { useState, type FormEvent } from "react"
import { Eye, Plus, ShieldCheck, Trash2, UserCog, UserPlus } from "lucide-react"
import { PanelBadge, PanelButton, PanelEmpty, PanelField, PanelForm, PanelModal, PanelNote } from "@/features/panel/ui"
import { usePanel } from "@/features/panel/panel-provider"
import { useIndicator } from "@/features/panel/use-indicator"
import { recordActivity } from "@/features/activity/store"
import { PanelSide, PanelSplit } from "@/features/panel/side"
import { useAccess, useTeam, mutateTeam } from "../store"
import { ACCESS_LEVELS, PERMISSION_SECTIONS, accessLabels, permissionLabels, validateMember, viewerName, type AccessLevel, type PermissionSection, type TeamMember } from "../model"

type Editor = { kind: "form"; member?: TeamMember }
const blankAccess = (): Record<PermissionSection, AccessLevel> => ({ sales: "none", customers: "none", catalog: "none", website: "none", team: "none", operations: "none", settings: "none" })

export function TeamPage() {
  const { toast } = usePanel()
  const access = useAccess("team")
  const team = useTeam()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  if (access === "none") return <PanelEmpty icon={<UserCog size={30} />} title="لا تملك صلاحية الوصول إلى «الفريق»" description="تواصل مع مالك اللوحة لمنحك صلاحية العرض." />
  const editable = access === "edit"
  const viewing = viewerName(team)
  const deleting = team.members.find(member => member.id === confirmDelete) ?? null
  function save(input: Omit<TeamMember, "id">, existing?: TeamMember) {
    const issue = validateMember(input, team.members, existing?.id)
    if (issue) { setNotice(issue); return }
    const saved = mutateTeam(current => ({ ...current, members: existing ? current.members.map(member => member.id === existing.id ? { ...input, id: existing.id } : member) : [...current.members, { ...input, id: crypto.randomUUID() }] }))
    setEditor(null)
    recordActivity("team", existing ? "تعديل عضو" : "إضافة عضو", "«" + input.name + "»" + (input.active ? "" : " — موقوف"))
    toast("success", saved ? (existing ? "تم تحديث بيانات العضو وصلاحياته." : "تمت إضافة العضو.") : "تم الحفظ لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين الدائم.")
  }
  function remove(member: TeamMember) {
    mutateTeam(current => ({ ...current, members: current.members.filter(entry => entry.id !== member.id), viewer: current.viewer === member.id ? null : current.viewer }))
    setConfirmDelete(null)
    recordActivity("team", "حذف عضو", "«" + member.name + "»")
    toast("info", "تم حذف العضو «" + member.name + "».")
  }
  function toggleActive(member: TeamMember) {
    mutateTeam(current => ({ ...current, members: current.members.map(entry => entry.id === member.id ? { ...entry, active: !entry.active } : entry), viewer: current.viewer === member.id && member.active ? null : current.viewer }))
    recordActivity("team", member.active ? "إيقاف عضو" : "تفعيل عضو", "«" + member.name + "»")
  }
  function previewAs(member: TeamMember) {
    mutateTeam(current => ({ ...current, viewer: current.viewer === member.id ? null : member.id }))
    toast("info", team.viewer === member.id ? "عدت إلى عرض المالك." : "تعاين اللوحة الآن كما يراها «" + member.name + "».")
  }
  return (
    <>
      <div className="rp-page-head">
        <div><h1>الفريق</h1><p>المالك وأعضاء الفريق، وصلاحيات كل عضو في كل قسم.</p></div>
        {editable && <div className="rp-page-actions"><PanelButton onClick={() => { setNotice(null); setEditor({ kind: "form" }) }}><UserPlus size={16} />عضو جديد</PanelButton></div>}
      </div>
      <PanelNote tone="gold" title="معاينة الصلاحيات">الصلاحيات هنا تُحفظ في المتصفح للمعاينة. اضغط «معاينة ما يراه» لترى اللوحة كما يراها العضو. عند ربط الخادم ستُطبَّق على الحسابات الفعلية.</PanelNote>
      {viewing && <PanelNote tone="info" title={"تعاين اللوحة الآن كما يراها «" + viewing + "»"} action={<PanelButton size="sm" variant="soft" onClick={() => mutateTeam(current => ({ ...current, viewer: null }))}>العودة إلى عرض المالك</PanelButton>}>الأقسام غير المسموحة تختفي من القائمة، والأقسام المسموحة للعرض فقط لا تظهر فيها أزرار التعديل.</PanelNote>}
      <PanelSplit
        open={!!editor}
        wide={!!editor}
        side={(
          <PanelSide
            open={!!editor}
            wide={!!editor}
            title={editor?.member ? "تعديل بيانات العضو وصلاحياته" : "عضو جديد"}
            subtitle="الفريق"
            onClose={() => setEditor(null)}
            contentKey={editor?.member?.id ?? "new"}
            footer={(
              <>
                <span className="rp-spacer" />
                <PanelButton variant="ghost" onClick={() => setEditor(null)}>إلغاء</PanelButton>
                <PanelButton type="submit" form="member-form">حفظ العضو</PanelButton>
              </>
            )}
          >
            {notice && <PanelNote tone="danger" action={<PanelButton size="sm" variant="ghost" onClick={() => setNotice(null)}>إخفاء</PanelButton>}>{notice}</PanelNote>}
            {editor && <MemberForm key={editor.member?.id ?? "new"} member={editor.member} onSave={input => save(input, editor.member)} />}
          </PanelSide>
        )}
      >
      <section className="rp-card rp-card-pad rp-section">
        <div className="rp-card-head"><div><h2>أعضاء الفريق</h2><p>{team.members.length === 0 ? "لم تضف أي عضو بعد." : team.members.length + " أعضاء"}</p></div></div>
        <ul className="rp-cat-list">
          <li className="rp-cat">
            <div className="rp-cat-main">
              <strong>مالك اللوحة</strong>
              <small>صلاحية كاملة في جميع الأقسام</small>
              <div className="rp-tags">{PERMISSION_SECTIONS.map(section => <span key={section} className="rp-tag">{permissionLabels[section]} · {accessLabels.edit}</span>)}</div>
            </div>
            <PanelBadge tone="success"><ShieldCheck size={14} />المالك</PanelBadge>
          </li>
          {team.members.map(member => (
            <li key={member.id} className="rp-cat">
              <div className="rp-cat-main">
                <strong>{member.name}{!member.active && <PanelBadge tone="neutral">موقوف</PanelBadge>}</strong>
                <small>{member.title || "بدون مسمى وظيفي"}{member.phone ? " · " + member.phone : ""}{member.email ? " · " + member.email : ""}</small>
                <div className="rp-tags">
                  {PERMISSION_SECTIONS.filter(section => member.access[section] !== "none").map(section => <span key={section} className="rp-tag">{permissionLabels[section]} · {accessLabels[member.access[section]]}</span>)}
                  {PERMISSION_SECTIONS.every(section => member.access[section] === "none") && <span className="rp-tag">بدون صلاحيات</span>}
                </div>
              </div>
              {editable && (
                <div className="rp-row-actions">
                  <PanelButton size="sm" variant={team.viewer === member.id ? "primary" : "ghost"} disabled={!member.active} onClick={() => previewAs(member)}><Eye size={15} />{team.viewer === member.id ? "إيقاف المعاينة" : "معاينة ما يراه"}</PanelButton>
                  <PanelButton size="sm" variant="ghost" onClick={() => { setNotice(null); setEditor({ kind: "form", member }) }}>تعديل</PanelButton>
                  <PanelButton size="sm" variant="ghost" onClick={() => toggleActive(member)}>{member.active ? "إيقاف" : "تفعيل"}</PanelButton>
                  <PanelButton size="sm" variant="danger" icon aria-label={"حذف " + member.name} onClick={() => setConfirmDelete(member.id)}><Trash2 size={15} /></PanelButton>
                </div>
              )}
            </li>
          ))}
        </ul>
        {team.members.length === 0 && <PanelEmpty icon={<UserPlus size={30} />} title="أضف أول عضو في الفريق" description="لكل عضو تحدد ما يمكنه عرضه أو تعديله في كل قسم، مثل: المبيعات، الكتالوج، العملاء." action={editable ? <PanelButton onClick={() => setEditor({ kind: "form" })}><Plus size={16} />عضو جديد</PanelButton> : undefined} />}
      </section>
      {team.members.length > 0 && (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>ملخص الصلاحيات</h2><p>ما يستطيع كل عضو فعله في كل قسم، في نظرة واحدة.</p></div></div>
          <div className="rp-table-wrap">
            <table className="rp-table rp-table--compact">
              <caption className="rp-sr">ملخص صلاحيات الفريق</caption>
              <thead><tr><th>العضو</th>{PERMISSION_SECTIONS.map(section => <th key={section}>{permissionLabels[section]}</th>)}</tr></thead>
              <tbody>
                <tr>
                  <td><strong>مالك اللوحة</strong></td>
                  {PERMISSION_SECTIONS.map(section => <td key={section}><PanelBadge tone="success">كامل</PanelBadge></td>)}
                </tr>
                {team.members.map(member => (
                  <tr key={member.id}>
                    <td><strong>{member.name}</strong>{!member.active && <PanelBadge tone="neutral">موقوف</PanelBadge>}</td>
                    {PERMISSION_SECTIONS.map(section => <td key={section}>{member.access[section] === "none" ? <span className="rp-muted">—</span> : <PanelBadge tone={member.access[section] === "edit" ? "info" : "neutral"}>{accessLabels[member.access[section]]}</PanelBadge>}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rp-muted">سجل النشاط يتبع صلاحية «الفريق».</p>
        </section>
      )}
      </PanelSplit>
      <PanelModal
        open={!!deleting}
        size="sm"
        title="حذف العضو"
        onClose={() => setConfirmDelete(null)}
        footer={(
          <>
            <span className="rp-spacer" />
            <PanelButton variant="ghost" onClick={() => setConfirmDelete(null)}>إلغاء</PanelButton>
            <PanelButton variant="danger" onClick={() => { if (deleting) remove(deleting) }}>حذف العضو</PanelButton>
          </>
        )}
      >
        <p>هل تريد حذف «{deleting?.name}» من الفريق؟</p>
      </PanelModal>
    </>
  )
}

function AccessChoice({ section, value, onChange }: { section: PermissionSection; value: AccessLevel; onChange: (level: AccessLevel) => void }) {
  const marker = useIndicator<HTMLDivElement>('[aria-pressed="true"]', value)
  return (
    <div ref={marker} className="rp-seg" role="group" aria-label={"صلاحية " + permissionLabels[section]}>
      {ACCESS_LEVELS.map(level => <button key={level} type="button" aria-pressed={value === level} onClick={() => onChange(level)}>{accessLabels[level]}</button>)}
    </div>
  )
}

function MemberForm({ member, onSave }: { member?: TeamMember; onSave: (input: Omit<TeamMember, "id">) => void }) {
  const [name, setName] = useState(member?.name ?? "")
  const [title, setTitle] = useState(member?.title ?? "")
  const [phone, setPhone] = useState(member?.phone ?? "")
  const [email, setEmail] = useState(member?.email ?? "")
  const [active, setActive] = useState(member?.active ?? true)
  const [access, setAccess] = useState<Record<PermissionSection, AccessLevel>>(member?.access ?? blankAccess())
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ name: name.trim(), title: title.trim(), phone: phone.trim(), email: email.trim(), active, access })
  }
  return (
    <PanelForm id="member-form" className="rp-form-stack" onSubmit={submit}>
      <section className="rp-section">
        <h3>بيانات العضو</h3>
        <div className="rp-form-grid">
          <PanelField label="الاسم" value={name} required maxLength={120} onChange={event => setName(event.target.value)} />
          <PanelField label="المسمى الوظيفي" value={title} maxLength={120} placeholder="مثال: مسؤول مبيعات" onChange={event => setTitle(event.target.value)} />
          <PanelField label="رقم الهاتف (اختياري)" value={phone} maxLength={30} dir="ltr" onChange={event => setPhone(event.target.value)} />
          <PanelField label="البريد الإلكتروني (اختياري)" value={email} maxLength={160} dir="ltr" onChange={event => setEmail(event.target.value)} />
        </div>
        <label className="rp-check"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} />الحساب مفعّل</label>
      </section>
      <section className="rp-section">
        <h3>الصلاحيات</h3>
        <p className="rp-muted">حدد ما يمكن للعضو فعله في كل قسم. «عرض فقط» يخفي أزرار التعديل.</p>
        <div className="rp-matrix">
          {PERMISSION_SECTIONS.map(section => (
            <div key={section} className="rp-matrix-row">
              <strong>{permissionLabels[section]}</strong>
              <AccessChoice section={section} value={access[section]} onChange={level => setAccess(current => ({ ...current, [section]: level }))} />
            </div>
          ))}
        </div>
      </section>
    </PanelForm>
  )
}
