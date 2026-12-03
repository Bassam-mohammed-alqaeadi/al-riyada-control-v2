import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"

export const metadata: Metadata = { title: "لوحة التحكم | الريادة كنترول", robots: { index: false, follow: false } }

// The scaffold has no IAM yet. Never expose a nominal admin area in a production build.
export const dynamic = "force-dynamic"
export default function AdminLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound()
  return children
}
