import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { IdentityWorkspace } from "@/features/identity/components/identity-workspace"
import "./identity.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "إدارة الهوية | الريادة كنترول", robots: { index: false, follow: false } }
export default function IdentityPage() {
  // Gated by an explicit runtime flag, not by NODE_ENV: a hosted production build (Render)
  // serves the login page when IDENTITY_PILOT=true is set on the web service.
  if (process.env.IDENTITY_PILOT !== "true") notFound()
  return <IdentityWorkspace/>
}
