import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Browser security headers on every response (H6).
 * - CSP: only this site's own scripts, styles, images and connections; no framing by other sites.
 *   'unsafe-inline' is needed by Next.js's inline bootstrap scripts without per-request nonces;
 *   dev mode additionally needs 'unsafe-eval' and the hot-reload websocket.
 * - HSTS is ignored by browsers over plain http (localhost), and enforced once served over HTTPS.
 * - upgrade-insecure-requests only when RETENTIA_HTTPS=1 (so a plain-http pilot on a LAN still works).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(process.env.RETENTIA_HTTPS === "1" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
