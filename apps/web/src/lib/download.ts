// Files the owner downloads from the panel: a backup in JSON and tables in CSV that open in Excel with Arabic intact.

/** Starts a download of the given text; the object URL is released afterwards. */
export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// A cell that starts with =, +, - or @ is read as a formula by spreadsheet programs, so it is prefixed with a tab.
function cell(value: string | number | boolean | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value)
  const safe = /^[=+\-@]/.test(text) ? "\t" + text : text
  return '"' + safe.replace(/"/g, '""') + '"'
}

/** UTF-8 with a byte-order mark, comma separated, one record per line. */
export function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  return "\uFEFF" + [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n")
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  downloadFile(filename, toCsv(headers, rows), "text/csv;charset=utf-8")
}

/** A dated file name such as catalog-2026-12-03.csv. */
export function datedName(prefix: string, extension: string): string {
  return prefix + "-" + new Date().toISOString().slice(0, 10) + "." + extension
}
