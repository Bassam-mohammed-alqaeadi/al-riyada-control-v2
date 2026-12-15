"use client"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Clock3, Search, X } from "lucide-react"
import { usePreferences } from "@/lib/preferences/store"
import { workspaceNavigation } from "./workspace-navigation"
import { RECENT_SEARCH_KEY, sanitizeRecentRoutes, rememberRoute } from "@/lib/recent-searches"
type Props={mobileOpen:boolean;onMobileClose:()=>void;onMobileOpen:()=>void}
const normalize=(text:string)=>text.trim().replace(/[أإآ]/g,"ا").replace(/[\u064B-\u065F]/g,"").toLocaleLowerCase("ar")
const allowed=workspaceNavigation.map(item=>item.href)
function readHistory(){try{return sanitizeRecentRoutes(JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY)??"[]"),allowed)}catch{return []}}
function saveHistory(value:string[]){try{window.localStorage.setItem(RECENT_SEARCH_KEY,JSON.stringify(value))}catch{/* Storage optional. */}}
function subscribeMobile(notify:()=>void){const mq=window.matchMedia("(max-width: 700px)");mq.addEventListener("change",notify);return()=>mq.removeEventListener("change",notify)}
function mobileSnapshot(){return window.matchMedia("(max-width: 700px)").matches}
function serverMobile(){return false}
export function WorkspaceSearch({mobileOpen,onMobileClose,onMobileOpen}:Props){
 const router=useRouter(),wrap=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null)
 const [query,setQuery]=useState(""),[open,setOpen]=useState(false),[active,setActive]=useState(0),[history,setHistory]=useState<string[]>([])
 const preferences=usePreferences()
 const isMobile=useSyncExternalStore(subscribeMobile,mobileSnapshot,serverMobile)
 const shown=open&&(!isMobile||mobileOpen)
 const searching=!!query.trim()
 const recent=(preferences.searchHistory?history:[]).flatMap(href=>workspaceNavigation.filter(page=>page.href===href))
 const suggested=preferences.searchSuggestions?workspaceNavigation.filter(page=>!recent.some(item=>item.href===page.href)):[]
 const results=searching?workspaceNavigation.filter(page=>normalize(page.label).includes(normalize(query))):[...recent,...suggested]
 useEffect(()=>{const sync=(event:StorageEvent)=>{if(event.key===RECENT_SEARCH_KEY||event.key===null){setHistory(readHistory());setActive(0)}};window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync)},[])
 function show(){setHistory(readHistory());setOpen(true);setActive(0)}
 function close(){setOpen(false);onMobileClose()}
 function changeHistory(next:string[]){setHistory(next);saveHistory(next);setActive(0)}
 function select(href:string){if(preferences.searchHistory)changeHistory(rememberRoute(readHistory(),href,allowed));setQuery("");close();router.push(href)}
 useEffect(()=>{
  function outside(e:PointerEvent){if(!wrap.current?.contains(e.target as Node))setOpen(false)}
  function scroll(e:Event){if(e.target instanceof Element&&e.target.closest(".riyada-search-results"))return;setOpen(false)}
  document.addEventListener("pointerdown",outside);window.addEventListener("scroll",scroll,{capture:true,passive:true})
  return()=>{document.removeEventListener("pointerdown",outside);window.removeEventListener("scroll",scroll,true)}
 },[])
 useEffect(()=>{
  function shortcut(e:KeyboardEvent){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();if(window.matchMedia("(max-width: 700px)").matches)onMobileOpen();else{input.current?.focus();setHistory(readHistory());setOpen(true);setActive(0)}}}
  window.addEventListener("keydown",shortcut);return()=>window.removeEventListener("keydown",shortcut)
 },[onMobileOpen])
 useEffect(()=>{if(mobileOpen&&isMobile)input.current?.focus();else if(isMobile)input.current?.blur()},[mobileOpen,isMobile])
 function row(page:typeof workspaceNavigation[number],index:number,isRecent:boolean){
 return <div key={page.href} className="arc-search-row"><button type="button" id={"workspace-search-result-"+index} role="option" aria-selected={active===index} className={active===index?"is-highlighted":""} onMouseEnter={()=>setActive(index)} onMouseDown={e=>e.preventDefault()} onClick={()=>select(page.href)}>{isRecent?<Clock3 size={16}/>:<Search size={15}/>}<span>{page.label}</span><ArrowLeft size={15}/></button>{isRecent&&<button type="button" className="arc-search-remove" aria-label={"حذف "+page.label+" من السجل"} onMouseDown={e=>e.preventDefault()} onClick={()=>{changeHistory(history.filter(href=>href!==page.href));input.current?.focus()}}><X size={14}/></button>}</div>
 }
 return <div className="riyada-header-search" ref={wrap}>
 <div className="riyada-search-field"><Search size={18} aria-hidden="true"/><input ref={input} className="riyada-search-input" type="search" value={query} placeholder="ابحث في صفحات المنصة..." aria-label="البحث في صفحات المنصة" autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={shown?"workspace-search-options":undefined} aria-activedescendant={shown&&results[active]?"workspace-search-result-"+active:undefined} onFocus={show} onClick={()=>{if(!shown)show()}} onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true)}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==="Escape"){close();input.current?.blur()}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);setActive(i=>Math.max(0,Math.min(results.length-1,i+(e.key==="ArrowDown"?1:-1))))}else if(e.key==="Enter"&&shown&&results[active]){e.preventDefault();select(results[active].href)}}}/>{query?<button type="button" className="riyada-search-clear" aria-label="مسح البحث" onClick={()=>{setQuery("");show();input.current?.focus()}}><X size={16}/></button>:<kbd dir="ltr">Ctrl K</kbd>}{mobileOpen&&<button type="button" className="riyada-search-clear" aria-label="إغلاق البحث" onClick={close}><X size={19}/></button>}</div>
 {shown&&<div className="riyada-search-results arc-motion-pop" id="workspace-search-results"><div id="workspace-search-options" role="listbox" aria-label="اقتراحات البحث">{searching?<><div className="riyada-search-caption">نتائج البحث</div>{results.map((page,i)=>row(page,i,false))}{!results.length&&<p role="status">لا توجد نتائج مطابقة</p>}</>:<>{preferences.searchHistory&&<><div className="arc-search-caption"><span>عمليات البحث الأخيرة</span>{recent.length>0&&<button type="button" onClick={()=>{changeHistory([]);input.current?.focus()}}>مسح الكل</button>}</div>{recent.map((page,i)=>row(page,i,true))}{!recent.length&&<p className="arc-pop-note">لا توجد عمليات بحث سابقة.</p>}</>}{preferences.searchSuggestions&&<><div className="riyada-search-caption">اقتراحات الوصول</div>{suggested.map((page,i)=>row(page,recent.length+i,false))}</>}{!preferences.searchHistory&&!preferences.searchSuggestions&&<p>اكتب للبحث في الصفحات.</p>}</>}</div><div className="arc-search-hint">↑ ↓ للتنقل · Enter للاختيار · Esc للإغلاق</div></div>}
 </div>
}
