// A printable price quote: a clean page in a new tab, then the browser's print dialog (paper or PDF).

const escape = (value: string) => value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character)

export type PrintableQuote = {
  company: { name: string; phone: string; email: string; address: string; taxNote: string; terms: string }
  reference: string
  customer: string
  phone: string
  issuedOn: string
  validUntil: string
  notes: string
  lines: { description: string; qty: number; unitPrice: string; total: string }[]
  total: string
}

/** Opens the quote and starts printing. Returns false when the browser blocked the new tab. */
export function printQuote(quote: PrintableQuote): boolean {
  const win = window.open("", "_blank", "width=900,height=1000")
  if (!win) return false
  const logo = new URL("/brand/company-logo.webp", window.location.origin).href
  // The panel's own font is used so Arabic text prints on any device, with system fonts as a fallback.
  const font = (file: string, weight: number) => `@font-face { font-family: 'Cairo'; font-style: normal; font-weight: ${weight}; src: url('${new URL("/fonts/" + file, window.location.origin).href}') format('woff2'); }`
  const fonts = [font("cairo-arabic-400-normal.woff2", 400), font("cairo-latin-400-normal.woff2", 400), font("cairo-arabic-700-normal.woff2", 700), font("cairo-latin-700-normal.woff2", 700)].join("\n  ")
  const row = (label: string, value: string) => value ? `<div class="meta"><span>${escape(label)}</span><b>${escape(value)}</b></div>` : ""
  const lines = quote.lines.map(line => `<tr><td>${escape(line.description)}</td><td class="num">${line.qty}</td><td class="num">${escape(line.unitPrice)}</td><td class="num">${escape(line.total)}</td></tr>`).join("")
  win.document.write(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>عرض سعر ${escape(quote.reference)}</title>
<style>
  ${fonts}
  @page { size: A4; margin: 18mm; }
  body { margin: 0; font-family: 'Cairo', "Segoe UI", Tahoma, Arial, sans-serif; color: #16182f; line-height: 1.6; }
  header { display: flex; align-items: center; gap: 16px; padding-bottom: 16px; border-bottom: 2px solid #ee952b; }
  header img { width: 64px; height: 64px; object-fit: contain; }
  header h1 { margin: 0; font-size: 22px; }
  header p { margin: 2px 0 0; font-size: 13px; color: #5b6079; }
  h2 { margin: 24px 0 12px; font-size: 26px; }
  h2 small { font-size: 15px; color: #5b6079; font-weight: 400; margin-inline-start: 8px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin-bottom: 18px; }
  .meta { display: flex; gap: 8px; font-size: 14px; }
  .meta span { color: #5b6079; min-width: 78px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #e3e5ee; text-align: start; font-size: 14px; }
  th { background: #f6f7fb; font-size: 12px; color: #5b6079; }
  .num { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .total { display: flex; justify-content: flex-end; gap: 16px; margin-top: 14px; font-size: 18px; }
  .total strong { direction: ltr; unicode-bidi: isolate; }
  .note { margin-top: 18px; font-size: 13px; color: #3d4159; white-space: pre-wrap; }
  footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #e3e5ee; font-size: 12px; color: #7a7f96; }
</style>
</head>
<body>
<header>
  <img src="${escape(logo)}" alt="">
  <div><h1>${escape(quote.company.name)}</h1><p>${escape([quote.company.address, quote.company.phone, quote.company.email].filter(Boolean).join(" · "))}</p></div>
</header>
<h2>عرض سعر <small>${escape(quote.reference)}</small></h2>
<div class="grid">
  ${row("العميل", quote.customer)}
  ${row("الهاتف", quote.phone)}
  ${row("تاريخ الإصدار", quote.issuedOn)}
  ${row("صالح حتى", quote.validUntil)}
</div>
<table>
  <thead><tr><th>البند</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead>
  <tbody>${lines}</tbody>
</table>
<p class="total"><span>الإجمالي</span><strong>${escape(quote.total)}</strong></p>
${quote.notes ? `<p class="note">${escape(quote.notes)}</p>` : ""}
${quote.company.taxNote ? `<p class="note">${escape(quote.company.taxNote)}</p>` : ""}
${quote.company.terms ? `<p class="note">${escape(quote.company.terms)}</p>` : ""}
<footer>صادر من لوحة التحكم الخاصة بـ ${escape(quote.company.name)} — نسخة للطباعة، ولم تُرسل إلى العميل من هنا.</footer>
</body>
</html>`)
  win.document.close()
  win.focus()
  // Print once the font is ready; a slow or missing font must not stop the dialog.
  let started = false
  const start = () => { if (started) return; started = true; win.print() }
  win.setTimeout(start, 2500)
  void win.document.fonts?.ready.then(() => win.setTimeout(start, 200))
  return true
}
