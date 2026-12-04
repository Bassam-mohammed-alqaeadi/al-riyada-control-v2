/** Arabic labels and Gregorian dates, with Latin digits and numeric punctuation. */
export const DISPLAY_LOCALE = "ar-YE-u-ca-gregory-nu-latn"

export function formatDate(value: Date | string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(DISPLAY_LOCALE, { ...options, numberingSystem: "latn" }).format(typeof value === "string" ? new Date(value) : value)
}

/** A date for a left-to-right cell (numbers, prices, dates). The locale adds right-to-left marks between the numbers,
 *  which would reorder day, month and year in such a cell, so they are removed here. */
export function formatDateLtr(value: Date | string, options?: Intl.DateTimeFormatOptions): string {
  return formatDate(value, options).replace(/\u200f/g, "")
}

/** Use for formatted quantities, percentages and other numeric values. */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat("en-US", { ...options, numberingSystem: "latn" }).format(value)
}

/** Normalize legacy numeric display strings without changing stored user data. */
export function latinNumericText(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/٪/g, "%")
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/؉/g, "‰")
    .replace(/؊/g, "‱")
}
