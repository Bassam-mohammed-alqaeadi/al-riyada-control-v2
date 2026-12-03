import type { NextConfig } from "next";

const pilot = process.env.NODE_ENV === "development" && process.env.IDENTITY_PILOT === "true";
const identityPaths = [
  "auth/csrf", "auth/login", "auth/me", "auth/logout",
  "profile/preferences", "profile/password", "organization",
  "organization/branches", "organization/branches/:id([1-9][0-9]{0,17})",
  "identity/users", "identity/users/:id([1-9][0-9]{0,17})",
  "identity/roles", "identity/roles/:id([1-9][0-9]{0,17})",
  "identity/permissions", "identity/audit",
  "catalog/:kind(product|service|bundle)/types", "catalog/:kind(product|service|bundle)/items",
  "catalog/:kind(product|service|bundle)/items/:id([1-9][0-9]{0,17})",
];
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    // Local pilot only, fixed loopback upstream; no arbitrary destination or public production proxy.
    return pilot ? identityPaths.map(path => ({
      source: "/identity-api/" + path,
      destination: "http://127.0.0.1:8000/api/v1/" + path.replace(":id([1-9][0-9]{0,17})", ":id").replace(":kind(product|service|bundle)", ":kind"),
    })) : [];
  },
};

export default nextConfig;
