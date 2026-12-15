import { HomePage } from "@/features/admin/components/home-page"

import { LiveHome } from "@/features/admin/components/live-home"

export default function AdminPage() { return process.env.IDENTITY_PILOT === "true" ? <LiveHome /> : <HomePage /> }
