import type { ComponentPropsWithoutRef } from "react"
import { cn } from "@/lib/utils"

export function Skeleton({ className, ...props }: ComponentPropsWithoutRef<"span">) {
  return <span {...props} className={cn("ui-skeleton", className)} aria-hidden="true" />
}
