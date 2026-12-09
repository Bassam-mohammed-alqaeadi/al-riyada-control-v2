// The public website is rendered in development, when PANEL_DESIGN_PREVIEW is set at runtime
// (design preview), or when PUBLIC_SITE=true is set on a hosted production build (the deployed
// website). It reads the same preview data as the panel; the backend integration is the identity pilot.
export function sitePreviewEnabled(): boolean {
  return (
    process.env.PUBLIC_SITE === "true" ||
    process.env.NODE_ENV === "development" ||
    process.env.PANEL_DESIGN_PREVIEW === "true"
  )
}
