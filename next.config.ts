import type { NextConfig } from "next";

// Must match the project URL the browser client uses (src/lib/supabase.ts).
const SUPABASE = "https://ggpcxhsofgjmrwxzosjz.supabase.co";
const GOOGLE = "https://accounts.google.com/gsi/";
const isDev = process.env.NODE_ENV === "development";

// Pages are prerendered, so scripts cannot carry a per-request nonce and inline scripts stay allowed.
// The policy still stops pages loading code from, or sending data to, any other site.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE}client${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE}style`,
  `img-src 'self' data: blob: ${SUPABASE}`,
  "font-src 'self'",
  `connect-src 'self' ${SUPABASE} ${GOOGLE}${isDev ? " ws:" : ""}`,
  `frame-src ${GOOGLE}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
