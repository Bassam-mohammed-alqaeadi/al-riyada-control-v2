import { notFound } from "next/navigation"
import { PreferencesView } from "@/features/preferences/preferences-view"
export const dynamic="force-dynamic"
export default function PreferencesPage(){if(process.env.NODE_ENV!=="development")notFound();return <PreferencesView/>}
