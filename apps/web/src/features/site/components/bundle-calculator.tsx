"use client"

// The bundle calculator: the visitor picks one of the bundles with a fixed price and how many he wants, and sees
// the total at the owner's published price. It is plain arithmetic on the catalog; it is not an offer or a quote,
// and it is not shown when the owner hides prices or has no priced bundle.
import { useState } from "react"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import { useSettings } from "@/features/settings/store"
import { money } from "@/features/business/model"
import { estimateTotal, formatAmount, hasFixedPrice, requestHref, type ItemView } from "../model"

const MAX_QTY = 99

export function BundleCalculator({ bundles }: { bundles: ItemView[] }) {
  const settings = useSettings()
  const priced = bundles.filter(view => hasFixedPrice(view.item))
  const [chosen, setChosen] = useState("")
  const [qty, setQty] = useState(1)
  if (priced.length === 0 || !settings.website.showPrices) return null
  const selected = priced.find(view => view.item.id === chosen) ?? priced[0]
  const total = estimateTotal(selected.item, qty) ?? 0
  const amount = formatAmount(selected.item.amount)
  return (
    <section className="st-card st-calc" aria-labelledby="st-calc-title">
      <h2 id="st-calc-title">حاسبة الباقات</h2>
      <p className="st-muted">اختر الباقة والعدد لترى الإجمالي حسب السعر المعلن.</p>
      <label className="st-field">
        <span>الباقة</span>
        <select value={selected.item.id} onChange={event => setChosen(event.target.value)}>
          {priced.map(view => <option key={view.item.id} value={view.item.id}>{view.item.name}</option>)}
        </select>
      </label>
      <div className="st-field">
        <span id="st-calc-qty">العدد</span>
        <div className="st-qty" role="group" aria-labelledby="st-calc-qty">
          <button type="button" aria-label="تقليل العدد" disabled={qty <= 1} onClick={() => setQty(current => Math.max(1, current - 1))}><Minus size={15} aria-hidden="true" /></button>
          <output className="st-num">{qty}</output>
          <button type="button" aria-label="زيادة العدد" disabled={qty >= MAX_QTY} onClick={() => setQty(current => Math.min(MAX_QTY, current + 1))}><Plus size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <p className="st-calc-total"><span>الإجمالي التقديري</span><strong className="st-num" role="status">{money(total, settings.company.currency)}</strong></p>
      <p className="st-muted st-num">{amount} × {qty}</p>
      <Link href={requestHref({ item: selected.item.id, qty })} className="st-btn st-btn-primary st-btn-block">اطلب بهذا العدد</Link>
      <p className="st-muted">الإجمالي حساب مباشر للسعر المعلن، ويُؤكَّد الطلب عند التواصل معك.</p>
    </section>
  )
}
