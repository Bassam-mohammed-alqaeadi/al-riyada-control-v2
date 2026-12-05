import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { IdentityWorkspace } from "@/features/identity/components/identity-workspace"
import "./identity.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "إدارة الهوية | الريادة كنترول", robots: { index: false, follow: false } }
export default function IdentityPage() {
  if (process.env.NODE_ENV !== "development" || process.env.IDENTITY_PILOT !== "true") notFound()
  return <IdentityWorkspace/>
}
