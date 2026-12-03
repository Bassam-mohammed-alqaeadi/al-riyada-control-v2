export type CatalogKind = "product" | "service" | "bundle"
export type CatalogStatus = "draft" | "ready" | "published" | "archived"
export type AttributeValue = string | number | boolean | null
export type CatalogField = { key:string; label:string; kind:"text"|"integer"|"boolean"|"select"; required:boolean; options?:{value:string;label:string}[] }
export type CatalogType = { id:string; key:string; name:string; version:number; fields:CatalogField[] }
export type CatalogItem = { id:string; type_id:string; code:string; name:string; name_en:string|null; category:string|null; description:string|null; description_en:string|null; price_mode:"fixed"|"quote"; amount:string|null; currency_code:string; status:CatalogStatus; published_at:string|null; published_by:string|null; attributes:Record<string,AttributeValue>; revision:number; media_count:number }
export type CatalogDraft = Omit<CatalogItem,"id"|"currency_code"|"revision"|"published_at"|"published_by"|"media_count">
export type CatalogFilters = {q:string;status:""|CatalogStatus;sort:"newest"|"name"|"code"}
export type MediaKind = "image"|"video"|"document"
export type CatalogMedia = { id:string; item_id:string; media_kind:MediaKind; source:"upload"|"external"; url:string; mime_type:string|null; size_bytes:number|null; title:string|null; title_en:string|null; sort_order:number }
export const kindLabels:Record<CatalogKind,string> = {product:"المنتجات",service:"الخدمات",bundle:"الباقات"}
export const statusLabels:Record<CatalogStatus,string> = {draft:"مسودة",ready:"جاهز للمراجعة",published:"منشور",archived:"مؤرشف"}
export const mediaLabels:Record<MediaKind,string> = {image:"صورة",video:"فيديو",document:"ملف PDF"}
export const MEDIA_PER_ITEM = 20
export const mediaLimits:Record<MediaKind,{megabytes:number;accept:string}> = {
 image:{megabytes:5,accept:"image/jpeg,image/png,image/webp,image/gif"},
 video:{megabytes:20,accept:"video/mp4,video/webm,video/quicktime"},
 document:{megabytes:10,accept:"application/pdf"},
}
export const mediaAccept = Object.values(mediaLimits).map(limit=>limit.accept).join(",")
export const validKey=(key:string)=>/^[a-z][a-z0-9_]{0,63}$/.test(key)&&!["constructor","prototype","__proto__"].includes(key)
export const validAmount=(amount:string)=>/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(amount)
export function validateType(key:string,name:string,fields:CatalogField[]):string|null{
 if(!validKey(key))return "مفتاح النوع يبدأ بحرف إنجليزي صغير ويقتصر على الأحرف الصغيرة والأرقام والشرطة السفلية (حتى 64 حرفاً)."
 if(!name.trim()||name.length>160)return "أدخل اسم النوع بما لا يتجاوز 160 حرفاً."
 if(fields.length>20)return "الحد الأقصى 20 حقلاً لكل نوع."
 if(new Set(fields.map(f=>f.key)).size!==fields.length)return "مفاتيح الحقول يجب أن تكون فريدة."
 for(const f of fields){
  if(!validKey(f.key)||!f.label.trim()||f.label.length>160||!["text","integer","boolean","select"].includes(f.kind))return "تحقق من مفتاح الحقل واسمه ونوعه."
  if(f.kind==="select"&&(!f.options?.length||f.options.length>30||new Set(f.options.map(o=>o.value)).size!==f.options.length||f.options.some(o=>!validKey(o.value)||!o.label.trim()||o.label.length>160)))return "حدد خيارات صالحة وفريدة لكل حقل اختيار."
 }
 return null
}
export function validateDraft(d:CatalogDraft,t:CatalogType):string|null{
 if(d.type_id!==t.id)return "اختر نوعاً معرّفاً للسجل."
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(d.code))return "الرمز يبدأ بحرف أو رقم ويقتصر على الحروف والأرقام والشرطة والشرطة السفلية (حتى 64 حرفاً)."
 if(!d.name.trim()||d.name.length>160)return "أدخل الاسم العربي بما لا يتجاوز 160 حرفاً."
 if((d.name_en?.length??0)>160)return "الاسم الإنجليزي لا يتجاوز 160 حرفاً."
 if((d.category?.length??0)>120)return "التصنيف لا يتجاوز 120 حرفاً."
 if((d.description?.length??0)>5000||(d.description_en?.length??0)>5000)return "الوصف لا يتجاوز 5000 حرف."
 if(d.price_mode==="fixed"?(d.amount===null||!validAmount(d.amount)):d.price_mode!=="quote"||d.amount!==null)return "حدد سعراً صحيحاً أو اختر طلب عرض."
 if(!["draft","ready","published","archived"].includes(d.status))return "حالة غير صالحة."
 if(Object.keys(d.attributes).some(key=>!t.fields.some(f=>f.key===key)))return "خاصية غير معرفة."
 for(const f of t.fields){
  const v=Object.hasOwn(d.attributes,f.key)?d.attributes[f.key]:null
  if(v==null||(typeof v==="string"&&!v.trim())){if(f.required)return "الحقل مطلوب: "+f.label;continue}
  if(f.kind==="text"&&(typeof v!=="string"||v.length>1000)||f.kind==="integer"&&(typeof v!=="number"||!Number.isInteger(v)||v< -2147483648||v>2147483647)||f.kind==="boolean"&&typeof v!=="boolean"||f.kind==="select"&&!f.options?.some(o=>o.value===v))return "قيمة غير صالحة: "+f.label
 }
 return null
}
export function filterItems(items:CatalogItem[],filters:CatalogFilters){
 const q=filters.q.trim().toLowerCase()
 const result=items.filter(r=>(!filters.status||r.status===filters.status)&&[r.name,r.name_en,r.code,r.category].some(v=>(v??"").toLowerCase().includes(q)))
 if(filters.sort==="name")result.sort((a,b)=>a.name.localeCompare(b.name,"ar"))
 if(filters.sort==="code")result.sort((a,b)=>a.code.localeCompare(b.code))
 return result
}
export function mediaKindFor(type:string):MediaKind|null{
 const mime=type.toLowerCase()
 for(const kind of Object.keys(mediaLimits) as MediaKind[])if(mediaLimits[kind].accept.split(",").includes(mime))return kind
 return null
}
export function validExternalUrl(url:string){
 if(url.length>500||/\s/.test(url))return false
 try{const parsed=new URL(url);return parsed.protocol==="https:"&&!parsed.username&&!parsed.password}catch{return false}
}
const youtubeId=/^[A-Za-z0-9_-]{6,20}$/
export function videoEmbedUrl(url:string):string|null{
 try{
  const parsed=new URL(url)
  if(parsed.protocol!=="https:")return null
  const host=parsed.hostname.toLowerCase().replace(/^www\./,"")
  if(host==="youtube.com"||host==="m.youtube.com"){
   const id=parsed.pathname.startsWith("/shorts/")||parsed.pathname.startsWith("/embed/")?parsed.pathname.split("/")[2]:parsed.searchParams.get("v")
   return id&&youtubeId.test(id)?"https://www.youtube-nocookie.com/embed/"+id:null
  }
  if(host==="youtu.be"){const id=parsed.pathname.slice(1);return youtubeId.test(id)?"https://www.youtube-nocookie.com/embed/"+id:null}
  if(host==="vimeo.com"){const id=parsed.pathname.slice(1);return /^[0-9]{5,15}$/.test(id)?"https://player.vimeo.com/video/"+id:null}
  return null
 }catch{return null}
}
// Uploaded files are streamed by the API and proxied same-origin in the pilot; external links and local preview blobs pass through.
export function mediaSrc(media:CatalogMedia){
 const prefix="/api/v1/media/"
 if(!media.url.startsWith(prefix))return media.url
 return "/identity-media/"+media.url.slice(prefix.length).split("/").map(encodeURIComponent).join("/")
}
export function formatBytes(bytes:number|null){
 if(bytes==null||!Number.isFinite(bytes)||bytes<0)return ""
 if(bytes<1024)return bytes+" بايت"
 if(bytes<1024*1024)return (bytes/1024).toFixed(1)+" ك.ب"
 return (bytes/1024/1024).toFixed(1)+" م.ب"
}
