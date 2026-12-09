// Preview contract, not an API schema or authorization policy. Laravel will own validation.
export const UI_CONTRACT_VERSION = 1
export type LocalizedLabel = { ar: string; en?: string }
type FieldBase = { key:string; label:LocalizedLabel; required?:boolean }
export type FieldDefinition =
 | (FieldBase & {kind:"text";maxLength?:number})
 | (FieldBase & {kind:"integer";min?:number;max?:number})
 | (FieldBase & {kind:"boolean"})
 | (FieldBase & {kind:"select";options:readonly {value:string;label:LocalizedLabel}[]})
export type FormDefinition = {version:1;key:string;sections:readonly {key:string;label:LocalizedLabel;fields:readonly FieldDefinition[]}[]}
export type FieldValue = string | number | boolean | null
export type FormValues = Record<string,FieldValue>
export type ViewDefinition = {version:1;key:string;kind:"table"|"cards";columns:readonly {field:string;label:LocalizedLabel}[]}
export type ActionDefinition = {key:string;label:LocalizedLabel;kind:"navigate"|"preview";target:string}
export type LayoutDefinition = {version:1;kind:"resource-list"|"record-details"|"form";regions:readonly string[]}
export const fieldKinds = ["text","integer","boolean","select"] as const
export function labelFor(label:LocalizedLabel,locale:"ar"|"en"="ar"){return locale==="en"?label.en||label.ar:label.ar}
