"use client"

import { useEffect, useLayoutEffect, useRef, useState, useId } from "react"
import { createPortal } from "react-dom"
import { Input } from "./input"
import { FieldError } from "./field"
import { Check, ChevronDown, Search } from "lucide-react"

type MenuOption = string | { value: string; label: string }
export function SelectMenu({ label, value, options, onChange, disabled=false, field=false, required=false, error, placeholder="اختر" }: { label: string; value: string; options: MenuOption[]; onChange: (value: string) => void; disabled?:boolean; field?:boolean; required?:boolean; error?:string; placeholder?:string }) {
  const id=useId()
  const [localError,setLocalError]=useState("")
  const choices=options.map(option=>typeof option==="string"?{value:option,label:option}:option)
  const selected=choices.find(option=>option.value===value)
  const message=error||localError
  const triggerRef=useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [portalHost,setPortalHost]=useState<Element|null>(null)
  const [search, setSearch] = useState("")
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [recentSearchesOpen, setRecentSearchesOpen] = useState(false)
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({ visibility: "hidden" })
  const containerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const searchable = options.length > 10
  const visibleOptions = searchable ? choices.filter((option) => option.label.toLocaleLowerCase("ar").includes(search.trim().toLocaleLowerCase("ar"))) : choices
  const saveOptionSearch = (value: string) => {
    const term = value.trim()
    if (term) setRecentSearches((items) => [term, ...items.filter((item) => item !== term)].slice(0, 5))
  }

  useEffect(() => {
    if (!open) return
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) { setOpen(false); setRecentSearchesOpen(false) }
    }
    const closeHistoryOnScroll = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".dropdown-history")) return
      setRecentSearchesOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); setRecentSearchesOpen(false); triggerRef.current?.focus() }
    }
    document.addEventListener("pointerdown", closeOnOutside, true)
    window.addEventListener("scroll", closeHistoryOnScroll, { capture: true, passive: true })
    window.addEventListener("keydown", closeOnEscape, true)
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside, true)
      window.removeEventListener("scroll", closeHistoryOnScroll, true)
      window.removeEventListener("keydown", closeOnEscape, true)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open || disabled) return
    const positionPopover = (event?: Event) => {
      if (event?.target instanceof Node && popoverRef.current?.contains(event.target)) return
      const trigger = triggerRef.current
      const popover = popoverRef.current
      if (!trigger || !popover) return
      const bounds = trigger.getBoundingClientRect()
      const dialog = trigger.closest("dialog[open]") as HTMLDialogElement | null
      const body = trigger.closest(".shared-modal-body")
      if (body) {
        const visible = body.getBoundingClientRect()
        if (bounds.bottom <= visible.top || bounds.top >= visible.bottom) {
          setOpen(false)
          setRecentSearchesOpen(false)
          return
        }
      }

      // Dialogs retain a transform after their entrance animation. Fixed
      // descendants would use the dialog as a containing block, not the viewport.
      // Use absolute dialog-local coordinates and constrain both axes instead.
      const rect = dialog?.getBoundingClientRect()
      const scaleX = dialog && rect ? rect.width / (dialog.offsetWidth || 1) || 1 : 1
      const scaleY = dialog && rect ? rect.height / (dialog.offsetHeight || 1) || 1 : 1
      const originX = dialog && rect ? rect.left + dialog.clientLeft * scaleX : 0
      const originY = dialog && rect ? rect.top + dialog.clientTop * scaleY : 0
      const viewport = window.visualViewport
      const viewportLeft = viewport?.offsetLeft ?? 0
      const viewportTop = viewport?.offsetTop ?? 0
      const viewportRight = viewportLeft + (viewport?.width ?? window.innerWidth)
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight)
      const margin = dialog ? 8 : 12
      const gap = 6
      const minX = Math.max(0, (viewportLeft - originX) / scaleX) + margin
      const minY = Math.max(0, (viewportTop - originY) / scaleY) + margin
      const maxX = Math.min(dialog?.clientWidth ?? window.innerWidth, (viewportRight - originX) / scaleX) - margin
      const maxY = Math.min(dialog?.clientHeight ?? window.innerHeight, (viewportBottom - originY) / scaleY) - margin
      if (maxX <= minX || maxY <= minY) {
        setOpen(false)
        return
      }

      const anchorLeft = (bounds.left - originX) / scaleX
      const anchorRight = (bounds.right - originX) / scaleX
      const anchorTop = (bounds.top - originY) / scaleY
      const anchorBottom = (bounds.bottom - originY) / scaleY
      const width = Math.min(Math.max(220, anchorRight - anchorLeft), maxX - minX)
      const left = Math.max(minX, Math.min(anchorRight - width, maxX - width))
      const below = Math.max(0, maxY - Math.max(minY, anchorBottom + gap))
      const above = Math.max(0, Math.min(maxY, anchorTop - gap) - minY)
      const desiredHeight = Math.min(360, popover.scrollHeight + 2)
      const opensBelow = below >= desiredHeight || below >= above
      let maxHeight = Math.min(360, opensBelow ? below : above)
      let top = opensBelow ? Math.max(minY, anchorBottom + gap) : Math.min(maxY, anchorTop - gap) - Math.min(desiredHeight, maxHeight)
      // Very short dialogs still need a usable scrollable menu. Keep it
      // inside the dialog rather than letting the panel escape its edges.
      if (maxHeight < 96) {
        maxHeight = Math.min(360, maxY - minY)
        top = Math.max(minY, Math.min(anchorBottom + gap, maxY - Math.min(desiredHeight, maxHeight)))
      }
      setPopoverStyle({
        position: dialog ? "absolute" : "fixed",
        left: left + (dialog?.scrollLeft ?? 0),
        top: top + (dialog?.scrollTop ?? 0),
        right: "auto", bottom: "auto", margin: 0, width, minWidth: 0,
        maxHeight, boxSizing: "border-box", overflowY: "auto",
        overscrollBehavior: "contain", visibility: "visible",
        ...(dialog ? { animation: "none" } : {}),
      })
    }
    positionPopover()
    const dialog = triggerRef.current?.closest("dialog[open]")
    const observer = new ResizeObserver(() => positionPopover())
    if (triggerRef.current) observer.observe(triggerRef.current)
    if (dialog) observer.observe(dialog)
    dialog?.addEventListener("animationend", positionPopover)
    window.visualViewport?.addEventListener("resize", positionPopover)
    window.visualViewport?.addEventListener("scroll", positionPopover)
    window.addEventListener("resize", positionPopover)
    window.addEventListener("scroll", positionPopover, true)
    return () => {
      observer.disconnect()
      dialog?.removeEventListener("animationend", positionPopover)
      window.visualViewport?.removeEventListener("resize", positionPopover)
      window.visualViewport?.removeEventListener("scroll", positionPopover)
      window.removeEventListener("resize", positionPopover)
      window.removeEventListener("scroll", positionPopover, true)
    }
  }, [open, disabled, search, recentSearchesOpen, visibleOptions.length, searchable])

  return <div className={field?"filter-menu shared-select-field ui-field":"filter-menu"} ref={containerRef}>
    {field&&<label htmlFor={id}>{label}</label>}
    {field&&required&&<select className="shared-select-validation" tabIndex={-1} aria-hidden="true" required disabled={disabled} value={selected?.value??""} onChange={()=>{}} onInvalid={e=>{e.preventDefault();setLocalError("هذا الحقل مطلوب.");triggerRef.current?.focus()}}><option value=""/>{choices.filter(o=>o.value!=="").map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}
    <button ref={triggerRef} id={id} type="button" className="filter-select" disabled={disabled} aria-label={label} data-invalid={!!message} aria-describedby={message?id+"-error":undefined} aria-haspopup="listbox" aria-expanded={open&&!disabled} onClick={() => { if(!open)setPortalHost(containerRef.current?.closest("dialog[open]") ?? containerRef.current?.closest(".app-shell") ?? document.body); setPopoverStyle({ visibility: "hidden" }); setOpen(!open); setSearch(""); setRecentSearchesOpen(false) }}>
      {!field&&<span>{label}</span>}<strong>{selected?.label??(value||placeholder)}</strong><ChevronDown size={13} />
    </button>
    {open && !disabled && portalHost && createPortal(<div ref={popoverRef} className="popover filter-pop" style={popoverStyle} dir="rtl">
      {searchable && <label className="dropdown-search"><Search size={14} /><Input autoComplete="off" value={search} onFocus={() => setRecentSearchesOpen(true)} onChange={(event) => { setSearch(event.target.value); setRecentSearchesOpen(true) }} onKeyDown={(event) => { if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return; event.preventDefault(); saveOptionSearch(search); setRecentSearchesOpen(false) }} placeholder={`ابحث في ${label}`} aria-label={`ابحث في ${label}`} /></label>}
      {searchable && recentSearchesOpen && recentSearches.length > 0 && <div className="dropdown-history" role="listbox" aria-label="عمليات البحث السابقة">{recentSearches.filter((item) => item.toLocaleLowerCase("ar").includes(search.trim().toLocaleLowerCase("ar"))).map((item) => <button type="button" role="option" aria-selected={false} key={item} className="dropdown-history-option" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSearch(item); setRecentSearchesOpen(false) }}><Search size={13} /><span>{item}</span></button>)}</div>}
      <div className="dropdown-options" role="listbox" aria-label={label}>
        {visibleOptions.length ? visibleOptions.map((option) => <button type="button" role="option" aria-selected={value === option.value} key={option.value} className={value === option.value ? "dropdown-option selected" : "dropdown-option"} onClick={() => { if (searchable) saveOptionSearch(search); onChange(option.value); setLocalError(""); setOpen(false); setSearch(""); setRecentSearchesOpen(false); triggerRef.current?.focus({ preventScroll: true }) }}>{option.label}{value === option.value && <Check size={14} />}</button>) : <span className="dropdown-empty">لا توجد نتائج</span>}
      </div>
    </div>, portalHost)}
    {message&&<FieldError id={id+"-error"} message={message}/>}
  </div>
}
