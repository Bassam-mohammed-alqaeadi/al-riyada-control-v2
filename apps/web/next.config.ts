import type { NextConfig } from "next";

// The identity integration is switched on by IDENTITY_PILOT=true, in any environment. The upstream
// API origin comes from API_ORIGIN (server-side) so a hosted build can point at the deployed API;
// it defaults to the fixed local loopback used by the local pilot.
const pilot = process.env.IDENTITY_PILOT === "true";
// A hosted blueprint may inject only the API hostname (no scheme); normalize it to an origin.
const rawApiOrigin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
const apiOrigin = /^https?:\/\//.test(rawApiOrigin) ? rawApiOrigin : `https://${rawApiOrigin}`;
const identityPaths = [
  "auth/csrf", "auth/login", "auth/me", "auth/logout",
  "profile/preferences", "profile/password", "organization",
  "organization/branches", "organization/branches/:id([1-9][0-9]{0,17})",
  "identity/users", "identity/users/:id([1-9][0-9]{0,17})",
  "identity/roles", "identity/roles/:id([1-9][0-9]{0,17})",
  "identity/permissions", "identity/audit",
  "identity/requests", "identity/requests/:id([1-9][0-9]{0,17})",
  "catalog/:kind(product|service|bundle)/types", "catalog/:kind(product|service|bundle)/items",
  "catalog/:kind(product|service|bundle)/items/:id([1-9][0-9]{0,17})",
  "catalog/:kind(product|service|bundle)/items/:id([1-9][0-9]{0,17})/media",
  "catalog/:kind(product|service|bundle)/items/:id([1-9][0-9]{0,17})/media/links",
  "catalog/:kind(product|service|bundle)/items/:id([1-9][0-9]{0,17})/media/:media([1-9][0-9]{0,17})",
  "public/catalog/:kind(product|service|bundle)/items",
  "public/requests",
  "public/requests/:reference([A-Za-z0-9_-]{1,64})",
];
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    }]
  },
  // The floating development badge would sit on top of the control panel during design review.
  devIndicators: false,
  // Dev-only: extra hostnames that may load dev resources (for example a remote preview tunnel).
  // Keep it empty by default and set DEV_ALLOWED_ORIGINS locally; it has no effect on a production build.
  allowedDevOrigins: (process.env.DEV_ALLOWED_ORIGINS ?? "").split(",").map(origin => origin.trim()).filter(Boolean),
  async redirects() {
    // Development and design-preview builds keep the old section addresses working (real 307, no client delay);
    // the root serves the public website there. A normal production build has no redirects and keeps the
    // diagnostics page at /, which the smoke checks read.
    if (process.env.NODE_ENV !== "development" && process.env.PANEL_DESIGN_PREVIEW !== "true" && !pilot) return [];
    return [
      // Section addresses used before the 2026-12-03 restructure keep working.
      { source: "/admin/products", destination: "/admin/catalog?tab=products", permanent: false },
      { source: "/admin/services", destination: "/admin/catalog?tab=services", permanent: false },
      { source: "/admin/requests", destination: "/admin/sales?tab=requests", permanent: false },
      { source: "/admin/customization", destination: "/admin/settings?tab=categories", permanent: false },
    ];
  },
  async rewrites() {
    // Local pilot only, fixed loopback upstream; no arbitrary destination or public production proxy.
    if (!pilot) return [];
    return [
      ...identityPaths.map(path => ({
        source: "/identity-api/" + path,
        destination: apiOrigin + "/api/v1/" + path
          .replace(":id([1-9][0-9]{0,17})", ":id")
          .replace(":media([1-9][0-9]{0,17})", ":media")
          .replace(":kind(product|service|bundle)", ":kind")
          .replace(":reference([A-Za-z0-9_-]{1,64})", ":reference"),
      })),
      // Uploaded catalog media is streamed by the API for the signed-in session; no public storage symlink is required.
      { source: "/identity-media/:path*", destination: apiOrigin + "/api/v1/media/:path*" },
    ];
  },
};

export default nextConfig;
