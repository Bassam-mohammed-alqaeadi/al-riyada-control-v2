"use client"

// A small menu that opens under its button: a theme and density chooser, the list of table columns, the notifications.
// It closes on Escape, on a click outside and after a choice, and returns the focus to its button.
import { cloneElement, createContext, useContext, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react"

type TriggerProps = { onClick?: () => void; "aria-expanded"?: boolean; "aria-haspopup"?: "dialog"; "aria-controls"?: string }
const CloseContext = createContext<() => void>(() => {})

/** Closes the menu a control belongs to; choices that keep the menu open simply do not call it. */
export function useMenuClose() {
  return useContext(CloseContext)
}

export function PanelMenu({ label, trigger, children, align = "end", up = false, className = "", menuClassName = "" }: {
  label: string
  trigger: ReactElement<TriggerProps>
  children: ReactNode
  align?: "start" | "end"
  up?: boolean
  className?: string
  menuClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      wrap.current?.querySelector<HTMLElement>("button")?.focus()
    }
    document.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey) }
  }, [open])
  return (
    <div ref={wrap} className={"rp-menu-wrap" + (className ? " " + className : "")}>
      {cloneElement(trigger, { onClick: () => setOpen(current => !current), "aria-expanded": open, "aria-haspopup": "dialog", "aria-controls": id })}
      {open && (
        <CloseContext.Provider value={() => setOpen(false)}>
          <div id={id} className={"rp-menu" + (menuClassName ? " " + menuClassName : "")} role="dialog" aria-label={label} data-align={align} data-up={up || undefined}>
            {children}
          </div>
        </CloseContext.Provider>
      )}
    </div>
  )
}
