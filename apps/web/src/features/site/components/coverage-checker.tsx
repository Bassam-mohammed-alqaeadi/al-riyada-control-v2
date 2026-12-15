"use client"

// The coverage check: the visitor types his area and learns whether it is one of the areas the owner listed. It
// answers from that list only — "not listed" is not a statement that the company does not serve the area.
import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import { MapPin } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { matchCoverage, requestHref } from "../model"

export function CoverageChecker() {
  const settings = useSettings(process.env.NODE_ENV === "production")
  const fieldId = useId()
  const [text, setText] = useState("")
  const [asked, setAsked] = useState<string | null>(null)
  if (settings.coverage.length === 0) return null
  const match = asked === null ? null : matchCoverage(settings.coverage, asked)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAsked(text.trim())
  }
  return (
    <form className="st-checker" onSubmit={submit} noValidate>
      <label htmlFor={fieldId}>تحقق من تغطية منطقتك</label>
      <div className="st-checker-row">
        <input id={fieldId} list={fieldId + "-list"} value={text} maxLength={120} onChange={event => { setText(event.target.value); setAsked(null) }} placeholder="اكتب اسم منطقتك" />
        <datalist id={fieldId + "-list"}>{settings.coverage.map(area => <option key={area} value={area} />)}</datalist>
        <button type="submit" className="st-btn st-btn-navy">تحقق</button>
      </div>
      {asked !== null && (asked === ""
        ? <p className="st-check st-check--no" role="status">اكتب اسم منطقتك أولاً.</p>
        : match
          ? <p className="st-check st-check--yes" role="status"><MapPin size={17} aria-hidden="true" />نعم، «{match}» ضمن مناطق التغطية.</p>
          : <p className="st-check st-check--no" role="status">«{asked}» غير مدرجة في قائمة التغطية الحالية. <Link href={requestHref({ area: asked })}>أرسل طلباً بهذه المنطقة</Link>.</p>)}
    </form>
  )
}
