/** Text as it is compared in a search: one letter case, Latin digits, no diacritics, and the Arabic letter variants folded. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
}

/** Whether every word of the query appears in the text, in any order. */
export function matchesSearch(text: string, query: string): boolean {
  const needle = normalizeSearch(query)
  if (!needle) return true
  const haystack = normalizeSearch(text)
  return needle.split(" ").every(word => haystack.includes(word))
}

/** The same comparison for references and phone numbers, where spaces and dashes are typed or left out: RQ-0001, rq 0001 and rq0001 are one query. */
export function compactSearch(text: string): string {
  return normalizeSearch(text).replace(/[^a-z0-9\u0600-\u06ff]/g, "")
}
