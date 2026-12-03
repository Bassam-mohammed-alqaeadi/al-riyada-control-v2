// Locale contract; only Arabic is enabled until every shipped screen is translated and tested.
export const locales = {
 ar:{label:"العربية",dir:"rtl",intl:"ar-YE-u-ca-gregory-nu-latn",enabled:true},
 en:{label:"English",dir:"ltr",intl:"en-US",enabled:false}
} as const
export type Locale=keyof typeof locales
export const activeLocale="ar" as const
export const defaultTimeZone="Asia/Aden"
