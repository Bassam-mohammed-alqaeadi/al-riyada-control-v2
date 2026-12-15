"use client"
import { forwardRef,type ComponentPropsWithoutRef } from "react"
import { Input } from "@/components/ui/input"
export const FileUpload=forwardRef<HTMLInputElement,Omit<ComponentPropsWithoutRef<"input">,"type">>(function FileUpload(props,ref){return <Input {...props} ref={ref} type="file"/>})
