"use client"
import { useSyncExternalStore } from "react"
import { defaults, normalizePreferences, decodePreferences, PREFERENCES_KEY, PREFERENCES_VERSION, type Preferences } from "./definition"
import { RECENT_SEARCH_KEY } from "@/lib/recent-searches"
const event="riyada-preferences-change"
let cachedRaw:string|null|undefined
let cached:Readonly<Preferences>=defaults
let volatile:Readonly<Preferences>|null=null
function snapshot():Readonly<Preferences>{
 if(volatile)return volatile
 try{
 const raw=window.localStorage.getItem(PREFERENCES_KEY)
 if(raw!==cachedRaw){
  cachedRaw=raw
  cached=Object.freeze(decodePreferences(raw)??normalizePreferences({theme:window.localStorage.getItem("riyada-theme"),density:window.localStorage.getItem("riyada-density")}))
 }
 return cached
 }catch{return cached}
}
function serverSnapshot(){return defaults}
function subscribe(notify:()=>void){
 const sync=(e:StorageEvent)=>{if(e.key===null||e.key===PREFERENCES_KEY){volatile=null;cachedRaw=undefined;notify()}}
 window.addEventListener("storage",sync);window.addEventListener(event,notify)
 return()=>{window.removeEventListener("storage",sync);window.removeEventListener(event,notify)}
}
export function usePreferences(){return useSyncExternalStore(subscribe,snapshot,serverSnapshot)}
export function updatePreferences(patch:Partial<Preferences>):boolean{
 const next=normalizePreferences({...snapshot(),...patch})
 let saved=true
 try{
  window.localStorage.setItem(PREFERENCES_KEY,JSON.stringify({version:PREFERENCES_VERSION,values:next}))
  if(!next.searchHistory)window.localStorage.removeItem(RECENT_SEARCH_KEY)
  volatile=null;cachedRaw=undefined
 }catch{volatile=Object.freeze(next);saved=false}
 window.dispatchEvent(new Event(event))
 return saved
}
export function resetPreferences(){return updatePreferences({...defaults})}
function systemDark(){return window.matchMedia("(prefers-color-scheme: dark)").matches}
function subscribeDark(notify:()=>void){const mq=window.matchMedia("(prefers-color-scheme: dark)");mq.addEventListener("change",notify);return()=>mq.removeEventListener("change",notify)}
export function useEffectiveDark(theme:Preferences["theme"]){const dark=useSyncExternalStore(subscribeDark,systemDark,()=>false);return theme==="dark"||theme==="system"&&dark}
