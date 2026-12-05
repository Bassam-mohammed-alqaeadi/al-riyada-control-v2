// The public website belongs to the design preview: it is rendered in development and when PANEL_DESIGN_PREVIEW is
// set at runtime, and it reads the same preview data as the panel (no backend). A normal production build does not
// expose it, and no deployment sets the flag.
export function sitePreviewEnabled(): boolean {
  return process.env.NODE_ENV === "development" || process.env.PANEL_DESIGN_PREVIEW === "true"
}
