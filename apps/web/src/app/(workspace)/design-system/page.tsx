import { notFound } from "next/navigation"
import { Showcase } from "@/features/design-system/components/showcase"
export default function DesignSystemPage() { if (process.env.NODE_ENV !== "development") notFound(); return <Showcase/> }
